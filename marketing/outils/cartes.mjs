// Cartes de pouvoir pour l'infographie : images PNG en haute définition, fond transparent, et textes exacts.
//   (par capture-rushes.mjs --only=D1)
//
// Source : la page publique /cartes (« Règles et cartes ») du site construit, qui présente les 8 Pouvoirs de la formule
// actuelle (catalogue « climats » ; le Duel, ancien catalogue, n'y est pas). Pour chaque fiche (.rg-power) :
//   - D1/<id>_carte.png : la carte telle que la page la dessine (SpellCard, taille « main », 128 px CSS de large),
//     rendue à densité 8 (≈ 1 000 px de large) ; tout le reste de la page est masqué (visibility: hidden) et le fond
//     est transparent : seule la carte (et son ombre, marge de 18 px CSS) reste ;
//   - D1/<id>_embleme.png : l'emblème seul (SVG du jeu, blanc, avec la lueur de la carte), même procédé ;
//   - D1/<id>_embleme.svg : le même emblème en vectoriel (le SVG du jeu, couleur blanche figée, sans la lueur, qui est
//     un filtre CSS : sa couleur est donnée dans D_cartes.json) ;
//   - D_cartes.json : textes relevés dans la page (nom, accroche, règle, légendes de la scène, arrivée, coup, durée,
//     rareté, restriction, famille) et ceux de la carte elle-même (étiquettes « Au prochain tour », « En plus du coup »).
// Les images sont prises sur l'horloge pilotée (animations figées au même instant d'une fois sur l'autre).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { nouvelleVue, pas, pret } from './lib/jeu.mjs';

const DENSITE = 8;
const MARGE_CARTE = 18;
const MARGE_EMBLEME = 16;

/**
 * @param {import('playwright').Browser} nav
 * @param {string} base adresse du site construit
 * @param {string} out dossier des rushes (sorties dans <out>/D1 et <out>/D_cartes.json)
 */
