// Vignette : un rectangle du rush (l'échiquier, par exemple) montré net et réduit, posé sur le cadre du plan flouté
// et assombri. Elle sert quand l'échiquier remplit la zone sûre et ne laisse aucune place aux cartons : réduit, il
// libère une bande au-dessus de lui. Ce n'est qu'un recadrage et un flou de fond (règle 1 du brief) : tous les pixels
// viennent du rush, rien n'est redessiné.
//
// Dans un plan ou dans la couverture d'un montage :
//   "vignette": { "source": { "x": 48, "y": 273, "largeur": 984, "hauteur": 984 }, "x": 150, "y": 462, "largeur": 780,
//                 "rayon": 28, "flou": 26, "voile": 0.45 }
// `source` est en pixels du rush ; `x`, `y`, `largeur` en pixels de la sortie 1080 × 1920 ; `rayon` (coins arrondis)
// en pixels du rush. Le fond est le `cadre` du plan (fixe), flouté (`flou`) et assombri (`voile`, de 0 à 1).
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { DOSSIER_CACHE, HAUTEUR, LARGEUR, exiger, ffmpeg, nb } from './outils.mjs';

const pair = (x) => Math.max(2, Math.round(x / 2) * 2);

/** Lit et contrôle une vignette ; retourne sa forme complète. */
export function lireVignette(v, rush, ou) {
  const s = v.source;
  exiger(s && [s.x, s.y, s.largeur, s.hauteur].every((n) => typeof n === 'number'), `${ou} : "vignette.source" demande x, y, largeur et hauteur (pixels du rush).`);
  exiger(
    s.x >= 0 && s.y >= 0 && s.largeur > 0 && s.hauteur > 0 && s.x + s.largeur <= rush.largeur && s.y + s.hauteur <= rush.hauteur,
    `${ou} : la source de la vignette sort du rush ${rush.nom} (${rush.largeur} × ${rush.hauteur}).`,
  );
  const largeur = v.largeur ?? Math.min(s.largeur, LARGEUR);
  const hauteur = (largeur * s.hauteur) / s.largeur;
  const x = v.x ?? (LARGEUR - largeur) / 2;
  const y = v.y ?? (HAUTEUR - hauteur) / 2;
  exiger(x >= 0 && y >= 0 && x + largeur <= LARGEUR && y + hauteur <= HAUTEUR, `${ou} : la vignette sort de l'image (x ${x}, y ${y}, ${largeur} × ${Math.round(hauteur)}).`);
  const voile = v.voile ?? 0.45;
  exiger(voile >= 0 && voile <= 1, `${ou} : "vignette.voile" va de 0 à 1.`);
  return { source: { x: s.x, y: s.y, largeur: s.largeur, hauteur: s.hauteur }, x, y, largeur, hauteur, rayon: v.rayon ?? 0, flou: v.flou ?? 26, voile };
}

/** Point du rush → point de la sortie 1080 × 1920, dans la vignette. */
export function versSortieVignette(v, x, y) {
  const k = v.largeur / v.source.largeur;
  return { x: v.x + (x - v.source.x) * k, y: v.y + (y - v.source.y) * k, k };
}

/** Masque des coins arrondis (PNG en niveaux de gris, l × h), gardé en cache. */
async function masque(l, h, r) {
  const dossier = path.join(DOSSIER_CACHE, 'plans');
  mkdirSync(dossier, { recursive: true });
  const f = path.join(dossier, `masque_${l}x${h}_${nb(r).replace('.', '_')}.png`);
  if (!existsSync(f)) {
    const d = `hypot(max(abs(X+0.5-${l / 2})-${nb(l / 2 - r)},0),max(abs(Y+0.5-${h / 2})-${nb(h / 2 - r)},0))`;
    await ffmpeg(['-f', 'lavfi', '-i', `color=c=black:s=${l}x${h},format=gray,geq=lum='255*clip(${nb(r)}-${d}+0.5,0,1)'`, '-frames:v', '1', '-update', '1', f]);
  }
  return f;
}

/**
 * Graphe ffmpeg d'une vignette. `entree` est l'étiquette de l'image entière du rush (après les filtres de temps),
 * `cadre` le rectangle { l, h, x, y } du fond dans le rush, L × H la taille de sortie. Retourne les entrées à ajouter
 * (le masque), le graphe et l'étiquette de sortie. `indiceMasque` est le numéro de l'entrée du masque.
 */
export async function grapheVignette(v, { entree, cadre, L, H, indiceMasque = 1 }) {
  const e = L / LARGEUR;
  const l = pair(v.largeur * e);
  const h = pair(v.hauteur * e);
  const x = Math.round(v.x * e);
  const y = Math.round(v.y * e);
  const r = (v.rayon * l) / v.source.largeur;
  const fichierMasque = await masque(l, h, r);
  const s = v.source;
  const graphe = [
    `${entree}split[vg_a][vg_b]`,
    `[vg_a]crop=${cadre.l}:${cadre.h}:${cadre.x}:${cadre.y},scale=${L}:${H}:flags=bicubic,gblur=sigma=${nb(v.flou * e)}:steps=3,drawbox=x=0:y=0:w=iw:h=ih:color=0x0b0820@${nb(v.voile)}:t=fill[vg_fond]`,
    `[vg_b]crop=${Math.round(s.largeur)}:${Math.round(s.hauteur)}:${Math.round(s.x)}:${Math.round(s.y)},scale=${l}:${h}:flags=lanczos,format=yuv420p[vg_net]`,
    `[${indiceMasque}:v]format=gray[vg_m]`,
    `[vg_net][vg_m]alphamerge[vg_v]`,
    `[vg_fond][vg_v]overlay=${x}:${y}:format=yuv420,setsar=1[vg_sortie]`,
  ].join(';');
  return { entrees: ['-loop', '1', '-i', fichierMasque], graphe, sortie: '[vg_sortie]' };
}
