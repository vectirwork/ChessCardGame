#!/usr/bin/env node
// GIF du kit créateurs : un GIF par pouvoir filmé, tiré des rushes du jeu.
//
//   node marketing/montage/gifs.mjs            → tous les GIF dans marketing/livrables/gif/
//   node marketing/montage/gifs.mjs faille     → un seul
//
// Chaque GIF est cadré sur l'échiquier (aucune interface coupée), en 480 px de large, 15 images par seconde.
// L'adresse chess-powers.com est dans une bande ajoutée sous l'échiquier : elle ne cache aucune pièce.
// La boucle se fait par un fondu de la fin vers le début (`fondu`), pour éviter un saut à chaque tour.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RUSHES = join(RACINE, 'marketing', 'rushes');
const SORTIE = join(RACINE, 'marketing', 'livrables', 'gif');
const CACHE = join(RACINE, 'marketing', 'montage', '.cache', 'gif');

const LARGEUR = 480;
const BANDE = 44; // hauteur de la bande de l'adresse, en pixels du GIF
const IPS = 15;

// Cadres en pixels du rush (1080 × 1920). Échiquier plat (A3) : 37→1043 × 272→1272.
// Échiquier en perspective des parties (C2 à C5) : haut vers y 355, bas vers y 1260, toute la largeur en bas.
const PLAT = { x: 20, y: 262, l: 1040, h: 1025 };
const PERSPECTIVE = { x: 0, y: 330, l: 1080, h: 950 };

// entree / sortie en secondes du rush ; vitesse < 1 ralentit ; fondu = durée du raccord de boucle.
export const GIFS = {
  deflagration: { rush: 'A3_explosion_f3', entree: 3.05, sortie: 6.0, cadre: PLAT, fondu: 0 },
  faille: { rush: 'C2_sort_accueil', entree: 3.5, sortie: 6.4, cadre: PERSPECTIVE, fondu: 0.2 },
  grande_maree: { rush: 'C4_maree', entree: 2.35, sortie: 5.75, cadre: PERSPECTIVE, fondu: 0.27 },
  mur_de_glace: { rush: 'C5_mur', entree: 2.83, sortie: 4.6, cadre: PERSPECTIVE, fondu: 0.2 },
  ere_glaciaire: { rush: 'C3b_glace_arrivee', entree: 0.6, sortie: 2.4, cadre: PERSPECTIVE, fondu: 0.2, vitesse: 0.75 },
};

async function bandeau(chemin) {
  if (existsSync(chemin)) return;
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const inter = join(RACINE, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2');
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: LARGEUR, height: BANDE }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><style>
    @font-face { font-family: 'Inter'; font-weight: 100 900; src: url('file://${inter}') format('woff2'); }
    html, body { margin: 0; width: ${LARGEUR}px; height: ${BANDE}px; background: #0d0a1f; }
    body { display: flex; align-items: center; justify-content: center; }
    .b { padding: 5px 14px 6px; border-radius: 12px; background: #ffd257; color: #14102a;
         font: 850 22px/1 'Inter'; letter-spacing: -0.01em; white-space: nowrap; }
  </style></head><body><div class="b">chess-powers.com</div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: chemin });
  await navigateur.close();
}

function rendre(nom, g, png) {
  const vitesse = g.vitesse ?? 1;
  const duree = (g.sortie - g.entree) / vitesse; // durée de l'extrait dans le GIF
  const f = g.fondu;
  const c = g.cadre;
  const hauteur = Math.round((LARGEUR * c.h) / c.l / 2) * 2;
  let filtre = `[0:v]setpts=(PTS-STARTPTS)/${vitesse},fps=${IPS},crop=${c.l}:${c.h}:${c.x}:${c.y},scale=${LARGEUR}:${hauteur}:flags=lanczos`;
  if (f > 0) {
    // On retire les `f` premières secondes, puis on les fond sur la fin : la dernière image mène à la première.
    filtre += `,split[a][b];[a]trim=start=${f},setpts=PTS-STARTPTS[corps];[b]trim=end=${f},setpts=PTS-STARTPTS[tete];`;
    filtre += `[corps][tete]xfade=transition=fade:duration=${f}:offset=${(duree - 2 * f).toFixed(3)}`;
  }
  filtre += `,pad=${LARGEUR}:${hauteur + BANDE}:0:0[v];[v][1:v]overlay=0:${hauteur},split[p1][p2];`;
  filtre += `[p1]palettegen=max_colors=192:stats_mode=diff[pal];[p2][pal]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
  const sortie = join(SORTIE, `${nom}.gif`);
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', String(g.entree), '-t', String(g.sortie - g.entree),
    '-i', join(RUSHES, `${g.rush}.mp4`), '-i', png, '-filter_complex', filtre, '-loop', '0', sortie], { stdio: 'inherit' });
  const mo = statSync(sortie).size / 1e6;
  console.log(`${nom}.gif : ${LARGEUR} × ${hauteur + BANDE}, ${(duree - f).toFixed(2)} s, ${mo.toFixed(2)} Mo`);
  if (mo > 8) console.log(`  ATTENTION : plus de 8 Mo (limite d'envoi de Discord sans abonnement)`);
}

const demandes = process.argv.slice(2);
for (const n of demandes) if (!GIFS[n]) { console.error(`GIF inconnu : ${n}. Connus : ${Object.keys(GIFS).join(', ')}`); process.exit(1); }
mkdirSync(SORTIE, { recursive: true });
mkdirSync(CACHE, { recursive: true });
const png = join(CACHE, `bandeau-${LARGEUR}x${BANDE}.png`);
await bandeau(png);
for (const [nom, g] of Object.entries(GIFS)) if (!demandes.length || demandes.includes(nom)) rendre(nom, g, png);
