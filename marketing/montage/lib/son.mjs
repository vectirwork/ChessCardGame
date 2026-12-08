// Bande son : uniquement les WAV du jeu (marketing/rushes/sons/), posés aux instants calculés par montage.mjs,
// éventuellement renforcés (gain, hauteur, lecture à l'envers). Puis mise à niveau : -14 LUFS intégrés, crête vraie
// sous -1 dBTP (mesure par le filtre loudnorm).
//
// Les sons du jeu sont brefs et séparés par du silence : pour atteindre -14 LUFS il faut un gain d'une trentaine de
// décibels et un limiteur, qui ramène toutes les crêtes au même plafond. Sans autre réglage, un déplacement sonnerait
// aussi fort que l'explosion d'ouverture. D'où le mixage en deux temps :
//   1. gain général et limiteur : chaque événement sonore est amené au plafond ;
//   2. « niveau » : chaque événement est ensuite baissé de son niveau relatif (0 dB pour la référence, -10 dB pour un
//      déplacement…), puis un second limiteur ne retient que les crêtes de deux sons superposés.
// Le gain général est cherché pour que l'ensemble fasse -14 LUFS.
import { arrondi, ffmpeg, ffprobeJSON, nb } from './outils.mjs';

export const CIBLE_LUFS = -14;
export const PLAFOND_DBTP = -1;
/** Plafond du limiteur, sous le plafond exigé : le codage AAC remonte un peu les crêtes. */
const PLAFOND_LIMITEUR = -2.2;

/** Mesure EBU R128 d'un fichier (sonie intégrée, crête vraie, plage) avec loudnorm. */
export async function mesurer(fichier) {
  const { stderr } = await ffmpeg(['-i', fichier, '-map', '0:a:0', '-af', 'loudnorm=print_format=json', '-f', 'null', '-']);
  const m = stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!m) throw new Error(`Mesure de sonie impossible pour ${fichier}`);
  const j = JSON.parse(m[0]);
  return { lufs: Number(j.input_i), creteVraie: Number(j.input_tp), plage: Number(j.input_lra) };
}

/** Mixe les sons à leurs instants ; retourne le chemin du WAV brut (flottant, non normalisé). */
async function mixer(sons, duree, sortie) {
  if (sons.length === 0) {
    await ffmpeg(['-f', 'lavfi', '-t', nb(duree), '-i', 'anullsrc=r=48000:cl=stereo', '-c:a', 'pcm_f32le', sortie]);
    return sortie;
  }
  const entrees = [];
  const filtres = [];
  sons.forEach((s, k) => {
    entrees.push('-i', s.fichier);
    const f = ['aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=mono'];
    if (s.inverse) f.push('areverse');
    // Hauteur : 0,5 = une octave plus bas et deux fois plus long ; 2 = une octave plus haut et deux fois plus court.
    if (s.hauteur !== 1) f.push(`asetrate=${Math.round(48000 * s.hauteur)}`, 'aresample=48000');
    if (s.fondu) f.push(`afade=t=out:st=${nb(s.fondu.debut ?? 0)}:d=${nb(s.fondu.duree ?? 0.2)}`);
    if (s.gain) f.push(`volume=${nb(s.gain)}dB`);
    f.push(`adelay=${Math.round(s.t * 1000)}:all=1`);
    filtres.push(`[${k}:a]${f.join(',')}[s${k}]`);
  });
  const mix = sons.length === 1 ? '[s0]anull' : `${sons.map((_, k) => `[s${k}]`).join('')}amix=inputs=${sons.length}:normalize=0:dropout_transition=0`;
  filtres.push(`${mix},apad=whole_dur=${nb(duree)},atrim=0:${nb(duree)},aformat=channel_layouts=stereo[a]`);
  await ffmpeg([...entrees, '-filter_complex', filtres.join(';'), '-map', '[a]', '-c:a', 'pcm_f32le', sortie]);
  return sortie;
}

/** Niveau relatif d'un son du jeu après le limiteur, en dB (0 = le plus fort de la vidéo). Voir README.md. */
export function niveauParDefaut(son) {
  if (son === 'move') return -7;
  if (son === 'capture') return -3;
  if (son === 'select' || son === 'low' || son === 'error') return -8;
  if (son.startsWith('carte_')) return -6;
  return -7;
}

const durees = new Map();
async function dureeFichier(fichier) {
  if (!durees.has(fichier)) durees.set(fichier, Number((await ffprobeJSON(fichier)).format.duration));
  return durees.get(fichier);
}

/**
 * Regroupe les sons en événements : des sons qui se recouvrent (ou se suivent à moins de 50 ms) forment un événement,
 * dont le niveau est celui de son son le plus fort. Retourne [{ t, fin, niveau, sons }], dans l'ordre du temps.
 */
