// Rushes publicitaires : séquences brutes de vrai gameplay, filmées dans le vrai client (dist/, le site construit,
// identique à la production), pour le montage de vidéos verticales (TikTok, Reels, Shorts) et d'une infographie.
//   node marketing/outils/capture-rushes.mjs [--only=A1,A2,B3,…] [--out=marketing/rushes] [--site=http://localhost:3000]
//
// Sans --site, le site construit est lancé sur une base neuve par scripts/serveur-jetable.mjs (npm run build d'abord).
// Rien n'est fabriqué : chaque coup passe par le vrai moteur (serveur ou navigateur) et la vraie interface, au doigt
// (écran tactile émulé). L'adversaire des parties « Défier un ami » est un second invité, piloté par un client
// socket.io brut (comme les suites de test/) : ses coups arrivent dans la page comme ceux d'un vrai joueur.
//
// Captures : vue de téléphone 432 × 768 CSS, densité 2,5 (1080 × 1920) ; gros plans à densité 4 (1728 × 3072) ; une
// vue 412 × 915 (densité 2,625, vidéo 1080 × 2400) pour les problèmes, trop hauts pour le 9:16. La page avance image
// par image sur une horloge pilotée (lib/horloge.mjs : rAF, minuteries, Date.now, animations CSS, hasard semé) et
// chaque image part en JPEG (qualité 95) dans ffmpeg (lib/rush.mjs : MP4 H.264, crf 12, 30 i/s, sans audio). Les temps
// morts (IA qui réfléchit, réseau) sont coupés. À côté de chaque <rush>.mp4, <rush>.json : durée, taille et les
// événements horodatés (touch, swipe, sound, move, cast, mark). Les sons sont ceux que le site a réellement joués.
//
// Groupes (--only accepte les noms de rush, ou le nom du groupe) :
//   A1          A1_choix_cartes (partie 10 + 0, huit pouvoirs) ; D2_ecran_choix_cartes.png
//   A2, A3      A2_lancement, A3_explosion_f3 (partie sans limite de temps) ; D3_deflagration_annoncee.png,
//               D3_deflagration_active.png
//   A3G         A3_explosion_f3_gros_plan (la même partie rejouée, filmée à densité 4 à partir de 3…Df6)
//   A4          A4_prenez_petit_412x915 (/problemes/carte-deflagration ; vue 412 × 915, voir groupeA4)
//   B1, B2, B3  /problemes/carte-lune : B1_position et B2_refus_txa7 en 432 × 768 et en 412 × 915 ;
//               B3_solution_412x915 seulement (voir groupeB3)
//   C1, C2      C1_accueil, C2_sort_accueil (accueil neuf, graine GRAINE_ACCUEIL) ; D3_faille.png
//   C2G         C2_sort_accueil_gros_plan (le même accueil rejoué, la Faille filmée à densité 4)
//   C3, C4, C5  C5_mur, C4_maree, C3_glace, C3b_glace_arrivee (partie entre amis) ; D3_mur_de_glace.png
//   C6          C6_mat (mat du berger dans une partie entre amis : coup de grâce, roi qui bascule)
//   C7          C7_defi_ami (/jouer → Défier un ami → Créer le lien ; site local servi sous https://chess-powers.com
//               pour que le lien affiché soit celui de la production, rien n'est envoyé à la production) ;
//               C7b_defi_ami_formulaire (le même à partir du formulaire, sans la porte « Partie amicale »)
//   D1          D1/<carte>_carte.png, D1/<carte>_embleme.png et .svg, D_cartes.json (page /cartes)
//   E           sons/*.wav et sons.json (marketing/outils/sons.mjs : le vrai src/client/sound.ts, rendu hors ligne)
//
// Un seul navigateur de capture à la fois (4 processeurs). Durée totale : de l'ordre d'une heure.
// À la fin : bilan-<date>.json (durées, repères, échecs) et INDEX.md réécrit (index-rushes.mjs). Pendant chaque rush, le
// texte visible est contrôlé toutes les 0,5 s (boutique, partie contre un humain au hasard, cartes du Duel) : `alertes`.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Adversaire,
  VUES,
  choisirSansFilmer,
  coupAdverse,
  creerInvitation,
  jouerAuDoigt,
  lancerNavigateur,
  lirePosition,
  nouvelleVue,
  servirSousDomaine,
  pas,
  pret,
  sanFr,
  sq,
  toucherCase,
} from './lib/jeu.mjs';
import { FPS, Rush, SansImage } from './lib/rush.mjs';
import { lancerServeur } from './lib/serveur.mjs';
import { ecrireIndex } from './index-rushes.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = path.resolve(arg('out') ?? path.join(RACINE, 'marketing/rushes'));
const ONLY = arg('only')?.split(',').map(s => s.trim().toUpperCase());
mkdirSync(OUT, { recursive: true });

/** Domaine public du jeu, sous lequel C7 sert le site local (lien d'invitation). */
const DOMAINE = 'chess-powers.com';

/** Graine du hasard semé de l'accueil : la main tirée est Mur de glace, Grande Marée, Faille. */
export const GRAINE_ACCUEIL = 1;

let BASE = arg('site')?.replace(/\/$/, '');
let serveur = null;
if (!BASE) {
  serveur = await lancerServeur(RACINE);
  BASE = serveur.base;
}
console.log('site', BASE, '· sorties', OUT);
const nav = await lancerNavigateur();
const bilan = {};