export async function capturerCartes(nav, base, out) {
  const dossier = path.join(out, 'D1');
  mkdirSync(dossier, { recursive: true });
  const { ctx, page } = await nouvelleVue(nav, { largeur: 432, hauteur: 768, dpr: DENSITE }, { graine: 81 });
  try {
    await page.goto(`${base}/cartes`);
    await pret(page, () => document.querySelectorAll('.rg-power .spell-card').length >= 8, 'page des cartes');
    await pas(page, 90);
    const fiches = await page.evaluate(() => {
      const txt = e => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
      return [...document.querySelectorAll('.rg-power')].map(a => {
        const id = a.querySelector('.rg-pname').id.replace(/^rg-/, '');
        const regle = [...a.querySelector('.rg-prule').childNodes]
          .filter(n => !(n.nodeType === 1 && n.classList.contains('rg-pscene')))
          .map(n => n.textContent)
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        const scene = [...a.querySelectorAll('.rg-pscene .csn-cap, .rg-pscene .csn-tag')].map(txt).filter(Boolean);
        const meta = Object.fromEntries([...a.querySelectorAll('.rg-pmeta > div')].map(d => [txt(d.querySelector('dt')), txt(d.querySelector('dd'))]));
        const fam = a.closest('.rg-fam');
        const carte = a.querySelector('.spell-card');
        const em = carte.querySelector('.sc-emblem');
        const cs = getComputedStyle(carte);
        return {
          id,
          nom: txt(a.querySelector('.rg-pname')),
          accroche: txt(a.querySelector('.rg-ptag')),
          regle,
          legendesScene: [...new Set(scene)],
          arrivee: meta['Arrivée'] ?? null,
          votreCoup: meta['Votre coup'] ?? null,
          duree: meta['Durée'] ?? null,
          rarete: meta['Rareté'] ?? null,
          restriction: txt(a.querySelector('.rg-pnote')),
          famille: fam ? { nom: txt(fam.querySelector('.rg-fname')), quand: txt(fam.querySelector('.rg-fwhen')), texte: txt(fam.querySelector('.rg-fhead p')) } : null,
          carte: {
            nom: txt(carte.querySelector('.sc-name')),
            etiquetteHaut: txt(carte.querySelector('.sc-when')),
            etiquetteBas: txt(carte.querySelector('.sc-turn')),
            descriptionAccessible: carte.getAttribute('aria-label'),
            teinte: cs.getPropertyValue('--h').trim(),
            couleurLueur: `hsl(${cs.getPropertyValue('--h').trim()} 100% 60%)`,
            couleurEmbleme: getComputedStyle(em).color,
          },
        };
      });
    });
    if (fiches.length !== 8) console.warn(`  ⚠ ${fiches.length} fiches de pouvoir sur /cartes (8 attendues)`);
    const ids = fiches.map(f => f.id);
    if (ids.some(id => /time_warp|gravity|freeze|shield|swap|rewind|revive|knight_leap|lightning|phase/.test(id))) throw new Error(`carte du Duel sur /cartes : ${ids.join(', ')}`);

    // Fond transparent et tout masqué sauf la cible
    await page.addStyleTag({
      content: `html, body { background: transparent !important; }
html::before, html::after, body::before, body::after { display: none !important; }
html.__isoler body * { visibility: hidden !important; }
html.__isoler .__cible, html.__isoler .__cible * { visibility: visible !important; }`,
    });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    const capturer = async (sel, marge, fichier) => {
      const r = await page.evaluate(
        ([sel, marge]) => {
          document.querySelectorAll('.__cible').forEach(e => e.classList.remove('__cible'));
          const e = document.querySelector(sel);
          e.scrollIntoView({ block: 'center' });
          e.classList.add('__cible');
          document.documentElement.classList.add('__isoler');
          const b = e.getBoundingClientRect();
          return { x: b.left + scrollX - marge, y: b.top + scrollY - marge, w: b.width + 2 * marge, h: b.height + 2 * marge };
        },
        [sel, marge],
      );
      await pas(page, 3);
      const img = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: DENSITE }, captureBeyondViewport: true });
      writeFileSync(fichier, Buffer.from(img.data, 'base64'));
      return { largeur: Math.round(r.w * DENSITE), hauteur: Math.round(r.h * DENSITE) };
    };
    for (const f of fiches) {
      const carteSel = `.rg-power:has(#rg-${f.id}) .rg-pcard .spell-card`;
      f.images = {
        carte: { fichier: `D1/${f.id}_carte.png`, ...(await capturer(carteSel, MARGE_CARTE, path.join(dossier, `${f.id}_carte.png`))) },
        embleme: { fichier: `D1/${f.id}_embleme.png`, ...(await capturer(`${carteSel} .sc-emblem`, MARGE_EMBLEME, path.join(dossier, `${f.id}_embleme.png`))) },
        emblemeSvg: `D1/${f.id}_embleme.svg`,
      };
      const svg = await page.evaluate(sel => {
        const s = document.querySelector(sel).cloneNode(true);
        s.removeAttribute('class');
        s.removeAttribute('aria-hidden');
        s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        s.setAttribute('width', '1000');
        s.setAttribute('height', '1000');
        s.setAttribute('style', 'color:#ffffff');
        return s.outerHTML;
      }, `${carteSel} .sc-emblem`);
      writeFileSync(path.join(dossier, `${f.id}_embleme.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`);
      console.log(`  ${f.nom} : carte ${f.images.carte.largeur}×${f.images.carte.hauteur}, emblème ${f.images.embleme.largeur}×${f.images.embleme.hauteur}`);
    }
    await cdp.detach();
    const doc = {
      source: `${base}/cartes (page « Règles et cartes » du site construit), textes relevés dans la page`,
      densite: DENSITE,
      note: 'Cartes et emblèmes isolés du reste de la page (tout le reste masqué, fond transparent). Emblème SVG : blanc, sans la lueur (filtre CSS drop-shadow de couleur couleurLueur dans le jeu).',
      cartes: fiches,
    };
    writeFileSync(path.join(out, 'D_cartes.json'), JSON.stringify(doc, null, 2) + '\n');
    return doc;
  } finally {
    await ctx.close();
  }
}
