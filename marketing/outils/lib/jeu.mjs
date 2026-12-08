// Aides de jeu des rushes : navigateur et vues de téléphone, cases de l'échiquier, coups au doigt, adversaire piloté
// par un client socket.io brut (test/lib/client.mjs), notation française, site local servi sous le domaine public.
import { createRequire } from 'node:module';
import { Client, sq } from '../../../test/lib/client.mjs';
import { horlogeRush } from './horloge.mjs';
import { PAS } from './rush.mjs';

export { sq };
const require = createRequire(import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Playwright : node_modules du dépôt, sinon /opt/node-tools (machines des agents). */
export function chargerPlaywright() {
  for (const p of [process.env.PLAYWRIGHT_PATH, 'playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) {
    try {
      return require(p);
    } catch {
      // essai suivant
    }
  }
  throw new Error('Playwright introuvable (PLAYWRIGHT_PATH, node_modules ou /opt/node-tools).');
}

/** Chromium en rendu logiciel (WebGL par SwiftShader) ; le compositeur finit chaque image avant une capture. */
export async function lancerNavigateur() {
  const { chromium } = chargerPlaywright();
  return chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--run-all-compositor-stages-before-draw', '--autoplay-policy=no-user-gesture-required'],
  });
}

/** Vues : téléphone 9:16 (1080 × 1920), gros plan (1728 × 3072), téléphone haut (412 × 915). */
export const VUES = {
  telephone: { largeur: 432, hauteur: 768, dpr: 2.5 },
  grosPlan: { largeur: 432, hauteur: 768, dpr: 4 },
  haut: { largeur: 412, hauteur: 915, dpr: 2.625 },
};

/** Hasard du Worker de l'IA (bot.worker-*.js) : le même générateur que horlogeRush, préfixé au module du Worker. */
const semeWorker = graine => `{let a=${graine >>> 0};Math.random=()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}\n`;

/**
 * Contexte et page de téléphone pilotés : horlogeRush (graine), français, fuseau de Paris, toucher. Le Worker de l'IA
 * reçoit lui aussi un hasard semé (graine + 1) : réponses de l'Oracle reproductibles. `stockage` : entrées de
 * localStorage posées avant le site (pseudo d'invité déjà retenu…).
 */
export async function nouvelleVue(navigateur, vue, { graine = 1, stockage = null } = {}) {
  const ctx = await navigateur.newContext({
    viewport: { width: vue.largeur, height: vue.hauteur },
    deviceScaleFactor: vue.dpr,
    isMobile: true,
    hasTouch: true,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
  });
  await ctx.route(/\/assets\/bot\.worker-[^/]+\.js(\?.*)?$/, async route => {
    const r = await route.fetch();
    const corps = semeWorker(graine + 1) + (await r.text());
    await route.fulfill({ status: r.status(), headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' }, body: corps });
  });
  const page = await ctx.newPage();
  page.__erreurs = [];
  page.on('pageerror', e => page.__erreurs.push(e.message));
  page.on('console', m => m.type() === 'error' && page.__erreurs.push(m.text()));
  await page.addInitScript(horlogeRush, { graine, t0: null });
  if (stockage) {
    await page.addInitScript(entrees => {
      for (const [k, v] of Object.entries(entrees)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    }, stockage);
  }
  return { ctx, page };
}

/**
 * Sert le site local sous l'adresse publique du jeu (https://<domaine>), pour que les liens que le client écrit à partir
 * de window.location (lien d'invitation) soient ceux de la production. Rien ne part vers le vrai domaine : chaque
 * requête HTTP vers lui est interceptée par Playwright et servie par le site local (`base`), chaque WebSocket est
 * relayée vers le serveur local (cookies du contexte compris), et toute autre requête sortante est refusée.
 */
export async function servirSousDomaine(ctx, base, domaine) {
  const WS = require('ws');
  const ici = new URL(base);
  const public_ = `https://${domaine}`;
  // Route générale d'abord (Playwright essaie les routes de la dernière à la première) : tout le reste est refusé
  await ctx.route(/.*/, route => {
    const u = new URL(route.request().url());
    if (u.hostname === ici.hostname || u.protocol === 'data:' || u.protocol === 'blob:') return route.fallback();
    return route.abort('blockedbyclient');
  });
  await ctx.route(new RegExp(`^https?://${domaine.replace(/\./g, '\\.')}/`), async route => {
    const local = u => u.replace(/^https?:\/\/[^/]+/, base);
    const req = route.request();
    // Origine et référent récrits vers le site local : le serveur n'accepte une écriture (POST) que de sa propre
    // origine, comme en production où la page et l'API sont sur le même domaine
    const headers = { ...(await req.allHeaders()) };
    for (const h of ['origin', 'referer']) if (headers[h]) headers[h] = local(headers[h]);
    delete headers.host;
    const r = await route.fetch({ url: local(req.url()), headers, maxRedirects: 0 });
    await route.fulfill({ response: r });
  });
  await ctx.routeWebSocket(/.*/, async ws => {
    const u = new URL(ws.url());
    if (u.hostname !== domaine) return ws.close({ code: 1008, reason: 'hors du site' });
    const cookies = (await ctx.cookies(public_)).map(c => `${c.name}=${c.value}`).join('; ');
    const cible = `${ici.protocol === 'https:' ? 'wss' : 'ws'}://${ici.host}${u.pathname}${u.search}`;
    const local = new WS(cible, { headers: { cookie: cookies, origin: base } });
    const enAttente = [];
    local.on('open', () => enAttente.splice(0).forEach(m => local.send(m)));
    local.on('message', (m, binaire) => ws.send(binaire ? m : m.toString()));
    local.on('close', (code, raison) => ws.close({ code: code === 1005 ? 1000 : code, reason: raison.toString() }));
    local.on('error', () => ws.close({ code: 1011, reason: 'serveur local injoignable' }));
    ws.onMessage(m => (local.readyState === 1 ? local.send(m) : enAttente.push(m)));
    ws.onClose(() => local.close());
  });
}

/** Avance l'horloge de la page (sans image) jusqu'à ce que `fn` soit vraie, puis attend les polices. */
export async function pret(page, fn, label, max = 600, arg = undefined) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(fn, arg)) {
      await page.evaluate(() => document.fonts.ready.then(() => true));
      return;
    }
    await page.evaluate(ms => window.__step(ms), PAS);
    await sleep(10);
  }
  throw new Error(`${label} : page pas prête`);
}

