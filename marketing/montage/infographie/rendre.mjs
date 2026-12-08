#!/usr/bin/env node
// Rend l'infographie D (Spellmate) : trois images fixes, la version animée de 15 s et sa couverture.
//   node marketing/montage/infographie/rendre.mjs [fr] [story] [en] [animee]     (sans argument : tout)
// Sources : gabarit.html, style.css, composition.js, contenu.mjs. Matière : marketing/rushes/ (vraies captures).
// Sorties : marketing/livrables/D_infographie_*.png et .mp4 ; fichiers de travail : marketing/montage/.cache/infographie/.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { CARTES, CHRONO, DUREES_EN, DUREES_FR, FAMILLES, ORDRE, SON_CARTE, TEXTES } from './contenu.mjs';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require('/opt/node-tools/node_modules/playwright'); }

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = resolve(ICI, '../../..');
const RUSHES = join(RACINE, 'marketing/rushes');
const LIVRABLES = join(RACINE, 'marketing/livrables');
const CACHE = join(RACINE, 'marketing/montage/.cache/infographie');
mkdirSync(LIVRABLES, { recursive: true });
mkdirSync(CACHE, { recursive: true });

// ---------- Données : D_cartes.json (textes du site) + contenu.mjs (règles courtes) ----------
const source = JSON.parse(readFileSync(join(RUSHES, 'D_cartes.json'), 'utf8')).cartes;
function cartes(langue) {
  return ORDRE.map((id) => {
    const s = source.find((c) => c.id === id);
    if (!s) throw new Error(`Carte absente de D_cartes.json : ${id}`);
    const famille = FAMILLES[s.famille.nom];
    if (!famille) throw new Error(`Famille inconnue : ${s.famille.nom}`);
    const t = CARTES[id][langue];
    let duree = DUREES_FR[s.duree] ?? s.duree;
    if (langue === 'en') {
      duree = DUREES_EN[s.duree];
      if (!duree) throw new Error(`Durée sans traduction : ${s.duree}`);
    }
    // La mention du Sablier fou est le champ « restriction », mot pour mot.
    let mention = t.mention ?? null;
    if (mention === true) mention = s.restriction;
    if (s.restriction && !mention) throw new Error(`Restriction oubliée pour ${id}`);
    return { id, nom: langue === 'fr' ? s.nom : t.nom, regle: t.regle, mention, mentionAnimee: t.mentionAnimee ?? null, apresDuree: t.apresDuree ?? null, duree,
      famille: { nom: famille[langue], cle: famille.cle }, teinte: s.carte.teinte };
  });
}
// Légende des familles : le texte français doit rester l'étiquette imprimée sur toutes les cartes de la famille.
for (const [nom, f] of Object.entries(FAMILLES)) {
  for (const s of source.filter((c) => c.famille.nom === nom && ORDRE.includes(c.id))) {
    if (s.carte[f.etiquette].toLowerCase() !== f.quand.fr) throw new Error(`Légende « ${f.quand.fr} » : la carte ${s.id} porte « ${s.carte[f.etiquette]} »`);
  }
}
const familles = (langue) => Object.values(FAMILLES).map((f) => ({ nom: f[langue], cle: f.cle, quand: f.quand[langue] }));
const donnees = (variante, langue) => ({ variante, langue, textes: TEXTES[langue], cartes: cartes(langue), familles: familles(langue), chrono: CHRONO });