/** Le groupe tourne-t-il ? (--only absent : tous) */
const voulu = (...noms) => !ONLY || noms.some(n => ONLY.some(o => o === n.toUpperCase() || n.toUpperCase().startsWith(o + '_')));

/** Une fois la vidéo fermée : relevé pour le bilan. */
const garder = info => (bilan[info.nom] = { duree: info.duree, taille: `${info.largeur}x${info.hauteur}`, marques: info.evenements.filter(e => e.type === 'mark').map(e => `${e.t} ${e.label}`) });

/** Vérifie qu'aucun élément interdit n'est à l'écran (boutique, « Affronter un humain », carte du Duel). */
async function controleEcran(page, label) {
  const vu = await page.evaluate(() => {
    const visible = e => {
      const r = e.getBoundingClientRect();
      const s = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && s.visibility !== 'hidden' && s.opacity !== '0';
    };
    const textes = [...document.querySelectorAll('a, button')].filter(visible).map(e => e.textContent.trim());
    return textes.filter(t => /boutique|affronter un humain|chercher un vrai joueur/i.test(t));
  });
  if (vu.length) console.warn(`  ⚠ ${label} : à l'écran : ${vu.join(' | ')}`);
  return vu;
}

/** Taille de la vue d'un rush, avec sa description. */
const vue = (v, description) => ({ ...v, description });

// =====================================================================================================================
// A1 : choix des cartes (partie 10 + 0 : les huit pouvoirs, Sablier fou compris)
// =====================================================================================================================
async function groupeA1() {
  const { ctx, page } = await nouvelleVue(nav, VUES.telephone, { graine: 11 });
  const adv = new Adversaire(BASE, 'Hugo');
  try {
    const id = await creerInvitation(page, BASE, { tc: '10+0' });
    await pas(page, 15);
    // Le choix dure 45 s de temps réel au serveur, à partir de l'arrivée de l'adversaire : la capture doit valider avant
    const t0 = Date.now();
    await adv.rejoindre(id);
    await pret(page, () => !!document.querySelector('.cd-tile'), 'choix des cartes');
    // L'adversaire choisit avant le début du film (« Hugo a choisi ses cartes ») : chaque mise à jour du serveur recale le
    // compte à rebours sur le temps réel, plus rapide que le temps filmé ; une mise à jour en cours de film le ferait sauter.
    const n0 = await page.evaluate(() => window.__wsMaj);
    await adv.choisir(['ice_wall', 'blood_moon', 'tide']);
    await pret(page, n => window.__wsMaj > n, 'choix de l’adversaire reçu', 600, n0);
    await pas(page, 30);
    const rush = new Rush(page, OUT, 'A1_choix_cartes', vue(VUES.telephone, 'Écran de choix des cartes (formule Pouvoirs, partie Défier un ami 10 + 0) : Trêve, Déflagration, Faille, validation, mains révélées.'));
    await rush.duree(0.9);
    await rush.still(path.join(OUT, 'D2_ecran_choix_cartes.png'));
    const grille = await page.evaluate(() => {
      const t = document.querySelector('.cd-tile');
      for (let e = t.parentElement; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4) return e.className.split(' ').map(c => '.' + c).join('');
      }
      return null;
    });
    for (const nom of ['Trêve', 'Déflagration', 'Faille']) {
      // Défilement : la tuile vient vers le haut de la liste
      const dy = await page.evaluate(([sel, nom]) => {
        const g = sel ? document.querySelector(sel) : document.scrollingElement;
        const tile = [...document.querySelectorAll('.cd-tile')].find(t => t.textContent.includes(nom));
        const gr = sel ? g.getBoundingClientRect() : { top: 0, height: innerHeight };
        const tr = tile.getBoundingClientRect();
        return Math.round(tr.top - gr.top - gr.height * 0.12);
      }, [grille, nom]);
      if (Math.abs(dy) > 20) await rush.glisser(grille, dy, 0.42);
      await rush.duree(0.22);
      const box = await page.locator('.cd-tile', { hasText: nom }).first().boundingBox();
      await rush.toucher(box.x + box.width * 0.55, box.y + 46, nom);
      rush.mark(`${nom} choisie`);
      await rush.duree(0.5);
    }
    await rush.duree(0.2);
    await rush.toucherElement('.cd-validate', 'Valider mes cartes');
    rush.mark('validation');
    console.log(`  A1 : validé ${((Date.now() - t0) / 1000).toFixed(1)} s (temps réel) après l'arrivée de l'adversaire (limite 45 s)`);
    await rush.jusqua(() => !!document.querySelector('.cd-reveal'), 'mains révélées', 6);
    rush.mark('mains révélées');
    await rush.duree(3);
    await controleEcran(page, 'A1');
    garder(await rush.fermer({ partie: { cadence: '10+0', cartesBlancs: ['Trêve', 'Déflagration', 'Faille'], cartesNoirs: ['Mur de glace', 'Lune de sang', 'Grande Marée'] } }));
  } finally {
    adv.fermer();
    await ctx.close();
  }
}

// =====================================================================================================================
// A2, A3 : lancement de la Déflagration puis explosion en f3 (partie sans limite de temps : pas de pendule)
// =====================================================================================================================
/**
 * La partie de la Déflagration. `filmer` : 'normal' (A2 et A3 à densité 2,5) ou 'grosPlan' (rien jusqu'à 3…Df6, puis
 * A3 à densité 4).
 */