/** `n` pas d'horloge sans image. */
export async function pas(page, n = 1) {
  for (let i = 0; i < n; i++) await page.evaluate(ms => window.__step(ms), PAS);
}

/** Centre (pixels CSS de la vue) de la case `s` (« e4 ») de l'échiquier visible le plus grand. */
export async function centreCase(page, s) {
  const c = await page.evaluate(i => {
    const els = [...document.querySelectorAll(`.sq[data-sq="${i}"]`)]
      .map(e => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.bottom > 0 && r.top < innerHeight)
      .sort((a, b) => b.r.width - a.r.width);
    if (!els.length) return null;
    const { r } = els[0];
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, sq(s));
  if (!c) throw new Error(`case ${s} introuvable à l'écran`);
  return c;
}

export async function toucherCase(rush, s) {
  const c = await centreCase(rush.page, s);
  await rush.toucher(c.x, c.y, s);
}

/** Coup au doigt : toucher la pièce, un temps, toucher la case d'arrivée ; relevé `move` (notation française). */
export async function jouerAuDoigt(rush, from, to, san, { avant = 0.35, entre = 0.45 } = {}) {
  await rush.duree(avant);
  await toucherCase(rush, from);
  await rush.duree(entre);
  await toucherCase(rush, to);
  rush.move(san);
}

/** Notation du serveur (anglaise) en notation française : R, D, T, F, C. */
export function sanFr(san) {
  const L = { K: 'R', Q: 'D', R: 'T', B: 'F', N: 'C' };
  return san.replace(/^[KQRBN]/, m => L[m]).replace(/=([QRBN])/, (_, m) => `=${L[m]}`);
}

/** Pièces visibles de l'échiquier le plus grand : case → « wp », « bk »… (d'après data-at et l'image de la pièce). */
export async function lirePosition(page) {
  return page.evaluate(() => {
    const boards = [...document.querySelectorAll('.board-wrap, .board')].filter(b => b.getBoundingClientRect().width > 0);
    boards.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
    const b = boards[0];
    if (!b) return {};
    const out = {};
    for (const p of b.querySelectorAll('.piece[data-at]:not(.vanish):not(.ghost)')) out[p.dataset.at] = p.dataset.piece;
    return out;
  });
}

/**
 * Adversaire piloté hors du navigateur : un invité (client socket.io brut) qui rejoint par le lien, choisit ses cartes,
 * joue ses coups. Ses coups arrivent dans la page comme ceux d'un vrai joueur (game:update).
 */
export class Adversaire {
  constructor(base, nom) {
    this.client = new Client(base);
    this.nom = nom;
  }
  async rejoindre(id) {
    this.id = id;
    await this.client.api('/me');
    await this.client.connect();
    const j = await this.client.emit('game:join', { id, name: this.nom });
    if (!j.ok) throw new Error(`l'adversaire ne peut pas rejoindre : ${JSON.stringify(j)}`);
    return j;
  }
  async choisir(cartes) {
    const a = await this.client.emit('game:draft', { id: this.id, cards: cartes });
    if (!a.ok) throw new Error(`choix refusé : ${JSON.stringify(a)}`);
  }
  async jouer(from, to) {
    const a = await this.client.emit('game:move', { id: this.id, from: sq(from), to: sq(to) });
    if (!a.ok) throw new Error(`coup ${from}${to} refusé : ${JSON.stringify(a)}`);
  }
  /** Dernière vue reçue par l'adversaire (état de la partie au serveur). */
  vue() {
    return this.client.lastView();
  }
  /** Dernier coup du journal de la partie, en notation française. */
  dernierCoup() {
    const log = this.vue()?.state?.log ?? [];
    const m = [...log].reverse().find(e => e.k === 'move');
    return m ? sanFr(m.san) : null;
  }
  async abandonner() {
    await this.client.emit('game:resign', { id: this.id }).catch(() => {});
  }
  fermer() {
    this.client.close();
  }
}

/** Nombre de mises à jour de partie reçues par la page. */
export const majRecues = page => page.evaluate(() => window.__wsMaj);

/** L'adversaire joue ; la page attend (temps réel, horloge arrêtée) la mise à jour, puis la vidéo reprend. */
export async function coupAdverse(rush, adv, from, to) {
  const n0 = await majRecues(rush.page);
  await adv.jouer(from, to);
  await rush.attendre(n => window.__wsMaj > n, `coup adverse ${from}${to}`, { arg: n0 });
  const san = await attendreCoupJournal(adv, from, to);
  rush.move(san);
  return san;
}

/** Attend que le journal vu par l'adversaire contienne le coup from→to, et rend sa notation française. */
async function attendreCoupJournal(adv, from, to) {
  for (let i = 0; i < 100; i++) {
    const log = adv.vue()?.state?.log ?? [];
    const m = [...log].reverse().find(e => e.k === 'move');
    if (m && m.from === sq(from) && m.to === sq(to)) return sanFr(m.san);
    await sleep(30);
  }
  return `${from}-${to}`;
}

/** Notation française du dernier coup joué par le joueur de la page (vu par l'adversaire), une fois arrivé au serveur. */
export async function sanDuCoup(adv, from, to) {
  return attendreCoupJournal(adv, from, to);
}

/** Partie d'invitation créée depuis la page (comme le formulaire « Défier un ami »), puis ouverte. */
export async function creerInvitation(page, base, { tc = 'none', couleur = 'w', nom = 'Lucie' } = {}) {
  await page.goto(base + '/');
  await pret(page, () => document.readyState === 'complete', 'accueil');
  const id = await page.evaluate(
    async ([tc, color, name]) => {
      const r = await fetch('/api/games', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'invite', tc, color, catalog: 'climats', name }) });
      return (await r.json()).id;
    },
    [tc, couleur, nom],
  );
  if (!id) throw new Error('invitation non créée');
  await page.evaluate(n => localStorage.setItem('sm:guestName', n), nom);
  await page.goto(`${base}/partie/${id}`);
  await pret(page, () => !!document.querySelector('.gs'), 'page de partie');
  return id;
}

/** Choix des cartes par l'interface, sans image (partie préparée hors champ), puis mains révélées et « Jouer ». */
export async function choisirSansFilmer(page, cartes) {
  await pret(page, () => !!document.querySelector('.cd-tile'), 'choix des cartes');
  for (const nom of cartes) {
    const loc = page.locator('.cd-tile', { hasText: nom }).first();
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + Math.min(b.height / 2, 40));
    await pas(page, 6);
  }
  const v = page.locator('.cd-validate');
  const b = await v.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await pret(page, () => !!document.querySelector('.cd-reveal .btn-gold'), 'mains révélées');
  await pas(page, 20);
  const j = await page.locator('.cd-reveal .btn-gold').boundingBox();
  await page.touchscreen.tap(j.x + j.width / 2, j.y + j.height / 2);
  await pret(page, () => !document.querySelector('.cd-reveal'), 'fin de la révélation');
}