// ---------- Contrôles dans la page : taille des textes, débordements, zone utile ----------
function controler({ zone, mini }) {
  const soucis = [];
  const scene = document.getElementById('scene').getBoundingClientRect();
  const boite = (e) => e.getBoundingClientRect();
  const marcheur = document.createTreeWalker(document.getElementById('scene'), NodeFilter.SHOW_TEXT);
  let plusPetit = Infinity;
  for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
    if (!n.textContent.trim() || n.parentElement.closest('svg')) continue;
    const e = n.parentElement;
    const taille = parseFloat(getComputedStyle(e).fontSize);
    plusPetit = Math.min(plusPetit, taille);
    if (taille < mini) soucis.push(`texte de ${taille} px : « ${n.textContent.trim()} »`);
    const plage = document.createRange();
    plage.selectNodeContents(n);
    const r = plage.getBoundingClientRect();
    if (r.left < scene.left + zone.x0 - 0.5 || r.right > scene.left + zone.x1 + 0.5 || r.top < zone.y0 - 0.5 || r.bottom > zone.y1 + 0.5)
      soucis.push(`hors zone (${Math.round(r.left)}, ${Math.round(r.top)}) → (${Math.round(r.right)}, ${Math.round(r.bottom)}) : « ${n.textContent.trim()} »`);
  }
  // Chaque texte reste dans sa case, son étape ou sa zone.
  for (const c of document.querySelectorAll('.pouvoir, .etape, .zone, .a-bandeau, .legende')) {
    const rc = boite(c);
    for (const e of c.querySelectorAll('.nom, .famille, .regle, .mention, .duree, p, .titre, .sous-titre, .atouts, .url, .note, span')) {
      if (c.matches('.zone, .legende') && e.closest('.pouvoir, .etape')) continue; // déjà contrôlé dans sa case
      const r = boite(e);
      if (r.left < rc.left - 0.5 || r.right > rc.right + 0.5 || r.top < rc.top - 0.5 || r.bottom > rc.bottom + 0.5)
        soucis.push(`déborde de ${c.className} : « ${e.textContent.trim()} »`);
    }
  }
  for (const t of document.querySelectorAll('.entete')) {
    const [a, b] = t.children;
    if (boite(a).right > boite(b).left - 2) soucis.push(`nom et famille se touchent : « ${t.textContent} »`);
  }
  return { soucis, plusPetit };
}

const ZONES = {
  fr: { x0: 0, x1: 1080, y0: 0, y1: 1350 },
  en: { x0: 0, x1: 1080, y0: 0, y1: 1350 },
  story: { x0: 0, x1: 1080, y0: 250, y1: 1500 },
  animee: { x0: 120, x1: 960, y0: 250, y1: 1250 }, // zone sûre des vidéos verticales
};

async function ouvrir(navigateur, variante, langue, hauteur) {
  const page = await navigateur.newPage({ viewport: { width: 1080, height: hauteur }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => { throw e; });
  await page.addInitScript((d) => { window.DONNEES = d; }, donnees(variante, langue));
  await page.goto(pathToFileURL(join(ICI, 'gabarit.html')).href);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
    window.ajuster();
  });
  return page;
}

function rapport(nom, { soucis, plusPetit }) {
  console.log(`${nom} : plus petit texte ${plusPetit} px, ${soucis.length} souci(s)`);
  for (const s of soucis) console.log(`  ! ${s}`);
  if (soucis.length) process.exitCode = 1;
}

async function imageFixe(navigateur, variante, langue, hauteur, fichier) {
  const page = await ouvrir(navigateur, variante, langue, hauteur);
  rapport(fichier, await page.evaluate(controler, { zone: ZONES[variante], mini: 28 }));
  await page.locator('#scene').screenshot({ path: join(LIVRABLES, fichier) });
  await page.close();
}

// ---------- Version animée ----------
function ffmpeg(args, options = {}) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8', maxBuffer: 1 << 26, ...options });
  if (r.status !== 0) throw new Error(`ffmpeg a échoué :\n${r.stderr}`);
  return r;
}

// Sons du jeu (marketing/rushes/sons/), aux instants de la chronologie.
function sonsAnimee() {
  const s = [{ t: 0, fichier: 'start.wav', gain: 1.2 }];
  for (const t of CHRONO.etapes.debut) s.push({ t, fichier: 'select.wav', gain: 1.6 });
  // Cartes : le début de la nappe est coupé, le son part « montee » avant la case, l'éclat tombe sur son apparition.
  const coupe = SON_CARTE.eclat - SON_CARTE.montee;
  ORDRE.forEach((id, i) => s.push({ t: CHRONO.grille.debut + i * CHRONO.grille.pas - SON_CARTE.montee, fichier: `carte_${id}.wav`, gain: SON_CARTE.gain, coupe,
    eclat: CHRONO.grille.debut + i * CHRONO.grille.pas }));
  s.push({ t: CHRONO.bandeau.debut, fichier: 'notify.wav', gain: 1.3 });
  s.push({ t: CHRONO.final.debut, fichier: 'end.wav', gain: 1.3 });
  return s;
}