async function partieDeflagration(filmer) {
  const gros = filmer === 'grosPlan';
  const V = gros ? VUES.grosPlan : VUES.telephone;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: 21 });
  const adv = new Adversaire(BASE, 'Hugo');
  try {
    const id = await creerInvitation(page, BASE, { tc: 'none' });
    await pas(page, 10);
    await adv.rejoindre(id);
    await adv.choisir(['ice_wall', 'blood_moon', 'tide']);
    await choisirSansFilmer(page, ['Trêve', 'Déflagration', 'Faille']);
    await pas(page, 25);
    let r = gros ? new SansImage(page) : new Rush(page, OUT, 'A2_lancement', vue(V, 'Partie Défier un ami vue des Blancs : 1.e4 e5 2.Cf3 Cc6, carte Déflagration touchée, bulle de règle, « Lancer ce sort », annonce, 3.Fc4.'));
    await r.duree(0.6);
    await jouerAuDoigt(r, 'e2', 'e4', 'e4');
    await r.duree(0.7);
    await coupAdverse(r, adv, 'e7', 'e5');
    await r.duree(0.6);
    await jouerAuDoigt(r, 'g1', 'f3', 'Cf3');
    await r.duree(0.7);
    await coupAdverse(r, adv, 'b8', 'c6');
    await r.duree(0.9);
    await r.toucherElement(page.locator('.gs-fan-card', { hasText: 'Déflagration' }), 'carte Déflagration');
    r.mark('bulle de règle');
    await r.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cast'), 'bulle ouverte', 3);
    await r.duree(2.4);
    await r.toucherElement('.cbub-cast', 'Lancer ce sort');
    r.cast('Déflagration');
    r.mark('annonce de la Déflagration');
    await r.duree(0.7);
    if (!gros) await r.still(path.join(OUT, 'D3_deflagration_annoncee.png'));
    await r.jusqua(() => !!document.querySelector('.gs-fan-note.is-cast'), 'fin du sort', 8);
    await r.duree(1.0);
    await jouerAuDoigt(r, 'f1', 'c4', 'Fc4');
    await r.duree(1.0);
    if (!gros) {
      await controleEcran(page, 'A2');
      garder(await r.fermer());
      r = new Rush(page, OUT, 'A3_explosion_f3', vue(V, 'Suite : 3…Df6, la Déflagration arrive, 4.Cc3, 4…Dxf3 : la dame noire et le cavalier blanc explosent.'));
    }
    // 3…Df6 : la Déflagration arrive au début du tour suivant des Blancs
    if (gros) {
      await coupAdverse(r, adv, 'd8', 'f6');
      r = new Rush(page, OUT, 'A3_explosion_f3_gros_plan', vue(V, 'Gros plan (densité 4) de A3 : la même partie rejouée, filmée de l’arrivée de la Déflagration à l’explosion en f3.'));
      r.move('Df6');
      r.mark('3…Df6 joué (début du gros plan)');
    } else {
      await r.duree(0.5);
      await coupAdverse(r, adv, 'd8', 'f6');
    }
    await r.duree(0.3);
    r.mark('la Déflagration arrive');
    // Arrivée du Présage : la pastille « Déflagration » n'est plus « à venir »
    await r.jusqua(() => [...document.querySelectorAll('.gs-pw-chip')].some(c => c.textContent.includes('Déflagration') && !c.classList.contains('is-pending')), 'Déflagration active', 6);
    await r.duree(0.4);
    if (!gros) await r.still(path.join(OUT, 'D3_deflagration_active.png'));
    await r.duree(1.2);
    const actif = await page.evaluate(() => [...document.querySelectorAll('.gs-pw-chip')].map(c => c.textContent.trim()));
    console.log('  Déflagration à l’écran avant 4.Cc3 :', actif.join(' | '));
    await jouerAuDoigt(r, 'b1', 'c3', 'Cc3');
    await r.duree(1.0);
    const n0 = await page.evaluate(() => window.__wsMaj);
    await adv.jouer('f6', 'f3');
    await r.attendre(n => window.__wsMaj > n, 'Dxf3', { arg: n0 });
    r.move('Dxf3');
    r.mark('explosion en f3');
    await r.duree(2.8);
    const pos = await lirePosition(page);
    const f3 = pos[String(21)];
    console.log(`  après Dxf3 : case f3 ${f3 === undefined ? 'vide (la dame et le cavalier ont disparu)' : 'OCCUPÉE ⚠'}`);
    await controleEcran(page, 'A3');
    garder(await r.fermer({ verification: { deflagrationActive: actif, f3Vide: f3 === undefined } }));
  } finally {
    adv.fermer();
    await ctx.close();
  }
}

