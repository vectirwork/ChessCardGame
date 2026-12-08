// Calque graphique du montage : cartons de texte, ronds de toucher, compte à rebours, pictogramme de rembobinage et
// carton final. Tout est composé en HTML (ffmpeg n'a pas drawtext), rendu par Chromium en PNG transparents, un par
// état distinct du calque, puis superposé à la vidéo par ffmpeg. Les animations sont calculées ici, image par image,
// en fonction du temps : le rendu est identique d'une fois sur l'autre.
import { existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { versSortie } from './montage.mjs';
import { DEPOT, HAUTEUR, IPS, LARGEUR, ZONE_SURE, arrondi, chargerPlaywright, empreinte, exiger } from './outils.mjs';

const VERSION = 5;
const POLICES = {
  inter: path.join(DEPOT, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),
  interExt: path.join(DEPOT, 'node_modules/@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2'),
  cinzel700: path.join(DEPOT, 'node_modules/@fontsource/cinzel/files/cinzel-latin-700-normal.woff2'),
  cinzel900: path.join(DEPOT, 'node_modules/@fontsource/cinzel/files/cinzel-latin-900-normal.woff2'),
};

/** Couleurs du style Spellmate (reprises de l'interface du jeu : nuit violette, or des boutons). */
export const COULEURS = { or: '#ffd257', orFonce: '#e0a93a', nuit: '#0b0820', blanc: '#ffffff' };

/** Styles de carton : police, graisse, corps (px sur 1080 × 1920). Voir README.md. */
export const STYLES = {
  accroche: { classe: 'accroche', taille: 96 },
  carton: { classe: 'carton', taille: 72 },
  petit: { classe: 'petit', taille: 54 },
  bandeau: { classe: 'bandeau', taille: 60 },
  titre: { classe: 'titre', taille: 84 },
};

const DUREE_ROND = 0.5;

function echapper(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Texte d'un carton → HTML : *mot* en or, saut de ligne forcé avec \n. */
function htmlTexte(texte) {
  return echapper(texte).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
}

function cssPolices() {
  for (const f of Object.values(POLICES)) exiger(existsSync(f), `Police absente : ${f} (npm install).`);
  const u = (f) => pathToFileURL(f).href;
  return `
@font-face { font-family: 'Inter'; src: url('${u(POLICES.inter)}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Inter Ext'; src: url('${u(POLICES.interExt)}') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Cinzel'; src: url('${u(POLICES.cinzel700)}') format('woff2'); font-weight: 700; }
@font-face { font-family: 'Cinzel'; src: url('${u(POLICES.cinzel900)}') format('woff2'); font-weight: 900; }`;
}

function styleCarton(c) {
  const st = STYLES[c.style];
  exiger(st, `Style de carton inconnu : « ${c.style} » (${Object.keys(STYLES).join(', ')}).`);
  const largeur = Math.min(c.largeur ?? 820, 820);
  const pos = typeof c.position === 'string' ? { haut: { y: ZONE_SURE.y1 + 8, ancre: 'haut' }, centre: { y: 750, ancre: 'centre' }, bas: { y: ZONE_SURE.y2 - 8, ancre: 'bas' } }[c.position] : c.position;
  exiger(pos && typeof pos.y === 'number', `Carton « ${c.texte} » : position invalide (haut, centre, bas ou { "y": …, "ancre": … }).`);
  const x = (pos.x ?? LARGEUR / 2) - largeur / 2;
  const ancre = pos.ancre ?? 'haut';
  const decalage = { haut: '0%', centre: '-50%', bas: '-100%' }[ancre];
  exiger(decalage, `Carton « ${c.texte} » : ancre invalide (haut, centre, bas).`);
  return { classe: st.classe, css: `left:${x}px;width:${largeur}px;top:${pos.y}px;font-size:${c.taille ?? st.taille}px;`, decalage };
}

/** Page HTML du calque : tous les éléments y sont, invisibles ; `dessiner(etat)` montre ceux d'une image. */
function pageHTML({ cartons, final, marque }) {
  const blocs = cartons.map((c) => {
    const s = styleCarton(c);
    return `<div class="bloc ${s.classe}" id="${c.id}" data-decalage="${s.decalage}" style="${s.css}"><span class="encre">${htmlTexte(c.texte)}</span></div>`;
  });
  const blocFinal = final
    ? `<div id="voile"></div>
<div class="bloc final-marque" id="f-marque" data-decalage="-50%" style="top:560px">${echapper(final.marque)}</div>
<div class="bloc final-filet" id="f-filet" data-decalage="-50%" style="top:648px"></div>
<div class="bloc final-signature" id="f-signature" data-decalage="-50%" style="top:${final.signaturePosition === 'dessous' ? 1010 : 770}px;${final.tailleSignature ? `font-size:${final.tailleSignature}px;` : ''}"><span class="encre">${htmlTexte(final.signature)}</span></div>
<div class="bloc final-url" id="f-url" data-decalage="-50%" style="top:${final.signaturePosition === 'dessous' ? 820 : 1010}px"><span id="f-url-texte">${echapper(final.url)}</span></div>`
    : '';
  const blocMarque = marque ? `<div class="bloc couverture-marque" id="marque" data-decalage="-100%" style="top:${ZONE_SURE.y2}px">${echapper(marque)}</div>` : '';
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${cssPolices()}
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: ${LARGEUR}px; height: ${HAUTEUR}px; background: transparent; overflow: hidden; }
body { font-family: 'Inter', 'Inter Ext', sans-serif; -webkit-font-smoothing: antialiased; font-synthesis: none; }
.bloc { position: absolute; display: none; text-align: center; will-change: transform, opacity; }
.accroche, .carton, .petit { color: ${COULEURS.blanc}; line-height: 1.07; letter-spacing: -0.015em; text-wrap: balance;
  -webkit-text-stroke: 18px ${COULEURS.nuit}; paint-order: stroke fill;
  filter: drop-shadow(0 7px 0 rgba(4, 2, 16, 0.7)) drop-shadow(0 0 22px rgba(4, 2, 16, 0.75)); }
.accroche { font-weight: 900; }
.carton { font-weight: 850; -webkit-text-stroke-width: 15px; }
.petit { font-weight: 800; -webkit-text-stroke-width: 12px; }
.accroche em, .carton em, .petit em, .bandeau em { font-style: normal; color: ${COULEURS.or}; }
.bandeau { font-weight: 850; color: ${COULEURS.blanc}; line-height: 1.1; letter-spacing: -0.01em; text-wrap: balance; }
.bandeau .encre { display: inline-block; padding: 22px 38px 26px; border-radius: 30px; background: ${COULEURS.nuit};
  border: 3px solid rgba(255, 210, 87, 0.75); box-shadow: 0 10px 34px rgba(0, 0, 0, 0.6); }
.titre, .final-marque, .couverture-marque { font-family: 'Cinzel', serif; font-weight: 700; color: ${COULEURS.or};
  letter-spacing: 0.06em; -webkit-text-stroke: 10px ${COULEURS.nuit}; paint-order: stroke fill;
  filter: drop-shadow(0 6px 0 rgba(4, 2, 16, 0.7)) drop-shadow(0 0 20px rgba(4, 2, 16, 0.7)); }
#voile { position: absolute; inset: 0; display: none;
  background: radial-gradient(ellipse at 50% 42%, rgba(24, 14, 62, 0.5), rgba(6, 4, 20, 0.82)); }
.final-marque { left: 130px; width: 820px; font-size: 104px; }
.final-filet { left: 390px; width: 300px; height: 5px; border-radius: 3px; background: linear-gradient(90deg, transparent, ${COULEURS.or}, transparent); }
.final-signature { left: 130px; width: 820px; font-weight: 800; font-size: 58px; line-height: 1.18; color: ${COULEURS.blanc}; text-wrap: balance;
  filter: drop-shadow(0 4px 0 rgba(4, 2, 16, 0.6)); }
.final-url { left: 120px; width: 840px; height: 176px; border-radius: 44px; line-height: 170px; white-space: nowrap;
  font-weight: 900; letter-spacing: -0.02em; color: ${COULEURS.nuit}; font-size: 80px;
  background: linear-gradient(180deg, #ffe48a, ${COULEURS.or} 45%, ${COULEURS.orFonce}); border: 4px solid #fff3c4;
  box-shadow: 0 0 0 6px rgba(11, 8, 32, 0.9), 0 18px 50px rgba(0, 0, 0, 0.65), 0 0 70px rgba(255, 210, 87, 0.35); }
.couverture-marque { left: 130px; width: 820px; font-size: 84px; }
#ronds, #divers { position: absolute; inset: 0; }
.rond { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); }
.rond.point { background: radial-gradient(circle, rgba(255, 255, 255, 0.95) 0 38%, rgba(255, 210, 87, 0.85) 62%, rgba(255, 210, 87, 0.55)); box-shadow: 0 0 0 5px rgba(11, 8, 32, 0.75), 0 0 26px rgba(255, 210, 87, 0.8); }
.rond.onde { border: 8px solid ${COULEURS.blanc}; box-shadow: 0 0 0 4px rgba(11, 8, 32, 0.65), inset 0 0 0 4px rgba(11, 8, 32, 0.65); }
.compte { position: absolute; transform-origin: center; font-weight: 900; color: ${COULEURS.or}; line-height: 1;
  -webkit-text-stroke: 26px ${COULEURS.nuit}; paint-order: stroke fill; filter: drop-shadow(0 10px 0 rgba(4, 2, 16, 0.7)) drop-shadow(0 0 30px rgba(4, 2, 16, 0.8)); }
.rembobine { position: absolute; left: 540px; top: 1000px; width: 250px; height: 250px; margin: -125px; border-radius: 50%;
  background: rgba(11, 8, 32, 0.72); border: 6px solid rgba(255, 255, 255, 0.9); }
.rembobine svg { position: absolute; inset: 0; }
</style></head><body>
<div id="voile-place"></div>${blocFinal}
${blocs.join('\n')}
${blocMarque}
<div id="ronds"></div><div id="divers"></div>
<script>
const ronds = document.getElementById('ronds');
const divers = document.getElementById('divers');
function poser(id, e) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!e || e.o <= 0) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.opacity = e.o;
  el.style.transform = 'translateY(' + el.dataset.decalage + ') scale(' + (e.s ?? 1) + ')';
}
// L'adresse du carton final prend toute la largeur permise.
function ajusterURL() {
  const t = document.getElementById('f-url-texte');
  if (!t) return;
  const bloc = document.getElementById('f-url');
  bloc.style.display = 'block';
  let taille = 150;
  bloc.style.fontSize = taille + 'px';
  while (t.getBoundingClientRect().width > 768 && taille > 20) { taille -= 1; bloc.style.fontSize = taille + 'px'; }
  bloc.style.display = 'none';
}
function dessiner(etat) {
  for (const b of document.querySelectorAll('.bloc')) poser(b.id, (etat.blocs || {})[b.id]);
  const voile = document.getElementById('voile');
  if (voile) { voile.style.display = etat.voile > 0 ? 'block' : 'none'; voile.style.opacity = etat.voile || 0; }
  ronds.textContent = '';
  for (const r of etat.ronds || []) {
    for (const [classe, d, o] of [['onde', r.onde, r.oOnde], ['point', r.point, r.oPoint]]) {
      if (o <= 0) continue;
      const el = document.createElement('div');
      el.className = 'rond ' + classe;
      el.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + d + 'px;height:' + d + 'px;opacity:' + o;
      ronds.appendChild(el);
    }
  }
  divers.textContent = '';
  if (etat.compte) {
    const c = etat.compte;
    const el = document.createElement('div');
    el.className = 'compte';
    el.textContent = c.texte;
    el.style.cssText = 'left:' + c.x + 'px;top:' + c.y + 'px;font-size:' + c.taille + 'px;opacity:' + c.o + ';transform:translate(-50%,-50%) scale(' + c.s + ')';
    divers.appendChild(el);
  }
  if (etat.rembobine > 0) {
    const el = document.createElement('div');
    el.className = 'rembobine';
    el.style.opacity = etat.rembobine;
    el.innerHTML = '<svg viewBox="0 0 250 250"><path d="M122 70 L122 180 L42 125 Z M204 70 L204 180 L124 125 Z" fill="#fff"/></svg>';
    divers.appendChild(el);
  }
}
/** Boîte des pixels opaques d'une image PNG (data URL) : l'encre réellement rendue, en pixels de l'image. */
async function boiteOpaque(url, seuil) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const toile = document.createElement('canvas');
  toile.width = img.naturalWidth;
  toile.height = img.naturalHeight;
  const ctx = toile.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, toile.width, toile.height).data;
  let x1 = Infinity, y1 = Infinity, x2 = -1, y2 = -1;
  for (let y = 0; y < toile.height; y++) {
    for (let x = 0; x < toile.width; x++) {
      if (d[(y * toile.width + x) * 4 + 3] >= seuil) {
        if (x < x1) x1 = x;
        if (x > x2) x2 = x;
        if (y < y1) y1 = y;
        if (y > y2) y2 = y;
      }
    }
  }
  return x2 < 0 ? null : { x1, y1, x2: x2 + 1, y2: y2 + 1 };
}
</script></body></html>`;
}

// ───────────────────────────── États image par image ─────────────────────────────

const clip = (x) => Math.min(1, Math.max(0, x));
const retour = (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2; // dépassement léger puis retour (« pop »)

/** Apparition « pop » : opacité et échelle à dt secondes du début. */
function pop(dt, duree = 0.2) {
  if (dt < 0) return { o: 0, s: 1 };
  if (dt >= duree) return { o: 1, s: 1 };
  const p = dt / duree;
  return { o: arrondi(clip(p * 2.2), 3), s: arrondi(0.78 + 0.22 * retour(p), 3) };
}

/** État du calque à l'image i : ce que `dessiner` reçoit. Deux images au même état partagent un PNG. */
export function etatImage(montage, i) {
  const t = i / IPS;
  const eps = 1e-6;
  const { final } = montage;
  const etat = { blocs: {}, ronds: [] };
  // Raccord de boucle : dans les dernières images, le carton final s'efface et l'accroche d'ouverture revient.
  const debutRaccord = final ? final.fin - final.raccord : Infinity;
  const pRaccord = final && final.raccord > 0 ? clip((t - debutRaccord + 1 / IPS) / Math.max(1 / IPS, final.raccord - 1 / IPS)) : 0;

  for (const c of montage.cartons) {
    // Comparaison en numéros d'image : un carton qui finit sur une coupe ne déborde pas sur le plan suivant.
    if (i >= Math.round(c.debut * IPS) && i < Math.round(c.fin * IPS)) {
      const e = c.ouverture || c.entree === 'aucune' ? { o: 1, s: 1 } : c.entree === 'fondu' ? { o: arrondi(clip((t - c.debut) / 0.15), 3), s: 1 } : pop(t - c.debut);
      const reste = c.fin - t;
      if (reste < 0.1 && c.fin < montage.duree - eps) e.o = arrondi(e.o * clip(reste / 0.1 + 0.25), 3);
      etat.blocs[c.id] = e;
    } else if (c.ouverture && pRaccord > 0) etat.blocs[c.id] = { o: arrondi(pRaccord, 3), s: 1 };
  }

  for (const r of montage.touches) {
    const vie = DUREE_ROND + r.duree;
    if (t < r.t - eps || t >= r.t + vie) continue;
    let x = r.x;
    let y = r.y;
    const dt = t - r.t;
    if (r.duree > 0) {
      const p = clip(dt / r.duree);
      x += (r.x2 - r.x) * p;
      y += (r.y2 - r.y) * p;
    }
    let k = 1;
    if (r.plan) {
      const l = t - r.plan.debut;
      if (i >= r.plan.imageDebut + r.plan.images) continue; // le plan est fini : le rond ne déborde pas sur le plan suivant
      ({ x, y, k } = versSortie(r.plan, l, x, y));
    }
    const u = clip(Math.max(0, dt - r.duree) / DUREE_ROND);
    const g = Math.min(1.5, Math.max(0.8, k));
    const sortie = 1 - (1 - u) ** 3;
    etat.ronds.push({
      x: Math.round(x), y: Math.round(y),
      point: Math.round(g * (64 - 14 * u)), oPoint: arrondi(clip(1.25 - u * 1.25) * 0.95, 2),
      onde: Math.round(g * (70 + 110 * sortie)), oOnde: r.duree > 0 && dt < r.duree ? 0 : arrondi(clip(1 - u) ** 1.2, 2),
    });
  }

  for (const c of montage.comptes) {
    const ch = c.chiffres.find((d) => i >= Math.round(d.debut * IPS) && i < Math.round(d.fin * IPS));
    if (ch) {
      const e = pop(t - ch.debut, 0.18);
      const reste = ch.fin - t;
      etat.compte = { texte: ch.texte, x: c.x, y: c.y, taille: c.taille, o: arrondi(e.o * clip(reste / 0.12), 3), s: e.s };
    }
  }

  for (const p of montage.plans) {
    if (p.type === 'rush' && p.picto && i >= p.imageDebut && i < p.imageDebut + p.images) etat.rembobine = 0.92;
  }

  if (final && t >= final.debut - eps) {
    const tf = t - final.debut;
    const reste = 1 - pRaccord;
    const depart = final.urlDebut - final.debut - 0.2; // l'adresse finit d'apparaître à urlDebut
    etat.voile = arrondi(clip(tf / Math.max(0.1, final.transition.duree || 0.15)) * reste * 1, 3);
    const bloc = (dt) => {
      const e = pop(dt, 0.22);
      return { o: arrondi(e.o * reste, 3), s: e.s };
    };
    etat.blocs['f-marque'] = bloc(tf - Math.max(0, depart - 0.2));
    etat.blocs['f-filet'] = bloc(tf - Math.max(0, depart - 0.2));
    etat.blocs['f-signature'] = bloc(tf - Math.max(0, depart - 0.12));
    etat.blocs['f-url'] = bloc(tf - depart);
  }
  return etat;
}

// ───────────────────────────── Rendu ─────────────────────────────

async function ouvrirPage(html, dossier, echelle) {
  mkdirSync(dossier, { recursive: true });
  const fichier = path.join(dossier, 'calque.html');
  writeFileSync(fichier, html);
  const { chromium } = chargerPlaywright();
  const navigateur = await chromium.launch();
  const page = await navigateur.newPage({ viewport: { width: LARGEUR, height: HAUTEUR }, deviceScaleFactor: echelle });
  await page.goto(pathToFileURL(fichier).href);
  await page.evaluate(async () => {
    await Promise.all([...document.fonts].map((f) => f.load()));
    await document.fonts.ready;
    ajusterURL();
  });
  return { navigateur, page };
}

/**
 * Boîte de l'encre d'un bloc, en pixels de la sortie : le bloc est rendu seul et on mesure ses pixels opaques
 * (texte, contour, cartouche). Le halo et l'ombre, translucides, ne comptent pas. Une boîte calculée d'après la mise
 * en page manquerait ce qui dépasse de la ligne : l'accent d'une capitale et son contour.
 */
async function boiteEncre(page, id, echelle) {
  await page.evaluate((i) => dessiner({ blocs: { [i]: { o: 1, s: 1 } } }), id);
  const png = await page.screenshot({ omitBackground: true });
  const b = await page.evaluate(([url, seuil]) => boiteOpaque(url, seuil), [`data:image/png;base64,${png.toString('base64')}`, 245]);
  exiger(b, `Bloc « ${id} » : rien de rendu.`);
  return { x1: b.x1 / echelle, y1: b.y1 / echelle, x2: b.x2 / echelle, y2: b.y2 / echelle };
}

/** Contrôle de la zone sûre : chaque carton, affiché en entier, doit tenir dans la zone du brief (règle 4). */
async function controlerZones(page, montage, echelle = 1) {
  const erreurs = [];
  const zones = [];
  for (const c of montage.cartons) {
    const b = await boiteEncre(page, c.id, echelle);
    zones.push({ id: c.id, texte: c.texte, debut: c.debut, fin: c.fin, ...b });
    const dedans = b.x1 >= ZONE_SURE.x1 - 0.5 && b.x2 <= ZONE_SURE.x2 + 0.5 && b.y1 >= ZONE_SURE.y1 - 0.5 && b.y2 <= ZONE_SURE.y2 + 0.5;
    if (!dedans && !c.horsZone) {
      erreurs.push(`Carton « ${c.texte} » hors de la zone sûre : x ${Math.round(b.x1)} → ${Math.round(b.x2)}, y ${Math.round(b.y1)} → ${Math.round(b.y2)} (permis : x ${ZONE_SURE.x1} → ${ZONE_SURE.x2}, y ${ZONE_SURE.y1} → ${ZONE_SURE.y2}).`);
    }
  }
  if (montage.final) {
    for (const id of ['f-marque', 'f-signature', 'f-url']) {
      const b = await boiteEncre(page, id, echelle);
      zones.push({ id, ...b });
      if (b.x1 < ZONE_SURE.x1 - 12.5 || b.x2 > ZONE_SURE.x2 + 12.5 || b.y1 < ZONE_SURE.y1 || b.y2 > ZONE_SURE.y2Final) {
        erreurs.push(`Carton final (${id}) hors zone : x ${Math.round(b.x1)} → ${Math.round(b.x2)}, y ${Math.round(b.y1)} → ${Math.round(b.y2)}.`);
      }
    }
  }
  exiger(erreurs.length === 0, erreurs.join('\n'));
  return zones;
}

/**
 * Rend le calque de toute la vidéo : dossier d'images numérotées (liens vers un PNG par état distinct).
 * Retourne { motif, zones } ; `motif` est l'entrée ffmpeg (-framerate 30 -i motif).
 */
export async function rendreCalque(montage, { dossier, echelle = 1, journal }) {
  const html = pageHTML({ cartons: montage.cartons, final: montage.final });
  const etats = [];
  for (let i = 0; i < montage.images; i++) etats.push(JSON.stringify(etatImage(montage, i)));
  const cle = empreinte([VERSION, html, echelle]);
  const uniques = path.join(dossier, `etats_${cle}`);
  const suite = path.join(dossier, 'suite');
  mkdirSync(uniques, { recursive: true });
  rmSync(suite, { recursive: true, force: true });
  mkdirSync(suite, { recursive: true });
  for (const d of readdirSync(dossier)) if (d.startsWith('etats_') && d !== `etats_${cle}`) rmSync(path.join(dossier, d), { recursive: true, force: true });

  const { navigateur, page } = await ouvrirPage(html, dossier, echelle);
  try {
    const zones = await controlerZones(page, montage, echelle);
    const faits = new Map();
    let rendus = 0;
    for (let i = 0; i < etats.length; i++) {
      let png = faits.get(etats[i]);
      if (!png) {
        png = path.join(uniques, `${empreinte(etats[i])}.png`);
        if (!existsSync(png)) {
          await page.evaluate((e) => dessiner(JSON.parse(e)), etats[i]);
          await page.screenshot({ path: png, omitBackground: true });
          rendus++;
        }
        faits.set(etats[i], png);
      }
      symlinkSync(png, path.join(suite, `${String(i).padStart(5, '0')}.png`));
    }
    journal(`  calque : ${etats.length} images, ${faits.size} états distincts, ${rendus} rendus`);
    return { motif: path.join(suite, '%05d.png'), zones };
  } finally {
    await navigateur.close();
  }
}

/** Calque de la couverture : l'accroche (et la marque), sur fond transparent. */
export async function rendreCalqueCouverture(couverture, { dossier, sortie }) {
  const carton = { id: 'c0', texte: couverture.texte, style: couverture.style, position: couverture.position, taille: couverture.taille };
  const html = pageHTML({ cartons: [carton], final: null, marque: couverture.marque });
  const { navigateur, page } = await ouvrirPage(html, path.join(dossier, 'couverture'), 1);
  try {
    await controlerZones(page, { cartons: [{ ...carton, debut: 0, fin: 0 }], final: null });
    await page.evaluate(() => dessiner({ blocs: { c0: { o: 1, s: 1 }, marque: { o: 1, s: 1 } } }));
    await page.screenshot({ path: sortie, omitBackground: true });
  } finally {
    await navigateur.close();
  }
  return sortie;
}