function mixer(sons, duree, sortie) {
  const entrees = sons.flatMap((s) => ['-i', join(RUSHES, 'sons', s.fichier)]);
  const voies = sons.map((s, i) => {
    const coupe = s.coupe ? `atrim=start=${s.coupe},asetpts=PTS-STARTPTS,afade=t=in:d=0.15,` : '';
    return `[${i}:a]${coupe}aresample=48000,volume=${s.gain},adelay=${Math.round(s.t * 1000)}:all=1[a${i}]`;
  });
  const mix = `${sons.map((_, i) => `[a${i}]`).join('')}amix=inputs=${sons.length}:normalize=0,apad,atrim=0:${duree},aformat=channel_layouts=stereo[mix]`;
  const brut = join(CACHE, 'animee_mix_brut.wav');
  ffmpeg([...entrees, '-filter_complex', [...voies, mix].join(';'), '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s24le', brut]);
  // Sonie : loudnorm en deux passes (mesure, puis correction), -14 LUFS, crête vraie -1,5 dBTP.
  const cible = 'I=-14:TP=-1.5:LRA=11';
  const mesure = spawnSync('ffmpeg', ['-hide_banner', '-i', brut, '-af', `loudnorm=${cible}:print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const m = JSON.parse(mesure.stderr.slice(mesure.stderr.lastIndexOf('{')));
  const filtre = `loudnorm=${cible}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  ffmpeg(['-i', brut, '-af', `${filtre},aresample=48000`, '-t', String(duree), '-c:a', 'pcm_s24le', sortie]);
}

async function animee(navigateur) {
  const { duree, ips } = CHRONO;
  // Contrôle des textes, tous les plans affichés à leur état final (sur une page à part : le rendu repart d'une page intacte).
  const essai = await ouvrir(navigateur, 'animee', 'fr', 1920);
  await essai.evaluate(() => window.toutMontrer());
  rapport('D_infographie_animee.mp4', await essai.evaluate(controler, { zone: ZONES.animee, mini: 28 }));
  await essai.close();
  const page = await ouvrir(navigateur, 'animee', 'fr', 1920);

  const muet = join(CACHE, 'animee_muet.mp4');
  const codeur = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(ips), '-c:v', 'png', '-i', '-',
    '-vf', 'scale=1080:1920:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow',
    '-crf', '18', '-maxrate', '10M', '-bufsize', '20M', '-r', String(ips), '-g', String(ips * 2),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-an', muet], { stdio: ['pipe', 'inherit', 'inherit'] });
  const fini = new Promise((ok, ko) => codeur.on('close', (c) => (c === 0 ? ok() : ko(new Error(`ffmpeg : code ${c}`)))));
  const total = Math.round(duree * ips);
  for (let i = 0; i < total; i++) {
    await page.evaluate((t) => window.regler(t), i / ips);
    const png = await page.locator('#scene').screenshot({ type: 'png' });
    if (!codeur.stdin.write(png)) await new Promise((ok) => codeur.stdin.once('drain', ok));
    if (i % 60 === 0) process.stdout.write(`\r  image ${i} / ${total}`);
  }
  codeur.stdin.end();
  await fini;
  process.stdout.write('\n');

  // Couverture : l'accroche sur la vraie capture du plateau (état de la vidéo à 1 s).
  await page.evaluate((t) => window.regler(t), 1);
  await page.locator('#scene').screenshot({ path: join(LIVRABLES, 'D_infographie_animee_couverture.png') });
  await page.close();

  const sons = sonsAnimee();
  writeFileSync(join(CACHE, 'animee_sons.json'), JSON.stringify(sons, null, 2));
  const son = join(CACHE, 'animee_son.wav');
  mixer(sons, duree, son);
  const sortie = join(LIVRABLES, 'D_infographie_animee.mp4');
  ffmpeg(['-i', muet, '-i', son, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-t', String(duree), '-movflags', '+faststart', sortie]);
  console.log(`D_infographie_animee.mp4 : ${(statSync(sortie).size / 1e6).toFixed(2)} Mo`);
}

const demande = process.argv.slice(2);
const veut = (nom) => demande.length === 0 || demande.includes(nom);
const navigateur = await playwright.chromium.launch();
try {
  if (veut('fr')) await imageFixe(navigateur, 'fr', 'fr', 1350, 'D_infographie_fr.png');
  if (veut('story')) await imageFixe(navigateur, 'story', 'fr', 1920, 'D_infographie_story.png');
  if (veut('en')) await imageFixe(navigateur, 'en', 'en', 1350, 'D_infographie_en.png');
  if (veut('animee')) await animee(navigateur);
} finally {
  await navigateur.close();
}