// =====================================================================================================================
// A4 : Prenez petit (/problemes/carte-deflagration)
// =====================================================================================================================
async function groupeA4() {
  // Vue 412 × 915 : à la résolution, le bouton « Problème suivant » prend le focus (autoFocus, Puzzles.tsx) et le
  // navigateur fait défiler la page jusqu'à lui. En 432 × 768, l'échiquier sort aussitôt de l'écran et l'explosion se
  // joue hors champ ; en 412 × 915, après un petit défilement au doigt, la case d5 et le bouton tiennent ensemble à
  // l'écran : pas de saut, l'explosion et le texte de la solution sont filmés.
  const V = VUES.haut;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: 31 });
  try {
    await page.goto(`${BASE}/problemes/carte-deflagration`);
    await pret(page, () => !!document.querySelector('.sq[data-sq="0"]') && !!document.querySelector('.ft-side'), 'problème');
    await pas(page, 20);
    const r = new Rush(page, OUT, 'A4_prenez_petit_412x915', vue(V, 'Problème « Prenez petit » (vue 412 × 915) : la Déflagration des Blancs est active ; défilement au doigt, exd5 : le pion et le cavalier disparaissent ; le texte de la solution apparaît ; retour à l’échiquier entier.'));
    await r.duree(1.5);
    await r.glisser(null, 165, 0.6);
    await r.duree(0.5);
    await jouerAuDoigt(r, 'e4', 'd5', 'exd5', { avant: 0 });
    r.mark('explosion en d5');
    const y0 = await page.evaluate(() => scrollY);
    await r.duree(3);
    const pos = await lirePosition(page);
    const y1 = await page.evaluate(() => scrollY);
    console.log(`  après exd5 : case d5 ${pos[String(35)] === undefined ? 'vide' : 'OCCUPÉE ⚠'} ; défilement ${y0} → ${y1}${y1 !== y0 ? ' ⚠ la page a sauté' : ' (pas de saut)'}`);
    await r.glisser(null, -y1, 0.7);
    r.mark('échiquier entier');
    await r.duree(2);
    await controleEcran(page, 'A4');
    garder(await r.fermer({ defilement: { avantLeCoup: y0, apres: y1 } }));
  } finally {
    await ctx.close();
  }
}

// =====================================================================================================================
// B : La Lune retournée (/problemes/carte-lune)
// =====================================================================================================================
async function pageLune(v, graine, defilement = 0) {
  const { ctx, page } = await nouvelleVue(nav, v, { graine });
  await page.goto(`${BASE}/problemes/carte-lune`);
  await pret(page, () => !!document.querySelector('.sq[data-sq="0"]') && !!document.querySelector('.ft-side'), 'problème de la Lune');
  if (defilement) await page.evaluate(y => window.scrollTo(0, y), defilement);
  await pas(page, 30);
  return { ctx, page };
}

async function groupeB1(v, nom, defilement) {
  const { ctx, page } = await pageLune(v, 41, defilement);
  try {
    const r = new Rush(page, OUT, nom, vue(v, 'Problème « La Lune retournée » : position de départ, Lune de sang des Noirs levée (échiquier teinté, pastille « Lune de sang »), immobile.'));
    await r.duree(4);
    await controleEcran(page, nom);
    garder(await r.fermer({ defilement }));
  } finally {
    await ctx.close();
  }
}

async function refusTxa7(v, nom, defilement) {
  const { ctx, page } = await pageLune(v, 42, defilement);
  try {
    const r = new Rush(page, OUT, nom, vue(v, 'Tentative Txa7 (la tour a1 prend a7) : refusée (clignotement, son d’erreur, « Ce n’est pas le meilleur coup. Réessayez. »).'));
    await r.duree(0.8);
    await jouerAuDoigt(r, 'a1', 'a7', 'Txa7 (refusé)', { avant: 0 });
    r.mark('refus');
    await r.jusqua(() => !!document.querySelector('.ft-note.bad'), 'message d’erreur', 2);
    r.mark('message d’erreur');
    const note = await page.evaluate(() => {
      const e = document.querySelector('.ft-note.bad');
      const b = e.getBoundingClientRect();
      return { texte: e.textContent, visible: b.top >= 0 && b.bottom <= innerHeight };
    });
    console.log(`  ${nom} : « ${note.texte} » ${note.visible ? 'visible en entier' : 'PAS entièrement visible ⚠'}`);
    await r.duree(2.6);
    await controleEcran(page, nom);
    garder(await r.fermer({ defilement }));
  } finally {
    await ctx.close();
  }
}

async function groupeB3() {
  // Vue 412 × 915, défilée de 120 px : la 8e rangée et le bouton « Problème suivant » (qui prend le focus à la
  // résolution) tiennent ensemble à l'écran, la page ne saute pas et le mat est filmé. En 432 × 768 c'est impossible :
  // la page saute au texte de la solution au moment du mat (voir groupeA4).
  const V = VUES.haut;
  const { ctx, page } = await pageLune(V, 43, 120);
  try {
    const r = new Rush(page, OUT, 'B3_solution_412x915', vue(V, 'Solution (vue 412 × 915) : Fxd5, réponse automatique Txd5 (la Lune oblige la tour à prendre), Te8 mat, le roi noir bascule ; le texte de la solution apparaît.'));
    await r.duree(0.8);
    await jouerAuDoigt(r, 'b3', 'd5', 'Fxd5', { avant: 0 });
    // Réponse automatique des Noirs (520 ms) : Txd5
    await r.jusqua(() => !!document.querySelector('.piece[data-at="35"]') && [...document.querySelectorAll('.piece[data-at="59"]')].every(p => p.classList.contains('vanish')), 'réponse Txd5', 3);
    r.move('Txd5');
    await r.duree(0.9);
    await jouerAuDoigt(r, 'e1', 'e8', 'Te8#', { avant: 0 });
    r.mark('mat');
    await r.jusqua(() => !!document.querySelector('.piece.is-mated'), 'roi maté', 3);
    r.mark('le roi bascule');
    await r.duree(3);
    const y = await page.evaluate(() => scrollY);
    console.log(`  B3 : défilement après le mat ${y}${y !== 120 ? ' ⚠ la page a sauté' : ' (pas de saut)'}`);
    await controleEcran(page, 'B3');
    garder(await r.fermer({ defilement: 120 }));
  } finally {
    await ctx.close();
  }
}

