#!/usr/bin/env node
// Gabarit de montage Spellmate : rend une vidéo verticale à partir d'un fichier de montage JSON.
//
//   node marketing/montage/rendre.mjs marketing/montage/videos/<nom>.json [options]
//
// Produit marketing/livrables/<nom>.mp4 (1080 × 1920, 30 i/s, H.264 High, AAC 48 kHz) et <nom>_couverture.png.
// Options :
//   --essai            rendu rapide en 540 × 960 dans marketing/montage/sortie/<nom>_essai.mp4 (pas de couverture)
//   --extrait=A-B      ne garde que les secondes A à B (va dans sortie/, comme un essai ; combinable avec --essai)
//   --controle         après le rendu, écrit dans sortie/<nom>_controle/ une planche contact, les images de début et
//                      de fin de chaque carton, la première et la dernière image, la forme d'onde et un rapport JSON
//   --liste            affiche la ligne de temps (plans, cartons, sons) et s'arrête : rien n'est rendu
//
// Le format du fichier de montage, les styles et les règles du brief sont décrits dans marketing/montage/README.md.
// Les images du jeu viennent uniquement des rushes (marketing/rushes/) : ce programme coupe, recadre, change la
// vitesse et superpose des cartons, des ronds de toucher et le carton final. Il ne dessine jamais le jeu.
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { rendreCalque, rendreCalqueCouverture } from './lib/calques.mjs';
import { extraireImage, rendreFinal, rendrePlan } from './lib/images.mjs';
import { chargerMontage } from './lib/montage.mjs';
import { CIBLE_LUFS, PLAFOND_DBTP, fabriquerSon, mesurer } from './lib/son.mjs';
import { DOSSIER_CACHE, DOSSIER_LIVRABLES, DOSSIER_SORTIE, ErreurMontage, HAUTEUR, IPS, LARGEUR, ffmpeg, ffprobeJSON, nb } from './lib/outils.mjs';

const TAILLE_MAX_MO = 20;

function lireArguments(argv) {
  const o = { essai: false, controle: false, liste: false, extrait: null, fichier: null };
  for (const a of argv) {
    if (a === '--essai') o.essai = true;
    else if (a === '--controle') o.controle = true;
    else if (a === '--liste') o.liste = true;
    else if (a.startsWith('--extrait=')) {
      const m = a.slice(10).match(/^([\d.]+)-([\d.]+)$/);
      if (!m || Number(m[2]) <= Number(m[1])) throw new ErreurMontage('--extrait=A-B : deux instants en secondes, par exemple --extrait=2-5.5');
      o.extrait = { de: Number(m[1]), a: Number(m[2]) };
    } else if (a.startsWith('--')) throw new ErreurMontage(`Option inconnue : ${a}`);
    else o.fichier = a;
  }
  if (!o.fichier) throw new ErreurMontage('Usage : node marketing/montage/rendre.mjs marketing/montage/videos/<nom>.json [--essai] [--extrait=A-B] [--controle] [--liste]');
  return o;
}

const s2 = (t) => t.toFixed(2).padStart(6);

function afficherLigneDeTemps(m) {
  console.log(`\n${m.nom} : ${m.duree.toFixed(2)} s, ${m.images} images`);
  console.log('Plans');
  for (const p of m.plans) {
    const quoi = p.type === 'final' ? 'carton final' : `${p.rush.nom} ${p.entree} → ${p.sortie} s ×${p.vitesse}${p.rembobinage ? ' rembobiné' : ''}`;
    console.log(`  ${s2(p.debut)} → ${s2(p.fin)}  ${p.id.padEnd(16)} ${quoi}${p.transition.type === 'fondu' ? `  (fondu ${p.transition.duree} s)` : ''}`);
  }
  console.log('Cartons');
  for (const c of m.cartons) console.log(`  ${s2(c.debut)} → ${s2(c.fin)}  [${c.style}] ${c.texte.replace(/\n/g, ' / ')}`);
  if (m.final) console.log(`  ${s2(m.final.urlDebut)} → ${s2(m.final.urlFin)}  [final] ${m.final.url} · ${m.final.signature}`);
  console.log('Ronds de toucher');
  for (const r of m.touches) console.log(`  ${s2(r.t)}  ${r.plan ? r.plan.id : '(sortie)'} ${r.duree ? 'glissé' : 'toucher'} ${r.label ?? ''}`);
  console.log('Sons');
  for (const s of m.sons) console.log(`  ${s2(s.t)}  ${s.son}${s.gain ? ` ${s.gain > 0 ? '+' : ''}${s.gain} dB` : ''}${s.hauteur !== 1 ? ` hauteur ×${s.hauteur}` : ''}${s.inverse ? ' à l\'envers' : ''}${s.niveau !== undefined ? ` niveau ${s.niveau} dB` : ''}  (${s.origine})`);
  for (const a of m.avertissements) console.log(`ATTENTION : ${a}`);
  console.log('');
}

