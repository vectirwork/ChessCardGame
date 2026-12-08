// Sons du jeu en WAV (48 kHz, 24 bits, mono), pour le montage : le vrai src/client/sound.ts, rendu hors ligne.
//   node marketing/outils/sons.mjs [--out=marketing/rushes]      (ou par capture-rushes.mjs --only=E)
//
// Rien n'est refait à la main : la page importe le module du jeu tel quel (serveur Vite de développement, comme le banc
// test/sorts.mjs), et appelle ses fonctions exportées playSound(kind) et playCardSound(carte). Seul l'AudioContext de la
// fenêtre est remplacé par un OfflineAudioContext à 48 kHz (le module en crée un au premier son et le garde : chaque son
// est donc joué par une instance neuve du module, importée sous une adresse à elle) : le graphe Web Audio du jeu (gain
// général 0,55 compris) est calculé hors ligne, plus vite que le temps réel, au lieu de sortir sur la carte son.
// Le bruit (prise, coup, nappe des cartes) tire Math.random : il est semé (une graine par son), le grain du bruit
// change donc d'une partie à l'autre dans le jeu, pas sa forme. Le silence final est coupé (seuil -90 dBFS, plus 50 ms).
// Sorties : <out>/sons/<nom>.wav et <out>/sons/sons.json (nom → fichier, durée, crête, description).
// Les cartes de l'ancien catalogue « duel » ne sont pas rendues (seulement les 8 Pouvoirs de la formule actuelle).
import { createHash } from 'node:crypto';
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TAUX = 48000;
/** Durée calculée par son, avant la coupe du silence final (le plus long, une carte, dure moins de 2 s). */
const CALCUL_S = 3;

/** Sons de partie (playSound), avec ce qui les déclenche dans le client. */
const SONS = [
  ['move', 'Coup joué (sans prise ni échec) : claquement bref et note grave descendante.'],
  ['capture', 'Prise : claquement plus lourd et note triangle grave.'],
  ['check', 'Échec : deux notes aiguës (880 puis 1 320 Hz).'],
  ['start', 'Début de partie (mains révélées après le choix des cartes, partie de l’accueil qui commence) : arpège do-mi-sol montant.'],
  ['end', 'Fin de partie (mat, abandon, temps écoulé ; problème résolu par un mat) : arpège descendant sol-mi-do-sol.'],
  ['notify', 'Notification (l’adversaire a choisi ses cartes, réaction envoyée par l’adversaire, leçon réussie) : deux notes cristallines.'],
  ['low', 'Moins de 10 s à la pendule de la partie ou au compte à rebours du choix des cartes : bip court.'],
  ['select', 'Sélection : carte choisie au tirage, « Lancer ce sort », case visée par un sort, carte jouée en problème (glissando montant).'],
  ['error', 'Refus : coup illégal ou pas le meilleur coup en problème, carte impossible (bourdon en dents de scie).'],
];

/** Les 8 Pouvoirs (formule actuelle, catalogue « climats ») : nappe commune puis signature de la carte. */
const CARTES = [
  ['hourglass', 'Sablier fou'],
  ['truce', 'Trêve'],
  ['blood_moon', 'Lune de sang'],
  ['ice_age', 'Ère glaciaire'],
  ['blast', 'Déflagration'],
  ['ice_wall', 'Mur de glace'],
  ['rift', 'Faille'],
  ['tide', 'Grande Marée'],
];

/** Page vide servie par Vite ; le module du jeu y est importé à la demande. */
function pagePlugin() {
  return {
    name: 'spellmate:sons',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!(req.url ?? '').startsWith('/__sons')) return next();
        const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Sons</title></head><body></body></html>';
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(await server.transformIndexHtml(req.url, html));
      });
    },
  };
}

/** WAV PCM 24 bits mono. */
function wav24(echantillons, taux) {
  const n = echantillons.length;
  const buf = Buffer.alloc(44 + n * 3);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 3, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(taux, 24);
  buf.writeUInt32LE(taux * 3, 28);
  buf.writeUInt16LE(3, 32);
  buf.writeUInt16LE(24, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 3, 40);
  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, echantillons[i]));
    buf.writeIntLE(Math.round(v * 8388607), 44 + i * 3, 3);
  }
  return buf;
}

/** Coupe le silence final : dernier échantillon au-dessus de -90 dBFS, plus 50 ms. */
function couper(e, taux) {
  const seuil = 10 ** (-90 / 20);
  let fin = e.length;
  while (fin > 0 && Math.abs(e[fin - 1]) < seuil) fin--;
  return e.subarray(0, Math.min(e.length, fin + Math.round(0.05 * taux)));
}

/**
 * @param {import('playwright').Browser} nav navigateur déjà lancé
 * @param {string} racine racine du dépôt
 * @param {string} out dossier des rushes (les sons vont dans <out>/sons)
 */