// =====================================================================================================================
// C1, C2 : accueil neuf (zéro clic) ; C2G : le même accueil rejoué, la Faille en gros plan
// =====================================================================================================================
/** Attend la réponse de l'Oracle : calcul du Worker hors champ (horloge arrêtée), puis son temps de réflexion filmé. */
async function reponseOracle(r, page, plyAvant) {
  await r.attendre(() => window.__workerIn >= window.__workerOut && window.__workerOut > 0, 'calcul de l’Oracle', { max: 60000 });
  const lire = () => {
    try {
      const s = JSON.parse(localStorage.getItem('sm:odyssee:partie'))?.state;
      return s ? { ply: s.ply ?? s.log.filter(e => e.k === 'move').length, log: s.log } : null;
    } catch {
      return null;
    }
  };
  for (let i = 0; i < 8 * FPS; i++) {
    const s = await page.evaluate(lire);
    if (s && s.log.filter(e => e.k === 'move').length > plyAvant) {
      const m = [...s.log].reverse().find(e => e.k === 'move');
      const cartes = s.log.filter(e => e.k === 'card' && e.c === 'b').length;
      return { san: sanFr(m.san), m, cartes };
    }
    await r.image();
  }
  throw new Error('l’Oracle n’a pas joué');
}

/** Coups possibles de la pièce touchée : cases marquées par l'échiquier (points des coups légaux). */
async function coupsMarques(page) {
  return page.evaluate(() => {
    const boards = [...document.querySelectorAll('.board-wrap')].filter(b => b.getBoundingClientRect().width > 0);
    boards.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    return boards.length ? [...boards[0].querySelectorAll('.sq')].filter(e => e.querySelector('.hint')).map(e => +e.dataset.sq) : [];
  });
}

async function accueil(filmer) {
  const gros = filmer === 'grosPlan';
  const V = gros ? VUES.grosPlan : VUES.telephone;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: GRAINE_ACCUEIL });
  try {
    await page.goto(`${BASE}/`);
    await pret(page, () => !!document.querySelector('.o-hand-names') && !!document.querySelector('.sq[data-sq="12"]'), 'accueil');
    const main = await page.evaluate(() => [...document.querySelectorAll('.o-hand-names .o-hand-n')].map(e => e.textContent));
    console.log(`  main de l'accueil (graine ${GRAINE_ACCUEIL}) : ${main.join(', ')}`);
    let r = gros ? new SansImage(page) : new Rush(page, OUT, 'C1_accueil', vue(V, `Accueil neuf (aucun stockage, graine ${GRAINE_ACCUEIL}) : on touche le pion e2, on joue e4 ; l’échiquier passe en plein écran, l’Oracle répond ; un deuxième coup et sa réponse.`));
    await r.duree(1.8);
    await controleEcran(page, 'C1 (début)');
    // Premier coup : e2-e4, au doigt sur l'échiquier de l'accueil
    await jouerAuDoigt(r, 'e2', 'e4', 'e4', { avant: 0, entre: 0.6 });
    r.mark('premier coup : l’échiquier passe en plein écran');
    let rep = await reponseOracle(r, page, 1);
    r.move(rep.san);
    r.mark(`réponse de l’Oracle (${rep.san})`);
    console.log(`  Oracle : ${rep.san}${rep.cartes ? ' (avec une carte)' : ''}`);
    await r.duree(1.0);
    // Deuxième coup : le premier coup possible de cette liste (selon la réponse de l'Oracle)
    let joue = null;
    for (const [from, to, san] of [['g1', 'f3', 'Cf3'], ['d2', 'd4', 'd4'], ['b1', 'c3', 'Cc3'], ['f1', 'c4', 'Fc4']]) {
      const pos = await lirePosition(page);
      if (pos[String(sq(to))] !== undefined) continue;
      await toucherCase(r, from);
      await r.duree(0.45);
      const marques = await coupsMarques(page);
      if (marques.length && !marques.includes(sq(to))) {
        await toucherCase(r, from);
        await r.duree(0.3);
        continue;
      }
      await toucherCase(r, to);
      r.move(san);
      joue = san;
      break;
    }
    if (!joue) throw new Error('aucun deuxième coup jouable');
    rep = await reponseOracle(r, page, 3);
    r.move(rep.san);
    r.mark(`réponse de l’Oracle (${rep.san})`);
    console.log(`  Oracle : ${rep.san}${rep.cartes ? ' (avec une carte)' : ''}`);
    await r.duree(1.2);
    if (!gros) {
      await controleEcran(page, 'C1');
      garder(await r.fermer({ graine: GRAINE_ACCUEIL, main }));
      r = new Rush(page, OUT, 'C2_sort_accueil', vue(V, 'Sur l’accueil : carte Faille touchée, bulle de règle, « Lancer ce sort », rangée choisie, effet 3D complet.'));
      await r.duree(0.5);
    } else {
      r = new Rush(page, OUT, 'C2_sort_accueil_gros_plan', vue(V, 'Gros plan (densité 4) de C2 : le même accueil rejoué (même graine), la Faille filmée de la carte touchée à la fin de l’effet.'));
      await r.duree(0.3);
    }
    await r.toucherElement(page.locator('.gs-fan-card', { hasText: 'Faille' }), 'carte Faille');
    r.mark('bulle de règle');
    await r.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cast'), 'bulle ouverte', 3);
    await r.duree(2.2);
    await r.toucherElement('.cbub-cast', 'Lancer ce sort');
    r.mark('choix de la rangée');
    await r.jusqua(() => document.querySelectorAll('.sq.target').length > 0, 'cases ciblables', 3);
    await r.duree(0.9);
    // Une case de la 5e rangée (d5), sinon de la 4e
    const cibles = await page.evaluate(() => [...document.querySelectorAll('.sq.target')].map(e => +e.dataset.sq));
    const cible = ['d5', 'e5', 'c5', 'd4', 'c4'].find(s => cibles.includes(sq(s))) ?? null;
    if (!cible) throw new Error('aucune case de la Faille');
    await toucherCase(r, cible);
    r.cast('Faille');
    r.mark(`Faille sur la rangée de ${cible}`);
    await r.duree(1.1);
    if (!gros) await r.still(path.join(OUT, 'D3_faille.png'));
    await r.jusqua(() => !!document.querySelector('.gs-fan-note.is-cast'), 'fin du sort', 8);
    r.mark('fin de l’effet');
    await r.duree(1.5);
    await controleEcran(page, gros ? 'C2G' : 'C2');
    garder(await r.fermer({ graine: GRAINE_ACCUEIL, rangee: cible }));
  } finally {
    await ctx.close();
  }
}