/** Assemble les plans (coupes et fondus), superpose le calque, ajoute le son et code la vidéo finale. */
async function assembler({ montage, fichiersPlans, calque, son, sortie, essai, extrait }) {
  const args = [];
  for (const f of fichiersPlans) args.push('-i', f);
  args.push('-framerate', String(IPS), '-i', calque, '-i', son);
  const n = fichiersPlans.length;
  const g = fichiersPlans.map((_, i) => `[${i}:v]setpts=PTS-STARTPTS,format=yuv420p,fps=${IPS}[p${i}]`);
  let acc = 'p0';
  montage.plans.forEach((p, i) => {
    if (i === 0) return;
    if (p.transition.type === 'fondu') g.push(`[${acc}][p${i}]xfade=transition=fade:duration=${nb(p.transition.duree)}:offset=${nb(p.debut)},fps=${IPS}[x${i}]`);
    else g.push(`[${acc}][p${i}]concat=n=2:v=1:a=0,fps=${IPS}[x${i}]`);
    acc = `x${i}`;
  });
  // Le calque est en RVB : conversion explicite en BT.709 (par défaut ffmpeg prendrait BT.601, les couleurs glisseraient).
  g.push(`[${n}:v]format=rgba,scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[calque]`);
  g.push(`[${acc}][calque]overlay=format=yuv420:eof_action=pass,format=yuv420p,setsar=1[v]`);
  args.push('-filter_complex', g.join(';'), '-map', '[v]', '-map', `${n + 1}:a`);
  if (extrait) args.push('-ss', nb(extrait.de), '-t', nb(extrait.a - extrait.de));
  else args.push('-frames:v', String(montage.images));
  args.push(
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-r', String(IPS), '-g', String(IPS * 2),
    ...(essai ? ['-preset', 'veryfast', '-crf', '26'] : ['-preset', 'slow', '-crf', '18', '-maxrate', '10M', '-bufsize', '20M']),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2', '-shortest', '-movflags', '+faststart', sortie,
  );
  await ffmpeg(args);
}

/** Vérifie le fichier rendu contre la règle 8 du brief ; retourne un résumé (et la liste des écarts). */
async function verifierSortie(fichier, { essai, extrait, muet }) {
  const info = await ffprobeJSON(fichier);
  const v = info.streams.find((s) => s.codec_type === 'video');
  const a = info.streams.find((s) => s.codec_type === 'audio');
  const tailleMo = statSync(fichier).size / 1e6;
  const sonie = muet ? null : await mesurer(fichier);
  const resume = {
    fichier, duree: Number(info.format.duration), tailleMo: Number(tailleMo.toFixed(2)), debitMbps: Number((Number(info.format.bit_rate) / 1e6).toFixed(2)),
    video: `${v.codec_name} ${v.profile} ${v.width}×${v.height} ${v.pix_fmt} ${v.r_frame_rate} i/s ${v.color_space ?? '?'}`,
    audio: `${a.codec_name} ${a.sample_rate} Hz ${a.channels} canaux ${Math.round(Number(a.bit_rate) / 1000)} kb/s`,
    lufs: sonie?.lufs ?? null, creteVraie: sonie?.creteVraie ?? null,
  };
  const ecarts = [];
  if (!essai) {
    if (v.width !== LARGEUR || v.height !== HAUTEUR) ecarts.push(`taille ${v.width}×${v.height}`);
    if (v.codec_name !== 'h264' || v.profile !== 'High' || v.pix_fmt !== 'yuv420p') ecarts.push(`vidéo ${v.codec_name} ${v.profile} ${v.pix_fmt}`);
    if (v.r_frame_rate !== `${IPS}/1`) ecarts.push(`cadence ${v.r_frame_rate}`);
    if (v.color_space !== 'bt709') ecarts.push(`espace colorimétrique ${v.color_space}`);
    if (a.codec_name !== 'aac' || a.sample_rate !== '48000' || a.channels !== 2) ecarts.push(`audio ${a.codec_name} ${a.sample_rate} ${a.channels}`);
    if (tailleMo > TAILLE_MAX_MO) ecarts.push(`${tailleMo.toFixed(1)} Mo, ${TAILLE_MAX_MO} au plus`);
    if (sonie && !extrait) {
      if (Math.abs(sonie.lufs - CIBLE_LUFS) > 1) ecarts.push(`sonie ${sonie.lufs} LUFS (cible ${CIBLE_LUFS})`);
      if (sonie.creteVraie > PLAFOND_DBTP) ecarts.push(`crête vraie ${sonie.creteVraie} dBTP (plafond ${PLAFOND_DBTP})`);
    }
  }
  return { resume, ecarts };
}

