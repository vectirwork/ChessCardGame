// Construit l'infographie dans #scene à partir de window.DONNEES (voir rendre.mjs).
// Variantes : « fr » et « en » (1080 × 1350), « story » (1080 × 1920), « animee » (1080 × 1920, pilotée par regler(t)).
(() => {
  const D = window.DONNEES;
  const T = D.textes;
  const scene = document.getElementById('scene');
  const el = (balise, classe, html) => {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (html != null) e.innerHTML = html;
    return e;
  };

  // Pictogrammes stylisés (dessinés pour l'infographie : ce ne sont pas des éléments du jeu).
  const TRAIT = 'fill="none" stroke="#f3c969" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
  const PICTOS = [
    `<svg viewBox="0 0 64 64"><g ${TRAIT}><rect x="7" y="16" width="22" height="32" rx="4" transform="rotate(-14 18 32)"/><rect x="21" y="13" width="22" height="32" rx="4" fill="#0c0b2c"/><rect x="35" y="16" width="22" height="32" rx="4" transform="rotate(14 46 32)" fill="#0c0b2c"/></g></svg>`,
    `<svg viewBox="0 0 64 64"><g ${TRAIT}><path d="M5 32 C15 16 49 16 59 32 C49 48 15 48 5 32 Z"/><circle cx="32" cy="32" r="8" fill="#f3c969"/></g></svg>`,
    `<svg viewBox="0 0 64 64"><g ${TRAIT}><rect x="8" y="12" width="26" height="40" rx="5"/><path d="M21 23 l3 6 6 1 -5 4 2 7 -6 -4 -6 4 2 -7 -5 -4 6 -1 z" fill="#f3c969" stroke-width="1"/><path d="M42 32 h16 M51 24 l8 8 -8 8"/></g></svg>`,
  ];

  const etape = (i) => {
    const e = el('div', 'etape');
    // Repère : le numéro et le pictogramme (l'un sur l'autre dans les images fixes, côte à côte dans la version animée).
    const r = el('div', 'repere');
    r.append(el('div', 'num', String(i + 1)));
    r.insertAdjacentHTML('beforeend', PICTOS[i]);
    e.append(r, el('p', null, T.etapes[i]));
    return e;
  };

  const carte = (c) => {
    const d = el('div', 'carte');
    const img = el('img');
    img.src = `../../rushes/D1/${c.id}_carte.png`;
    img.alt = '';
    d.append(img);
    return d;
  };
  const lignes = (c) => {
    const f = el('div', 'fiche');
    f.append(el('div', 'regle', c.regle));
    if (c.mention) f.append(el('div', 'mention', c.mention));
    if (c.mentionAnimee && D.variante === 'animee') f.append(el('div', 'mention', c.mentionAnimee));
    f.append(el('div', 'duree', c.apresDuree ? `${c.duree} · ${c.apresDuree}` : c.duree));
    return f;
  };
  const famille = (c) => el('span', `famille ${c.famille.cle}`, c.famille.nom);

  // Légende des familles : la pastille, puis ce que la famille change (texte des étiquettes des cartes).
  const legende = (familles) => {
    const l = el('div', 'legende');
    for (const f of familles) {
      const item = el('span', 'item');
      item.append(el('span', `famille ${f.cle}`, f.nom), el('span', 'quand', f.quand));
      l.append(item);
    }
    return l;
  };

  // Case « côte à côte » des images fixes : carte à gauche, textes à droite.
  const pouvoirLarge = (c) => {
    const p = el('div', 'pouvoir');
    p.style.setProperty('--teinte', c.teinte);
    const f = lignes(c);
    const tete = el('div', 'entete');
    tete.append(el('span', 'nom', c.nom), famille(c));
    f.prepend(tete);
    p.append(carte(c), f);
    return p;
  };
  // Case « empilée » de la version animée : carte, nom et famille en tête, textes dessous.
  const pouvoirEtroit = (c) => {
    const p = el('div', 'pouvoir');
    p.style.setProperty('--teinte', c.teinte);
    const tete = el('div', 'tete');
    const bloc = el('div', 'bloc');
    bloc.append(el('span', 'nom', c.nom), famille(c));
    tete.append(carte(c), bloc);
    p.append(tete, lignes(c));
    return p;
  };

  const zone = (classe, y, h) => {
    const z = el('div', `zone ${classe}`);
    z.style.top = `${y}px`;
    z.style.height = `${h}px`;
    scene.append(z);
    return z;
  };

  function fixe(zones, largeur, hauteur) {
    scene.style.setProperty('--l', `${largeur}px`);
    scene.style.setProperty('--h', `${hauteur}px`);
    const [zt, ze, zl, zg, zb, zp] = zones;
    const titre = zone('z-titre', ...zt);
    titre.append(el('div', 'fond'), el('h1', 'titre ombre', T.titre), el('div', 'sous-titre ombre', '<span class="marque">Spellmate</span> · chess-powers.com'));
    const etapes = zone('z-etapes', ...ze);
    for (let i = 0; i < 3; i++) etapes.append(etape(i));
    zone('z-legende', ...zl).append(legende(D.familles));
    const grille = zone('z-grille', ...zg);
    for (const c of D.cartes) grille.append(pouvoirLarge(c));
    zone('z-bandeau', ...zb).innerHTML = `<span>${T.bandeau}</span>`;
    const pied = zone('z-pied', ...zp);
    pied.append(el('div', 'atouts', T.atouts));
    const ligne = el('div', 'ligne-url');
    ligne.append(el('div', 'url', 'chess-powers.com'));
    if (T.note) ligne.append(el('div', 'note', T.note));
    pied.append(ligne);
  }

  // ---------- Version animée ----------
  const lisse = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const sortie = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3);
  const rampe = (t, a, b) => lisse((t - a) / (b - a));

  function animee() {
    const C = D.chrono;
    scene.style.setProperty('--l', '1080px');
    scene.style.setProperty('--h', '1920px');
    const fond = el('div', 'fond-jeu');
    const voile = el('div', 'voile');
    const degrade = el('div', 'degrade-haut');
    const pTitre = el('div', 'plan');
    const bTitre = el('div', 'a-titre');
    const h1 = el('h1', 'titre ombre', T.titreAnimee);
    h1.dataset.ajuste = '800';
    bTitre.append(h1, el('div', 'sous-titre ombre', '<span class="marque">Spellmate</span> · chess-powers.com'));
    pTitre.append(bTitre);
    const pEtapes = el('div', 'plan');
    const bEtapes = el('div', 'a-etapes');
    const etapes = [0, 1, 2].map(etape);
    bEtapes.append(...etapes);
    pEtapes.append(bEtapes);
    const pGrille = el('div', 'plan');
    const bGrille = el('div', 'a-grille');
    const cases = D.cartes.map(pouvoirEtroit);
    const bLegende = legende([{ ...D.familles[0], quand: T.legendeAnimee }]);
    bGrille.append(bLegende, ...cases);
    pGrille.append(bGrille);
    const pBandeau = el('div', 'plan');
    pBandeau.append(el('div', 'a-bandeau', T.bandeauAnimee));
    const pFinal = el('div', 'plan');
    const bFinal = el('div', 'a-final');
    const cartouche = el('div', 'cartouche');
    const url = el('span', 'url', 'chess-powers.com');
    url.dataset.ajuste = '768';
    cartouche.append(url);
    bFinal.append(el('div', 'marque', 'Spellmate'), el('div', 'filet'), el('div', 'signature', T.signature.replace(/ · (?!.* · )/, '<br>')), cartouche);
    pFinal.append(el('div', 'voile-final'));
    pFinal.append(bFinal);
    scene.append(fond, degrade, voile, pTitre, pEtapes, pGrille, pBandeau, pFinal);

    const fin = C.duree;
    const FONDU = 0.2;
    window.regler = (t) => {
      // Retour à l'image de départ dans les dernières 0,2 s (boucle).
      const retour = rampe(t, C.final.fin, fin - 1 / C.ips);
      const net = t < C.final.fin ? 1 - rampe(t, C.titre.fin, C.titre.fin + 0.3) : retour;
      // Fond : la vraie capture D3_faille, zoom lent et périodique, floutée derrière les textes.
      const zoom = 1.035 - 0.035 * Math.cos((2 * Math.PI * t) / fin);
      fond.style.transform = `scale(${zoom.toFixed(5)})`;
      fond.style.filter = net > 0.999 ? 'none' : `blur(${(16 * (1 - net)).toFixed(2)}px)`;
      const enFinal = rampe(t, C.final.debut, C.final.debut + FONDU);
      voile.style.opacity = ((1 - net) * (0.74 - 0.5 * enFinal)).toFixed(4);
      degrade.style.opacity = net.toFixed(4);

      // Titre : présent dès l'image 0, léger recul pendant 0,6 s.
      const tOp = t < C.final.fin ? 1 - rampe(t, C.titre.fin, C.titre.fin + FONDU) : retour;
      pTitre.style.opacity = tOp.toFixed(4);
      const recul = t < C.final.fin ? 1.04 - 0.04 * sortie(t / 0.6) : 1.04;
      bTitre.style.transform = `scale(${recul.toFixed(5)})`;

      // Étapes : l'une après l'autre.
      pEtapes.style.opacity = (1 - rampe(t, C.etapes.fin, C.etapes.fin + FONDU)).toFixed(4);
      etapes.forEach((e, i) => {
        const k = sortie((t - C.etapes.debut[i]) / 0.3);
        e.style.opacity = k.toFixed(4);
        e.style.transform = `translateX(${(-60 * (1 - k)).toFixed(2)}px)`;
      });

      // Grille : la légende, puis un pouvoir tous les « pas », avec un éclat à sa couleur.
      pGrille.style.opacity = (1 - rampe(t, C.grille.fin, C.grille.fin + FONDU)).toFixed(4);
      bLegende.style.opacity = sortie((t - C.grille.debut + 0.1) / 0.3).toFixed(4);
      cases.forEach((c, i) => {
        const dt = t - (C.grille.debut + i * C.grille.pas);
        const k = sortie(dt / 0.25);
        const eclat = dt < 0 ? 0 : Math.max(0, 1 - dt / 0.6);
        c.style.opacity = k.toFixed(4);
        c.style.transform = `scale(${(0.86 + 0.14 * k + 0.03 * eclat * k).toFixed(5)})`;
        c.style.zIndex = eclat > 0 ? 2 : 1;
        c.style.boxShadow = eclat > 0.01 ? `0 0 ${(46 * eclat).toFixed(1)}px ${(10 * eclat).toFixed(1)}px hsl(${D.cartes[i].teinte} 100% 60% / ${(0.9 * eclat).toFixed(3)})` : 'none';
      });

      // Bandeau.
      const kb = sortie((t - C.bandeau.debut) / 0.15);
      pBandeau.style.opacity = (kb * (1 - rampe(t, C.bandeau.fin, C.bandeau.fin + 0.15))).toFixed(4);
      pBandeau.firstChild.style.transform = `scale(${(0.9 + 0.1 * kb).toFixed(5)})`;

      // Carton final.
      const kf = sortie((t - C.final.debut) / FONDU);
      pFinal.style.opacity = (kf * (1 - retour)).toFixed(4);
      bFinal.style.transform = `scale(${(0.94 + 0.06 * kf).toFixed(5)})`;
    };
    window.regler(0);
    // Pour le contrôle des textes : tous les plans à leur état final, sans fondu ni décalage.
    window.toutMontrer = () => {
      for (const e of [pTitre, bTitre, pEtapes, ...etapes, pGrille, bLegende, ...cases, pBandeau, pBandeau.firstChild, pFinal, bFinal]) {
        e.style.opacity = '1';
        e.style.transform = 'none';
      }
    };
  }

  document.documentElement.lang = D.langue;
  document.body.classList.add(D.variante);
  if (D.variante === 'animee') animee();
  else if (D.variante === 'story') {
    scene.append(el('div', 'decor haut'), el('div', 'decor bas'));
    fixe([[250, 120], [370, 122], [492, 40], [532, 774], [1306, 78], [1384, 116]], 1080, 1920);
  } else fixe([[0, 160], [160, 130], [290, 42], [332, 804], [1136, 84], [1220, 130]], 1080, 1350);

  // Ajuste la taille d'un texte à une largeur donnée (data-ajuste, en pixels), sans jamais grossir.
  window.ajuster = () => {
    for (const e of document.querySelectorAll('[data-ajuste]')) {
      const cible = Number(e.dataset.ajuste);
      e.style.display = 'inline-block';
      const l = e.offsetWidth; // largeur hors transformation
      const taille = parseFloat(getComputedStyle(e).fontSize);
      if (l > cible) e.style.fontSize = `${Math.floor((taille * cible) / l)}px`;

    }
  };
})();