// =====================================================================================================================
// C3, C4, C5 : Mur de glace, Grande Marée, Ère glaciaire lancés dans une partie entre amis (avec l'effet 3D)
// =====================================================================================================================
async function groupeC345() {
  const V = VUES.telephone;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: 51 });
  const adv = new Adversaire(BASE, 'Hugo');
  try {
    const id = await creerInvitation(page, BASE, { tc: 'none' });
    await pas(page, 10);
    await adv.rejoindre(id);
    await adv.choisir(['truce', 'blood_moon', 'blast']);
    await choisirSansFilmer(page, ['Mur de glace', 'Grande Marée', 'Ère glaciaire']);
    await pas(page, 25);
    const h = new SansImage(page);
    await jouerAuDoigt(h, 'e2', 'e4', 'e4');
    await coupAdverse(h, adv, 'e7', 'e5');
    await h.duree(0.8);

    // C5 : Mur de glace en d4
    let r = new Rush(page, OUT, 'C5_mur', vue(V, 'Mur de glace lancé (partie entre amis) : carte touchée, bulle, « Lancer ce sort », case d4 choisie, effet 3D ; puis 2.Cf3.'));
    await r.duree(0.5);
    await r.toucherElement(page.locator('.gs-fan-card', { hasText: 'Mur de glace' }), 'carte Mur de glace');
    await r.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cast'), 'bulle ouverte', 3);
    await r.duree(1.6);
    await r.toucherElement('.cbub-cast', 'Lancer ce sort');
    await r.jusqua(() => document.querySelectorAll('.sq.target').length > 0, 'cases ciblables', 3);
    await r.duree(0.7);
    await toucherCase(r, 'd4');
    r.cast('Mur de glace');
    r.mark('mur de glace en d4');
    await r.jusqua(() => !!document.querySelector('.gs-fan-note.is-cast'), 'fin du sort', 8);
    r.mark('fin de l’effet');
    await r.duree(0.8);
    await r.still(path.join(OUT, 'D3_mur_de_glace.png'));
    await jouerAuDoigt(r, 'g1', 'f3', 'Cf3');
    await r.duree(1.0);
    await controleEcran(page, 'C5');
    garder(await r.fermer());
    await coupAdverse(h, adv, 'b8', 'c6');
    await h.duree(0.8);

    // C4 : Grande Marée (remplace le coup)
    r = new Rush(page, OUT, 'C4_maree', vue(V, 'Grande Marée lancée (partie entre amis) : carte touchée, bulle, « Lancer ce sort » ; tous les pions qui le peuvent avancent d’une case, des deux côtés.'));
    await r.duree(0.5);
    const avant = await lirePosition(page);
    await r.toucherElement(page.locator('.gs-fan-card', { hasText: 'Grande Marée' }), 'carte Grande Marée');
    await r.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cast'), 'bulle ouverte', 3);
    await r.duree(1.6);
    await r.toucherElement('.cbub-cast', 'Lancer ce sort');
    r.cast('Grande Marée');
    r.mark('la marée monte');
    await r.duree(3.2);
    const apres = await lirePosition(page);
    const bouges = Object.keys(avant).filter(k => avant[k] !== apres[k]).length;
    r.mark('fin de l’effet');
    await r.duree(0.8);
    console.log(`  Grande Marée : ${bouges} cases ont changé`);
    await controleEcran(page, 'C4');
    garder(await r.fermer());
    // Réponse des Noirs : un pion du bord (h6-h5, après la marée)
    const posN = await lirePosition(page);
    if (posN[String(sq('h6'))] !== undefined) await coupAdverse(h, adv, 'h6', 'h5');
    else await coupAdverse(h, adv, 'a7', 'a6');
    await h.duree(0.8);

    // C3 : Ère glaciaire (Présage : annoncée maintenant, arrive au début du tour suivant des Blancs)
    r = new Rush(page, OUT, 'C3_glace', vue(V, 'Ère glaciaire lancée (partie entre amis) : carte touchée, bulle, « Lancer ce sort », annonce du Présage ; puis Fe2.'));
    await r.duree(0.5);
    await r.toucherElement(page.locator('.gs-fan-card', { hasText: 'Ère glaciaire' }), 'carte Ère glaciaire');
    await r.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cast'), 'bulle ouverte', 3);
    await r.duree(1.6);
    await r.toucherElement('.cbub-cast', 'Lancer ce sort');
    r.cast('Ère glaciaire');
    r.mark('annonce de l’Ère glaciaire');
    await r.jusqua(() => !!document.querySelector('.gs-fan-note.is-cast'), 'fin du sort', 8);
    await r.duree(0.8);
    await jouerAuDoigt(r, 'f1', 'e2', 'Fe2');
    await r.duree(0.8);
    await controleEcran(page, 'C3');
    garder(await r.fermer());

    r = new Rush(page, OUT, 'C3b_glace_arrivee', vue(V, 'Suite : les Noirs jouent, l’Ère glaciaire arrive au début du tour des Blancs : tous les pions sont gelés.'));
    await r.duree(0.4);
    // Un coup de cavalier noir (après la marée, f6 est pris par un pion) : le premier légal de la liste
    for (const [de, vers] of [['g8', 'e7'], ['g8', 'h6'], ['c6', 'b4'], ['a7', 'a6']]) {
      try {
        await coupAdverse(r, adv, de, vers);
        break;
      } catch (e) {
        if (!/refusé/.test(e.message)) throw e;
      }
    }
    r.mark('l’Ère glaciaire arrive');
    await r.jusqua(() => document.querySelectorAll('.piece.chilled').length > 0, 'pions gelés', 6);
    r.mark('pions gelés');
    await r.duree(3);
    await controleEcran(page, 'C3b');
    garder(await r.fermer());
  } finally {
    adv.fermer();
    await ctx.close();
  }
}

