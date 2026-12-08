// Petits outils communs du gabarit de montage : chemins, ffmpeg, empreintes, Playwright.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DOSSIER_MONTAGE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEPOT = path.resolve(DOSSIER_MONTAGE, '..', '..');
export const DOSSIER_RUSHES = path.join(DEPOT, 'marketing', 'rushes');
export const DOSSIER_SONS = path.join(DOSSIER_RUSHES, 'sons');
export const DOSSIER_LIVRABLES = path.join(DEPOT, 'marketing', 'livrables');
export const DOSSIER_CACHE = path.join(DOSSIER_MONTAGE, '.cache');
export const DOSSIER_SORTIE = path.join(DOSSIER_MONTAGE, 'sortie');

/** Format de sortie imposé par le brief (règle 8). */
export const LARGEUR = 1080;
export const HAUTEUR = 1920;
export const IPS = 30;

/** Zone sûre du texte (règle 4), en pixels de la sortie 1080 × 1920. */
export const ZONE_SURE = { x1: 120, x2: 960, y1: 250, y2: 1250, y2Final: 1500 };

export function empreinte(valeur) {
  return createHash('sha1').update(typeof valeur === 'string' ? valeur : JSON.stringify(valeur)).digest('hex').slice(0, 16);
}

export function arrondi(x, n = 4) {
  const k = 10 ** n;
  return Math.round(x * k) / k;
}

/** Nombre pour un filtre ffmpeg (point décimal, pas de notation exponentielle). */
export function nb(x) {
  return String(Number(x.toFixed(6)));
}

/** Lance une commande et rend { code, stdout, stderr } ; lève une erreur si le code de sortie n'est pas 0. */
export function lancer(commande, args, { tolere = false } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(commande, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (d) => (stdout += d));
    p.stderr.on('data', (d) => {
      stderr += d;
      if (stderr.length > 400000) stderr = stderr.slice(-200000);
    });
    p.on('error', reject);
    p.on('close', (code) => {
      if (code !== 0 && !tolere) {
        reject(new Error(`${commande} a échoué (code ${code})\n${commande} ${args.join(' ')}\n${stderr.slice(-3000)}`));
      } else resolve({ code, stdout, stderr });
    });
  });
}

export function ffmpeg(args, options) {
  return lancer('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], options);
}

export async function ffprobeJSON(fichier) {
  const { stdout } = await lancer('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', fichier]);
  return JSON.parse(stdout);
}

/** Playwright : node_modules du dépôt, sinon /opt/node-tools (machines des agents). */
export function chargerPlaywright() {
  const require = createRequire(import.meta.url);
  for (const p of [process.env.PLAYWRIGHT_PATH, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) {
    try {
      return require(p);
    } catch {
      /* suivant */
    }
  }
  throw new Error('Playwright introuvable (PLAYWRIGHT_PATH, node_modules ou /opt/node-tools).');
}

export class ErreurMontage extends Error {}

export function exiger(condition, message) {
  if (!condition) throw new ErreurMontage(message);
}