/** Dossier de contrôle : de quoi regarder la vidéo sans la lire (planche contact, cartons, boucle, son). */
async function ecrireControle({ montage, video, zones, resume, sonInfo, dossier, couverture }) {
  rmSync(dossier, { recursive: true, force: true });
  mkdirSync(dossier, { recursive: true });
  const colonnes = 8;
  const parPlanche = colonnes * 3;
  const pas = 4; // images par seconde sur la planche contact
  const total = Math.ceil(montage.duree * pas);
  for (let k = 0; k * parPlanche < total; k++) {
    await ffmpeg(['-i', video, '-vf', `fps=${pas},select='gte(n,${k * parPlanche})',scale=240:-2,tile=${colonnes}x3`, '-frames:v', '1', '-update', '1', path.join(dossier, `planche_${k + 1}.png`)]);
  }
  const image = async (t, nom) => {
    const i = Math.min(montage.images - 1, Math.max(0, Math.round(t * IPS)));
    await ffmpeg(['-i', video, '-vf', `select='eq(n,${i})',scale=540:-2`, '-frames:v', '1', '-update', '1', path.join(dossier, nom)]);
  };
  await image(0, 'image_premiere.png');
  await image(montage.duree, 'image_derniere.png');
  for (const [k, c] of montage.cartons.entries()) {
    await image(c.debut + 0.27, `carton_${String(k + 1).padStart(2, '0')}_debut.png`);
    await image(c.fin - 0.14, `carton_${String(k + 1).padStart(2, '0')}_fin.png`);
  }
  if (montage.final) {
    await image(montage.final.urlDebut, 'final_debut.png');
    await image(montage.final.urlFin - 1 / IPS, 'final_fin.png');
  }
  await ffmpeg(['-i', video, '-filter_complex', `[0:a]aformat=channel_layouts=mono,showwavespic=s=${Math.round(montage.duree * 100)}x240:colors=white:scale=sqrt[w];color=c=0x101030:s=${Math.round(montage.duree * 100)}x240[f];[f][w]overlay`, '-frames:v', '1', '-update', '1', path.join(dossier, 'onde.png')]);
  const rapport = {
    ...resume, couverture,
    plans: montage.plans.map((p) => ({ id: p.id, debut: p.debut, fin: p.fin, rush: p.rush?.nom, entree: p.entree, sortie: p.sortie, vitesse: p.vitesse })),
    cartons: zones, sons: montage.sons.map((s) => ({ t: s.t, son: s.son, gain: s.gain, niveau: s.niveau, hauteur: s.hauteur, origine: s.origine })),
    son: sonInfo, note: 'onde.png : 100 px par seconde. Planches : 4 images par seconde, de gauche à droite puis de haut en bas.',
  };
  writeFileSync(path.join(dossier, 'controle.json'), JSON.stringify(rapport, null, 2));
}