// =====================================================================================================================
// C6 : un mat dans une partie entre amis (coup de grâce, roi qui bascule, carte de fin)
// =====================================================================================================================
async function groupeC6() {
  const V = VUES.telephone;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: 61 });
  const adv = new Adversaire(BASE, 'Hugo');
  try {
    const id = await creerInvitation(page, BASE, { tc: 'none' });
    await pas(page, 10);
    await adv.rejoindre(id);
    await adv.choisir(['truce', 'blood_moon', 'ice_age']);
    await choisirSansFilmer(page, ['Trêve', 'Faille', 'Grande Marée']);
    await pas(page, 25);
    const h = new SansImage(page);
    await jouerAuDoigt(h, 'e2', 'e4', 'e4');
    await coupAdverse(h, adv, 'e7', 'e5');
    await jouerAuDoigt(h, 'f1', 'c4', 'Fc4');
    await coupAdverse(h, adv, 'b8', 'c6');
    await jouerAuDoigt(h, 'd1', 'h5', 'Dh5');
    await coupAdverse(h, adv, 'g8', 'f6');
    // Hors champ : une carte touchée (bulle ouverte) puis « Annuler ». Le site ne crée sa scène 3D qu'à la première
    // intention de jouer une carte (ou au premier sort) ; sans elle, au mat, pas de coup de grâce : la chute du roi seule.
    await h.toucherElement(page.locator('.gs-fan-card', { hasText: 'Trêve' }), 'carte Trêve');
    await h.jusqua(() => !!document.querySelector('.card-bubble.is-open .cbub-cancel'), 'bulle ouverte', 3);
    await h.duree(0.6);
    await h.toucherElement('.card-bubble.is-open .cbub-cancel', 'Annuler');
    await h.jusqua(() => !document.querySelector('.card-bubble.is-open') && !!document.querySelector('.vfx-canvas'), 'scène 3D prête', 10);
    await h.duree(1.5);
    const r = new Rush(page, OUT, 'C6_mat', vue(V, 'Mat du berger dans une partie entre amis : 4.Dxf7#, le roi noir bascule avec le coup de grâce (gerbe 3D), carte de fin.'));
    await r.duree(0.8);
    await jouerAuDoigt(r, 'h5', 'f7', 'Dxf7#', { avant: 0 });
    r.mark('mat');
    await r.jusqua(() => !!document.querySelector('.piece.is-mated'), 'roi maté', 4);
    r.mark('le roi bascule');
    await r.duree(4.5);
    r.mark('fin');
    await controleEcran(page, 'C6');
    garder(await r.fermer());
  } finally {
    adv.fermer();
    await ctx.close();
  }
}