export async function evenements(sons) {
  const groupes = [];
  for (const s of [...sons].sort((x, y) => x.t - y.t)) {
    const fin = s.t + (await dureeFichier(s.fichier)) / s.hauteur;
    const niveau = Math.min(0, s.niveau ?? niveauParDefaut(s.son));
    const g = groupes.at(-1);
    if (g && s.t < g.fin + 0.05) {
      g.fin = Math.max(g.fin, fin);
      g.niveau = Math.max(g.niveau, niveau);
      g.sons.push(s.son);
    } else groupes.push({ t: s.t, fin, niveau, sons: [s.son] });
  }
  return groupes;
}

/** Filtre « volume » qui applique à chaque événement son niveau ; le niveau change dans le silence entre deux événements. */
function filtreNiveaux(groupes) {
  if (groupes.every((g) => g.niveau === 0)) return 'anull';
  let expr = nb(10 ** (groupes.at(-1).niveau / 20));
  for (let k = groupes.length - 2; k >= 0; k--) {
    const bascule = Math.max(groupes[k].t, Math.min(groupes[k + 1].t - 0.03, (groupes[k].fin + groupes[k + 1].t) / 2));
    expr = `if(lt(t,${nb(bascule)}),${nb(10 ** (groupes[k].niveau / 20))},${expr})`;
  }
  return `volume=volume='${expr}':eval=frame`;
}

/**
 * Fabrique la bande son normalisée (WAV 48 kHz stéréo 24 bits). Retourne { fichier, mesure, gain, evenements }.
 * Un montage sans aucun son donne une piste muette (et un avertissement de l'appelant).
 */
export async function fabriquerSon(sons, duree, dossier) {
  const brut = `${dossier}/son_brut.wav`;
  const fini = `${dossier}/son.wav`;
  await mixer(sons, duree, brut);
  if (sons.length === 0) {
    await ffmpeg(['-i', brut, '-c:a', 'pcm_s24le', fini]);
    return { fichier: fini, mesure: null, gain: 0, evenements: [] };
  }
  const groupes = await evenements(sons);
  const niveaux = filtreNiveaux(groupes);
  const plafond = nb(10 ** (PLAFOND_LIMITEUR / 20));
  const depart = await mesurer(brut);
  // Limiteurs suréchantillonnés quatre fois (crêtes entre les échantillons), sans rattrapage de niveau. Relâchement
  // long (250 ms) : le gain reste à peu près constant pendant un son bref, qui n'est donc pas déformé.
  const limiteur = `alimiter=limit=${plafond}:attack=5:release=250:asc=1:level=disabled`;
  const rendre = async (g) => {
    await ffmpeg(['-i', brut, '-af', [`volume=${nb(g)}dB`, 'aresample=192000', limiteur, niveaux, limiteur, 'aresample=48000'].join(','), '-c:a', 'pcm_s24le', '-ar', '48000', fini]);
    return mesurer(fini);
  };
  const gainDepart = CIBLE_LUFS - depart.lufs;
  let essai = gainDepart;
  let gain = essai;
  let mesure = null;
  for (let k = 0; k < 14; k++) {
    const m = await rendre(essai);
    if (!mesure || Math.abs(CIBLE_LUFS - m.lufs) < Math.abs(CIBLE_LUFS - mesure.lufs)) {
      gain = essai;
      mesure = m;
    }
    const ecart = CIBLE_LUFS - m.lufs;
    // Quand tout est écrasé contre le plafond, la sonie ne monte plus : inutile d'insister au-delà de 30 dB de plus.
    if (Math.abs(ecart) < 0.15 || essai + ecart > gainDepart + 30) break;
    essai += ecart;
  }
  if (essai !== gain) mesure = await rendre(gain);
  return { fichier: fini, mesure, gain, brut: depart, evenements: await sonieParEvenement(fini, groupes) };
}

/**
 * Sonie momentanée maximale (fenêtre de 400 ms, EBU R128) de chaque événement d'un fichier. Sert à vérifier
 * l'équilibre du mixage : l'explosion d'ouverture doit être l'événement le plus fort, pas l'égale d'un déplacement.
 */
export async function sonieParEvenement(fichier, groupes) {
  const { stdout, stderr } = await ffmpeg(['-i', fichier, '-map', '0:a:0', '-af', 'ebur128=metadata=1,ametadata=mode=print:key=lavfi.r128.M:file=-', '-f', 'null', '-']);
  const points = [];
  let t = null;
  for (const ligne of `${stdout}\n${stderr}`.split('\n')) {
    const a = ligne.match(/pts_time:([\d.]+)/);
    if (a) t = Number(a[1]);
    const b = ligne.match(/lavfi\.r128\.M=(-?[\d.]+)/);
    if (b && t !== null) points.push({ t, m: Number(b[1]) });
  }
  return groupes.map((g, k) => {
    const limite = Math.min(groupes[k + 1]?.t ?? Infinity, g.fin + 0.4);
    const m = points.filter((p) => p.t > g.t + 0.05 && p.t <= limite).map((p) => p.m);
    return { t: arrondi(g.t, 2), sons: g.sons.join(' + '), niveau: g.niveau, lufsMomentane: m.length ? Math.max(...m) : null };
  });
}