export async function rendreSons(nav, racine, out) {
  const { createServer } = await import('vite');
  const dossier = path.join(out, 'sons');
  mkdirSync(dossier, { recursive: true });
  const server = await createServer({
    root: racine,
    configFile: false,
    cacheDir: path.join(os.tmpdir(), 'spellmate-sons-vite-' + createHash('sha1').update(racine).digest('hex').slice(0, 10)),
    logLevel: 'warn',
    server: { port: 0, strictPort: false, hmr: false, fs: { allow: [racine, realpathSync(path.join(racine, 'node_modules'))] } },
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [pagePlugin()],
  });
  await server.listen();
  const base = (server.resolvedUrls?.local[0] ?? '').replace(/\/$/, '');
  const ctx = await nav.newContext();
  const page = await ctx.newPage();
  const erreurs = [];
  page.on('pageerror', e => erreurs.push(e.message));
  try {
    await page.goto(`${base}/__sons`);
    const index = {};
    let n = 0;
    const rendre = async (appel, arg) => {
      n++;
      const r = await page.evaluate(
        async ([appel, arg, n, taux, duree]) => {
          // Hasard semé (mulberry32), une graine par son
          let a = (0x5eed + n * 7919) >>> 0;
          Math.random = () => {
            a = (a + 0x6d2b79f5) >>> 0;
            let t = a;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
          };
          let hors = null;
          // Le module crée son contexte au premier son : il reçoit un contexte hors ligne (resume sans effet avant le calcul)
          window.AudioContext = class extends OfflineAudioContext {
            constructor() {
              super(1, Math.ceil(taux * duree), taux);
              hors = this;
            }
            resume() {
              return Promise.resolve();
            }
          };
          const m = await import(`/src/client/sound.ts?son=${n}`);
          m[appel](arg);
          if (!hors) throw new Error('aucun contexte audio créé (son coupé ?)');
          const rendu = await hors.startRendering();
          const d = rendu.getChannelData(0);
          // Échantillons en base64 (Float32) : plus léger qu'un tableau JSON
          const octets = new Uint8Array(d.buffer.slice(0));
          let s = '';
          for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
          return btoa(s);
        },
        [appel, arg, n, TAUX, CALCUL_S],
      );
      const b = Buffer.from(r, 'base64');
      const brut = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
      const e = couper(brut, TAUX);
      let crete = 0;
      for (const v of e) crete = Math.max(crete, Math.abs(v));
      return { e, crete };
    };
    const ecrire = (nom, { e, crete }, description, extra = {}) => {
      const fichier = `${nom}.wav`;
      writeFileSync(path.join(dossier, fichier), wav24(e, TAUX));
      index[nom] = {
        fichier,
        duree: +(e.length / TAUX).toFixed(3),
        creteDBFS: +(20 * Math.log10(Math.max(crete, 1e-9))).toFixed(1),
        ...extra,
        description,
      };
      console.log(`  ${fichier} : ${index[nom].duree} s, crête ${index[nom].creteDBFS} dBFS`);
    };
    for (const [kind, description] of SONS) ecrire(kind, await rendre('playSound', kind), description, { fonction: `playSound('${kind}')` });
    for (const [id, nom] of CARTES) {
      const sig = id === 'ice_wall' ? 'signature « glace » (carillon aigu et crissement)' : 'signature générique (glissando triangle et éclat)';
      ecrire(`carte_${id}`, await rendre('playCardSound', id), `Carte ${nom} lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, ${sig}.`, {
        fonction: `playCardSound('${id}')`,
        carte: nom,
      });
    }
    if (erreurs.length) throw new Error(`erreurs dans la page des sons : ${erreurs.join(' | ')}`);
    const doc = {
      source: 'src/client/sound.ts (Web Audio, sons synthétisés), rendu hors ligne par OfflineAudioContext',
      format: `WAV PCM 24 bits, mono, ${TAUX} Hz`,
      note: 'Gain général du jeu (0,55) compris. Bruit semé : un rendu parmi d’autres possibles du même son. 7 des 8 Pouvoirs partagent la signature générique (dans le jeu aussi) : seuls le grain du bruit et la graine diffèrent.',
      sons: index,
    };
    writeFileSync(path.join(dossier, 'sons.json'), JSON.stringify(doc, null, 2) + '\n');
    return doc;
  } finally {
    await ctx.close();
    await server.close();
  }
}

// Lancement direct
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { lancerNavigateur } = await import('./lib/jeu.mjs');
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const arg = process.argv.find(a => a.startsWith('--out='))?.slice(6);
  const nav = await lancerNavigateur();
  try {
    await rendreSons(nav, racine, path.resolve(arg ?? path.join(racine, 'marketing/rushes')));
  } finally {
    await nav.close();
  }
}