// =====================================================================================================================
// C7 : /jouer → Défier un ami → Créer le lien → lien créé
// =====================================================================================================================
async function groupeC7() {
  const V = VUES.telephone;
  const { ctx, page } = await nouvelleVue(nav, V, { graine: 71, stockage: { 'sm:guestName': 'Lucie' } });
  // Le lien d'invitation est écrit à partir de l'adresse de la page : le site local est servi sous https://chess-powers.com
  // (interception Playwright, rien ne part vers la production), pour que le lien filmé soit celui de la production.
  await servirSousDomaine(ctx, BASE, DOMAINE);
  try {
    await page.goto(`https://${DOMAINE}/jouer`);
    await pret(page, () => !!document.querySelector('.pl-door') && !!document.querySelector('.pl-cta'), 'page Jouer');
    await pas(page, 20);
    const r = new Rush(page, OUT, 'C7_defi_ami', vue(V, 'Page Jouer : porte « Défier un ami », défilement jusqu’au formulaire, « Créer le lien », écran « Invitez votre adversaire » avec le lien.'));
    await r.duree(1.0);
    await r.toucherElement(page.locator('.pl-door', { hasText: 'Défier un ami' }), 'Défier un ami');
    r.mark('porte Défier un ami');
    await r.duree(0.7);
    const dy = await page.evaluate(() => Math.round(document.querySelector('.pl-cta').getBoundingClientRect().bottom - innerHeight + 40));
    await r.glisser(null, dy, 1.1);
    await r.duree(0.6);
    await r.toucherElement('.pl-cta', 'Créer le lien');
    r.mark('Créer le lien');
    await r.jusqua(() => !!document.querySelector('.gp-waiting'), 'lien créé', 8);
    r.mark('lien créé');
    await r.duree(3);
    const lien = await page.evaluate(() => document.querySelector('.gp-link input')?.value);
    await controleEcran(page, 'C7');
    garder(await r.fermer({ lien }));
  } finally {
    await ctx.close();
  }
  // C7b : la même chose à partir du formulaire (/jouer?mode=invite, page défilée jusqu'à lui) : la liste des portes, et
  // avec elle « Partie amicale » (partie contre un humain au hasard), n'apparaît pas
  const b = await nouvelleVue(nav, V, { graine: 72, stockage: { 'sm:guestName': 'Lucie' } });
  await servirSousDomaine(b.ctx, BASE, DOMAINE);
  try {
    const page = b.page;
    await page.goto(`https://${DOMAINE}/jouer?mode=invite`);
    await pret(page, () => !!document.querySelector('.pl-panel') && !!document.querySelector('.pl-cta'), 'formulaire Défier un ami');
    await page.evaluate(() => {
      const entete = document.querySelector('header')?.getBoundingClientRect().height ?? 64;
      window.scrollTo(0, document.querySelector('.pl-panel').getBoundingClientRect().top + scrollY - entete - 8);
    });
    await pas(page, 20);
    const r = new Rush(page, OUT, 'C7b_defi_ami_formulaire', vue(V, 'Formulaire « Défier un ami » (sans la liste des portes de /jouer) : défilement, « Créer le lien », écran « Invitez votre adversaire » avec le lien.'));
    await r.duree(1.2);
    const dy = await page.evaluate(() => Math.round(document.querySelector('.pl-cta').getBoundingClientRect().bottom - innerHeight + 40));
    if (dy > 20) await r.glisser(null, dy, 1.0);
    await r.duree(0.6);
    await r.toucherElement('.pl-cta', 'Créer le lien');
    r.mark('Créer le lien');
    await r.jusqua(() => !!document.querySelector('.gp-waiting'), 'lien créé', 8);
    r.mark('lien créé');
    await r.duree(3);
    const lien = await page.evaluate(() => document.querySelector('.gp-link input')?.value);
    garder(await r.fermer({ lien }));
  } finally {
    await b.ctx.close();
  }
}

// =====================================================================================================================
// Lancement
// =====================================================================================================================
const GROUPES = [
  [['A1', 'D2'], groupeA1],
  [['A2', 'A3', 'D3'], () => partieDeflagration('normal')],
  [['A3G'], () => partieDeflagration('grosPlan')],
  [['A4'], groupeA4],
  [['B1'], async () => {
    await groupeB1(VUES.telephone, 'B1_position', 0);
    await groupeB1(VUES.haut, 'B1_position_412x915', 120);
  }],
  [['B2'], async () => {
    await refusTxa7(VUES.telephone, 'B2_refus_txa7', 175);
    await refusTxa7(VUES.haut, 'B2_refus_txa7_412x915', 120);
  }],
  [['B3'], groupeB3],
  [['C1', 'C2', 'D3'], () => accueil('normal')],
  [['C2G'], () => accueil('grosPlan')],
  [['C3', 'C4', 'C5', 'D3'], groupeC345],
  [['C6'], groupeC6],
  [['C7'], groupeC7],
  [['D1'], async () => (await import('./cartes.mjs')).capturerCartes(nav, BASE, OUT)],
  [['E'], async () => (await import('./sons.mjs')).rendreSons(nav, RACINE, OUT)],
];

const echecs = [];
try {
  for (const [noms, fn] of GROUPES) {
    if (!voulu(...noms)) continue;
    console.log(`— ${noms.join(', ')}`);
    const t0 = Date.now();
    try {
      await fn();
    } catch (e) {
      echecs.push(`${noms.join(',')} : ${e.message}`);
      console.error(`  ÉCHEC ${noms.join(',')} : ${e.stack}`);
      await Rush.abandonner();
    }
    console.log(`  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
} finally {
  await nav.close();
  await serveur?.arreter();
}
writeFileSync(path.join(OUT, `bilan-${Date.now()}.json`), JSON.stringify({ bilan, echecs }, null, 2) + '\n');
// INDEX.md : réécrit à partir de tous les <rush>.json du dossier (rushes de cette passe et des précédentes)
ecrireIndex(OUT, { graineAccueil: GRAINE_ACCUEIL });
if (echecs.length) console.error('Échecs :\n' + echecs.join('\n'));
// Sortie explicite : une socket ou un processus fils oublié par un groupe en échec ne doit pas faire attendre
process.exit(echecs.length ? 1 : 0);
