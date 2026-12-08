// Rendu des plans : chaque plan devient un fichier intermédiaire (sortie 9:16, 30 i/s) dans .cache/plans/, repris tel
// quel tant que ses réglages ne changent pas. Les images viennent des rushes ; ici on ne fait que couper, changer la
// vitesse, rembobiner, geler, recadrer (cadre fixe ou animé) et flouter le fond du carton final.
import { existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import path from 'node:path';
import { cadreA } from './montage.mjs';
import { DOSSIER_CACHE, HAUTEUR, IPS, LARGEUR, empreinte, exiger, ffmpeg, nb } from './outils.mjs';
import { grapheVignette } from './vignette.mjs';

const VERSION = 4;
const RATIO = HAUTEUR / LARGEUR;
const CODAGE = ['-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-r', String(IPS),
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

const pair = (x) => Math.max(2, Math.round(x / 2) * 2);

function signature(rush) {
  const s = statSync(rush.chemin);
  return [rush.nom, s.size, Math.round(s.mtimeMs)];
}

/**
 * Rectangle du rush qui contient le cadre pendant tout le plan (mouvement compris).
 * En 9:16 tant qu'un tel rectangle tient dans le rush. Sinon (un cadre qui descend le long d'un rush 1080 × 2400,
 * par exemple), le rectangle englobant tel quel, marqué `libre` : le filtre perspective ne doit jamais lire hors de
 * la boîte, il répéterait les pixels du bord et fabriquerait des images que le rush ne contient pas.
 */
function boiteDuPlan(plan) {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity, lMax = 0;
  for (let i = 0; i <= plan.images; i++) {
    const c = cadreA(plan, i / IPS);
    x1 = Math.min(x1, c.cx - c.largeur / 2);
    x2 = Math.max(x2, c.cx + c.largeur / 2);
    y1 = Math.min(y1, c.cy - (c.largeur * RATIO) / 2);
    y2 = Math.max(y2, c.cy + (c.largeur * RATIO) / 2);
    lMax = Math.max(lMax, c.largeur);
  }
  const { largeur: RL, hauteur: RH } = plan.rush;
  let boite;
  const l916 = Math.max(x2 - x1, (y2 - y1) / RATIO);
  const lRush = Math.min(RL, RH / RATIO);
  if (l916 <= lRush + 0.01) {
    const l = Math.min(l916 + 4, lRush);
    const h = l * RATIO;
    const x = Math.min(Math.max((x1 + x2) / 2 - l / 2, 0), RL - l);
    const y = Math.min(Math.max((y1 + y2) / 2 - h / 2, 0), RH - h);
    boite = { x: Math.floor(x), y: Math.floor(y), l: Math.floor(l), h: Math.floor(h), libre: false };
  } else {
    // Bords pairs (le recadrage en 4:2:0 arrondit sinon), 2 px de marge là où le rush le permet.
    const bas = (v) => Math.max(0, Math.floor((v - 2) / 2) * 2);
    const haut = (v, max) => Math.min(Math.floor(max / 2) * 2, Math.ceil((v + 2) / 2) * 2);
    const x = bas(x1), y = bas(y1);
    boite = { x, y, l: haut(x2, RL) - x, h: haut(y2, RH) - y, libre: true, lMax };
  }
  // Garde-fou : aucun cadre du trajet ne sort de la boîte (tolérance d'un pixel pour les arrondis).
  exiger(
    x1 >= boite.x - 1 && y1 >= boite.y - 1 && x2 <= boite.x + boite.l + 1 && y2 <= boite.y + boite.h + 1,
    `Plan « ${plan.id} » : le cadre animé (x ${Math.round(x1)} → ${Math.round(x2)}, y ${Math.round(y1)} → ${Math.round(y2)}) sort de sa boîte `
    + `(x ${boite.x} → ${boite.x + boite.l}, y ${boite.y} → ${boite.y + boite.h}) : le rendu étirerait les pixels du bord.`,
  );
  return boite;
}

/** Expression ffmpeg du cadre animé (filtre perspective, une évaluation par image ; `on` = numéro d'image). */
function expressionsCadre(plan, boite, L, H) {
  const { depart, arrivee, courbe } = plan.cadre;
  const t = `(on/${IPS})`;
  const p = `clip(${t}/${nb(plan.duree)},0,1)`;
  const e = { lineaire: p, douce: `(${p}*${p}*(3-2*${p}))`, ralentie: `(1-(1-${p})*(1-${p}))` }[courbe];
  const interp = (a, b) => (a === b ? nb(a) : `(${nb(a)}+(${nb(b - a)})*${e})`);
  const cx = interp(depart.cx, arrivee.cx);
  const cy = interp(depart.cy, arrivee.cy);
  const l = interp(depart.largeur, arrivee.largeur);
  const qx = L / boite.l;
  const qy = H / boite.h;
  const xg = `((${cx})-(${l})/2-${boite.x})*${nb(qx)}`;
  const xd = `((${cx})+(${l})/2-${boite.x})*${nb(qx)}`;
  const yh = `((${cy})-(${l})*${nb(RATIO / 2)}-${boite.y})*${nb(qy)}`;
  const yb = `((${cy})+(${l})*${nb(RATIO / 2)}-${boite.y})*${nb(qy)}`;
  return `perspective=x0='${xg}':y0='${yh}':x1='${xd}':y1='${yh}':x2='${xg}':y2='${yb}':x3='${xd}':y3='${yb}':sense=source:interpolation=cubic:eval=frame`;
}

/** Filtres de temps d'un plan : vitesse, rembobinage, gels. */
function filtresTemps(plan) {
  const f = ['setpts=PTS-STARTPTS', `setpts=PTS/${nb(plan.vitesse)}`, `fps=${IPS}`];
  if (plan.rembobinage) f.push('reverse', 'setpts=PTS-STARTPTS');
  // Une seconde gelée de plus en fin de plan : -frames:v coupe au nombre d'images exact.
  f.push(`tpad=start_mode=clone:start_duration=${nb(plan.gel.debut)}:stop_mode=clone:stop_duration=${nb(plan.gel.fin + 1)}`);
  return f;
}

/** Rend un plan filmé ; retourne le chemin du fichier intermédiaire (L × H, 30 i/s, plan.images images). */
export async function rendrePlan(plan, { L, H, journal }) {
  const dossier = path.join(DOSSIER_CACHE, 'plans');
  mkdirSync(dossier, { recursive: true });
  const cle = empreinte([VERSION, signature(plan.rush), plan.entree, plan.sortie, plan.vitesse, plan.rembobinage, plan.gel, plan.cadre, plan.images, L, H, ...(plan.vignette ? [plan.vignette] : []),
    // Boîte libre (trajet plus haut qu'un 9:16 du rush) : autre rendu qu'avant, donc autre fichier de cache.
    ...(plan.anime && !plan.vignette && boiteDuPlan(plan).libre ? ['boite-libre'] : [])]);
  const sortie = path.join(dossier, `${plan.id.replace(/[^\w-]/g, '_')}_${cle}.mp4`);
  if (existsSync(sortie)) return sortie;
  journal(`  plan « ${plan.id} » : ${plan.rush.nom} ${plan.entree} → ${plan.sortie} s${plan.rembobinage ? ' (rembobiné)' : ''} ×${plan.vitesse}, ${plan.images} images`);

  const filtres = filtresTemps(plan);
  if (plan.vignette) {
    // Vignette : le cadre du plan, flouté et assombri, sert de fond ; la source de la vignette est posée dessus, nette.
    const c = plan.cadre.depart;
    const l = pair(c.largeur);
    const h = pair(c.largeur * RATIO);
    const x = Math.round(Math.min(Math.max(c.cx - l / 2, 0), plan.rush.largeur - l));
    const y = Math.round(Math.min(Math.max(c.cy - h / 2, 0), plan.rush.hauteur - h));
    const v = await grapheVignette(plan.vignette, { entree: '[vg_temps]', cadre: { l, h, x, y }, L, H });
    const tmp = sortie.replace(/\.mp4$/, '.tmp.mp4');
    await ffmpeg(['-ss', nb(Math.max(0, plan.entree - 0.004)), '-t', nb(plan.sortie - plan.entree), '-i', plan.rush.chemin, ...v.entrees,
      '-filter_complex', `[0:v]${filtres.join(',')}[vg_temps];${v.graphe}`, '-map', v.sortie, '-frames:v', String(plan.images), ...CODAGE, tmp]);
    renameSync(tmp, sortie);
    return sortie;
  }
  if (!plan.anime) {
    const c = plan.cadre.depart;
    const l = pair(c.largeur);
    const h = pair(c.largeur * RATIO);
    const x = Math.round(Math.min(Math.max(c.cx - l / 2, 0), plan.rush.largeur - l));
    const y = Math.round(Math.min(Math.max(c.cy - h / 2, 0), plan.rush.hauteur - h));
    // Recadrer avant tout le reste : moins de pixels à retenir pour un rembobinage.
    filtres.unshift(`crop=${l}:${h}:${x}:${y}`);
    if (l !== L || h !== H) filtres.push(`scale=${L}:${H}:flags=lanczos`);
  } else {
    // Cadre animé : la boîte englobante est agrandie (1,5 fois la sortie), le filtre perspective y découpe le cadre
    // de chaque image avec une précision inférieure au pixel (pas de tremblement), puis on réduit.
    // Si le trajet ne tient pas dans une boîte 9:16 du rush, la boîte est libre : même grossissement (le cadre le
    // plus large fait 1,5 fois la sortie), et la sortie du filtre, qui a la taille de son entrée, est ramenée à L × H.
    const boite = boiteDuPlan(plan);
    const q = (L * 1.5) / boite.lMax;
    const L2 = boite.libre ? pair(boite.l * q) : pair(L * 1.5);
    const H2 = boite.libre ? pair(boite.h * q) : pair(H * 1.5);
    filtres.unshift(`crop=${boite.l}:${boite.h}:${boite.x}:${boite.y}`);
    filtres.push(`scale=${L2}:${H2}:flags=lanczos`, expressionsCadre(plan, boite, L2, H2), `scale=${L}:${H}:flags=lanczos`);
  }
  filtres.push('setsar=1');
  const tmp = sortie.replace(/\.mp4$/, '.tmp.mp4');
  await ffmpeg(['-ss', nb(Math.max(0, plan.entree - 0.004)), '-t', nb(plan.sortie - plan.entree), '-i', plan.rush.chemin,
    '-vf', filtres.join(','), '-frames:v', String(plan.images), ...CODAGE, tmp]);
  renameSync(tmp, sortie);
  return sortie;
}

/**
 * Plan du carton final : une image gelée et floutée (la première image de la vidéo par défaut, pour la boucle).
 * Dans les `raccord` dernières secondes le flou se retire : la dernière image est la première image, nette.
 */
export async function rendreFinal(final, premierPlan, { L, H, journal }) {
  const dossier = path.join(DOSSIER_CACHE, 'plans');
  let source = premierPlan;
  if (final.fond !== 'premiere-image') {
    const faux = {
      type: 'rush', id: 'fond-final', rush: final.fond.rush, entree: final.fond.t, sortie: Math.min(final.fond.rush.duree, final.fond.t + 1 / IPS),
      vitesse: 1, rembobinage: false, gel: { debut: 0, fin: 0 }, images: 1, duree: 1 / IPS,
      cadre: { depart: final.fond.cadre, arrivee: final.fond.cadre, courbe: 'douce' }, anime: false,
    };
    source = await rendrePlan(faux, { L, H, journal });
  }
  const s = statSync(source);
  const cle = empreinte([VERSION, source, s.size, Math.round(s.mtimeMs), final.images, final.raccord, final.flou, L, H]);
  const sortie = path.join(dossier, `final_${cle}.mp4`);
  if (existsSync(sortie)) return sortie;
  journal(`  carton final : fond flouté, ${final.images} images`);
  const D = final.duree;
  const sigma = (final.flou * L) / LARGEUR;
  const debutRaccord = Math.max(0, D - final.raccord);
  const dureeRaccord = Math.max(1 / IPS, final.raccord - 1 / IPS);
  const graphe = [
    `[0:v]select='eq(n,0)',setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=${nb(D + 1)},fps=${IPS},split[net][aflouter]`,
    `[aflouter]gblur=sigma=${nb(sigma)}:steps=3,format=yuva420p,fade=t=out:st=${nb(debutRaccord)}:d=${nb(dureeRaccord)}:alpha=1[flou]`,
    `[net][flou]overlay=format=yuv420,format=yuv420p,setsar=1[v]`,
  ].join(';');
  const tmp = sortie.replace(/\.mp4$/, '.tmp.mp4');
  await ffmpeg(['-i', source, '-filter_complex', graphe, '-map', '[v]', '-frames:v', String(final.images), ...CODAGE, tmp]);
  renameSync(tmp, sortie);
  return sortie;
}

/** Image fixe d'un rush (couverture) : PNG L × H, cadre fixe. */
export async function extraireImage(rush, t, cadre, sortie, { L = LARGEUR, H = HAUTEUR, vignette = null } = {}) {
  const l = pair(cadre.largeur);
  const h = pair(cadre.largeur * RATIO);
  const x = Math.round(Math.min(Math.max(cadre.cx - l / 2, 0), rush.largeur - l));
  const y = Math.round(Math.min(Math.max(cadre.cy - h / 2, 0), rush.hauteur - h));
  if (vignette) {
    const v = await grapheVignette(vignette, { entree: '[0:v]', cadre: { l, h, x, y }, L, H });
    await ffmpeg(['-ss', nb(Math.max(0, t - 0.004)), '-i', rush.chemin, ...v.entrees,
      '-filter_complex', `${v.graphe};${v.sortie}scale=in_color_matrix=bt709:in_range=tv,format=rgb24[vg_png]`, '-map', '[vg_png]', '-frames:v', '1', '-update', '1', sortie]);
    return sortie;
  }
  await ffmpeg(['-ss', nb(Math.max(0, t - 0.004)), '-i', rush.chemin, '-frames:v', '1',
    '-vf', `crop=${l}:${h}:${x}:${y},scale=${L}:${H}:flags=lanczos:in_color_matrix=bt709:in_range=tv,format=rgb24`, '-update', '1', sortie]);
  return sortie;
}