async function principal() {
  const o = lireArguments(process.argv.slice(2));
  const montage = chargerMontage(path.resolve(o.fichier));
  afficherLigneDeTemps(montage);
  if (o.liste) return;

  const brouillon = o.essai || !!o.extrait;
  const L = o.essai ? LARGEUR / 2 : LARGEUR;
  const H = o.essai ? HAUTEUR / 2 : HAUTEUR;
  const travail = path.join(DOSSIER_CACHE, montage.nom + (o.essai ? '_essai' : ''));
  mkdirSync(travail, { recursive: true });
  mkdirSync(DOSSIER_LIVRABLES, { recursive: true });
  mkdirSync(DOSSIER_SORTIE, { recursive: true });
  const journal = (x) => console.log(x);
  const t0 = Date.now();

  console.log('Plans (un rendu à la fois)');
  const fichiersPlans = [];
  for (const p of montage.plans) {
    if (p.type === 'rush') fichiersPlans.push(await rendrePlan(p, { L, H, journal }));
    else fichiersPlans.push(await rendreFinal(p, fichiersPlans[0], { L, H, journal }));
  }

  console.log('Calque (cartons, ronds de toucher, carton final)');
  const { motif, zones } = await rendreCalque(montage, { dossier: path.join(travail, 'calque'), echelle: L / LARGEUR, journal });

  console.log('Son');
  const sonInfo = await fabriquerSon(montage.sons, montage.duree, travail);
  if (sonInfo.mesure) console.log(`  ${montage.sons.length} sons, gain ${sonInfo.gain.toFixed(1)} dB → ${sonInfo.mesure.lufs} LUFS, crête vraie ${sonInfo.mesure.creteVraie} dBTP`);
  else console.log('  ATTENTION : aucun son dans ce montage, piste muette.');
  // Équilibre du mixage : sonie momentanée maximale de chaque événement (l'écouter reste nécessaire).
  for (const e of sonInfo.evenements) console.log(`  ${s2(e.t)}  ${String(e.lufsMomentane?.toFixed(1) ?? '?').padStart(6)} LUFS (niveau ${e.niveau} dB)  ${e.sons}`);

  const suffixe = o.extrait ? `_extrait_${o.extrait.de}-${o.extrait.a}` : '';
  const video = brouillon ? path.join(DOSSIER_SORTIE, `${montage.nom}${o.essai ? '_essai' : ''}${suffixe}.mp4`) : path.join(DOSSIER_LIVRABLES, `${montage.nom}.mp4`);
  console.log(`Assemblage → ${path.relative(process.cwd(), video)}`);
  await assembler({ montage, fichiersPlans, calque: motif, son: sonInfo.fichier, sortie: video, essai: o.essai, extrait: o.extrait });

  let couverture = null;
  if (montage.couverture && !brouillon) {
    const c = montage.couverture;
    couverture = path.join(DOSSIER_LIVRABLES, `${montage.nom}_couverture.png`);
    console.log(`Couverture → ${path.relative(process.cwd(), couverture)}`);
    const fond = await extraireImage(c.rush, c.t, c.cadre, path.join(travail, 'couverture_fond.png'), { vignette: c.vignette ?? null });
    const texte = await rendreCalqueCouverture(c, { dossier: travail, sortie: path.join(travail, 'couverture_texte.png') });
    await ffmpeg(['-i', fond, '-i', texte, '-filter_complex', '[0:v][1:v]overlay=format=rgb,format=rgb24', '-frames:v', '1', '-update', '1', couverture]);
  }

  const { resume, ecarts } = await verifierSortie(video, { essai: o.essai, extrait: o.extrait, muet: montage.sons.length === 0 });
  console.log(`\n${path.basename(video)} : ${resume.duree.toFixed(2)} s, ${resume.tailleMo} Mo, ${resume.debitMbps} Mb/s`);
  console.log(`  ${resume.video}\n  ${resume.audio}${resume.lufs !== null ? `, ${resume.lufs} LUFS, crête vraie ${resume.creteVraie} dBTP` : ''}`);
  if (o.controle) {
    const dossier = path.join(DOSSIER_SORTIE, `${path.basename(video, '.mp4')}_controle`);
    await ecrireControle({ montage, video, zones, resume, sonInfo, dossier, couverture });
    console.log(`Contrôle → ${path.relative(process.cwd(), dossier)}/ (planches, cartons, boucle, onde, controle.json)`);
  }
  console.log(`Rendu en ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
  for (const a of montage.avertissements) console.log(`ATTENTION : ${a}`);
  if (ecarts.length) {
    console.error(`\nÉCARTS AVEC LE FORMAT DU BRIEF : ${ecarts.join(' ; ')}`);
    process.exitCode = 2;
  }
}

principal().catch((e) => {
  console.error(e instanceof ErreurMontage ? `\nMontage refusé :\n${e.message}` : e);
  process.exitCode = 1;
});
