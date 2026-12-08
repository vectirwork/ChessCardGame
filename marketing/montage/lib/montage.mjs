// Lecture d'un fichier de montage, contrôle des règles du brief et calcul de la ligne de temps.
// Tout est exprimé en secondes de la vidéo finale une fois « résolu » ; le format du fichier est décrit dans README.md.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DOSSIER_RUSHES, DOSSIER_SONS, HAUTEUR, IPS, LARGEUR, arrondi, exiger } from './outils.mjs';
import { lireVignette, versSortieVignette } from './vignette.mjs';

const RATIO = HAUTEUR / LARGEUR;
/** Accéléré maximal pour le jeu (règle 1 du brief). */
export const VITESSE_MAX = 1.5;

const cacheRushes = new Map();
export function lireRush(nom) {
  if (!cacheRushes.has(nom)) {
    const json = path.join(DOSSIER_RUSHES, `${nom}.json`);
    exiger(existsSync(json), `Rush inconnu : ${nom} (pas de ${json}). Voir marketing/rushes/INDEX.md.`);
    const meta = JSON.parse(readFileSync(json, 'utf8'));
    meta.chemin = path.join(DOSSIER_RUSHES, meta.fichier);
    exiger(existsSync(meta.chemin), `Vidéo du rush absente : ${meta.chemin} (recapturer avec marketing/outils/capture-rushes.mjs).`);
    cacheRushes.set(nom, meta);
  }
  return cacheRushes.get(nom);
}

let cartes = null;
/** Nom affiché d'un Pouvoir → identifiant (« Déflagration » → « blast »), d'après rushes/D_cartes.json. */
function idCarte(nom) {
  if (!cartes) {
    const f = path.join(DOSSIER_RUSHES, 'D_cartes.json');
    cartes = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).cartes : [];
  }
  return cartes.find((c) => c.nom === nom)?.id ?? null;
}

/** Fichier WAV d'un son du jeu : nom de fichier sans extension (« capture », « carte_blast »…). */
export function fichierSon(nom) {
  const f = path.join(DOSSIER_SONS, `${nom}.wav`);
  exiger(existsSync(f), `Son inconnu : ${nom} (pas de ${f}). Seuls les sons du jeu sont permis (règle 2).`);
  return f;
}

/** Événement « sound » d'un rush → nom du WAV. Le son d'un sort dépend de la carte lancée au même instant. */
function sonDeLEvenement(rush, ev, plan) {
  if (ev.kind === 'card:glace') return 'carte_ice_wall';
  if (ev.kind === 'card:generique') {
    const lance = rush.evenements.find((e) => e.type === 'cast' && Math.abs(e.t - ev.t) < 0.05);
    const id = plan.sonCarte ?? (lance && idCarte(lance.card));
    exiger(id, `Plan « ${plan.id} » : son de carte à ${ev.t} s sans carte connue ; ajouter "sonCarte": "<id>" au plan.`);
    return `carte_${id}`;
  }
  return ev.kind;
}

// ───────────────────────────── Cadre (recadrage, zoom, mouvement) ─────────────────────────────

function cadreComplet(c, rush, ou) {
  const largeur = c.largeur ?? Math.min(rush.largeur, rush.hauteur / RATIO);
  const hauteur = largeur * RATIO;
  const cx = c.cx ?? (c.x !== undefined ? c.x + largeur / 2 : rush.largeur / 2);
  const cy = c.cy ?? (c.y !== undefined ? c.y + hauteur / 2 : rush.hauteur / 2);
  const r = { cx, cy, largeur };
  exiger(
    cx - largeur / 2 >= -0.5 && cx + largeur / 2 <= rush.largeur + 0.5 && cy - hauteur / 2 >= -0.5 && cy + hauteur / 2 <= rush.hauteur + 0.5,
    `${ou} : le cadre ${JSON.stringify(r)} (hauteur ${Math.round(hauteur)}) sort du rush ${rush.nom} (${rush.largeur} × ${rush.hauteur}).`,
  );
  return r;
}

const COURBES = {
  lineaire: (p) => p,
  douce: (p) => p * p * (3 - 2 * p),
  ralentie: (p) => 1 - (1 - p) * (1 - p),
};

/** Cadre du plan à l'instant local t (secondes depuis le début du plan). */
export function cadreA(plan, t) {
  const { depart, arrivee, courbe } = plan.cadre;
  const p = Math.min(1, Math.max(0, plan.duree > 0 ? t / plan.duree : 0));
  const e = COURBES[courbe](p);
  const cx = depart.cx + (arrivee.cx - depart.cx) * e;
  const cy = depart.cy + (arrivee.cy - depart.cy) * e;
  const largeur = depart.largeur + (arrivee.largeur - depart.largeur) * e;
  return { cx, cy, largeur };
}

/** Point du rush (pixels de la vidéo d'origine) → point de la sortie 1080 × 1920, à l'instant local t du plan. */
export function versSortie(plan, t, x, y) {
  if (plan.vignette) return versSortieVignette(plan.vignette, x, y);
  const c = cadreA(plan, t);
  const k = LARGEUR / c.largeur;
  return { x: (x - c.cx) * k + LARGEUR / 2, y: (y - c.cy) * k + HAUTEUR / 2, k };
}

/** Instant du rush → instant local du plan (null hors du plan). */
export function tempsLocal(plan, tRush) {
  if (tRush < plan.entree - 1e-6 || tRush > plan.sortie + 1e-6) return null;
  const d = plan.rembobinage ? plan.sortie - tRush : tRush - plan.entree;
  return plan.gel.debut + d / plan.vitesse;
}

// ───────────────────────────── Texte ─────────────────────────────

/** Typographie française : espaces insécables avant : ; ? ! et à l'intérieur des guillemets. */
export function typographier(texte) {
  return texte
    .replace(/(?<=[\p{L}\p{N}»…)])[ \u00a0\u202f]*([;?!])/gu, '\u202f$1')
    .replace(/(?<=[\p{L}\p{N}»)])[ \u00a0\u202f]+:/gu, '\u00a0:')
    .replace(/« ?/g, '«\u00a0')
    .replace(/ ?»/g, '\u00a0»')
    .replace(/'/g, '’');
}

export function compterMots(texte) {
  return texte
    .replace(/[*_]/g, '')
    .split(/[\s\u00a0\u202f]+/)
    .filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
}

// ───────────────────────────── Résolution ─────────────────────────────

/**
 * Lit et résout un montage : plans (avec début, durée, nombre d'images), cartons, ronds de toucher, sons, compte à
 * rebours et carton final, tous datés en secondes de la vidéo finale. Lève ErreurMontage si une règle est violée.
 */
export function chargerMontage(fichier) {
  const brut = JSON.parse(readFileSync(fichier, 'utf8'));
  const nom = brut.nom ?? path.basename(fichier, '.json');
  exiger(/^[\w.-]+$/.test(nom), `Nom de vidéo invalide : ${nom}`);
  exiger(Array.isArray(brut.plans) && brut.plans.length > 0, 'Un montage a au moins un plan ("plans").');
  const avertissements = [];

  // Plans
  const plans = brut.plans.map((p, i) => {
    const id = p.id ?? `plan${i + 1}`;
    const ou = `Plan « ${id} »`;
    exiger(p.rush, `${ou} : "rush" manquant.`);
    const rush = lireRush(p.rush);
    const entree = p.entree ?? 0;
    const sortie = p.sortie ?? rush.duree;
    exiger(entree >= 0 && sortie <= rush.duree + 0.02 && sortie > entree, `${ou} : entrée ${entree} / sortie ${sortie} hors du rush (${rush.duree} s).`);
    const vitesse = p.vitesse ?? 1;
    const rembobinage = !!p.rembobinage;
    exiger(vitesse > 0, `${ou} : vitesse invalide.`);
    exiger(
      rembobinage || vitesse <= VITESSE_MAX + 1e-9,
      `${ou} : vitesse ×${vitesse} ; le jeu n'est jamais accéléré au-delà de ×${VITESSE_MAX} (seul un rembobinage va plus vite).`,
    );
    const gel = { debut: p.gel?.debut ?? 0, fin: p.gel?.fin ?? 0 };
    const images = Math.round(((sortie - entree) / vitesse + gel.debut + gel.fin) * IPS);
    exiger(images >= 1, `${ou} : plan vide.`);
    const c = p.cadre ?? {};
    const depart = cadreComplet(c.depart ?? c, rush, `${ou}, cadre de départ`);
    const arrivee = c.arrivee ? cadreComplet(c.arrivee, rush, `${ou}, cadre d'arrivée`) : depart;
    const courbe = c.courbe ?? 'douce';
    exiger(COURBES[courbe], `${ou} : courbe inconnue « ${courbe} » (lineaire, douce, ralentie).`);
    if (LARGEUR / Math.min(depart.largeur, arrivee.largeur) > 1.6) {
      avertissements.push(`${ou} : zoom ×${(LARGEUR / Math.min(depart.largeur, arrivee.largeur)).toFixed(2)} sur les pixels du rush, l'image sera douce.`);
    }
    const transition = { type: p.transition?.type ?? 'coupe', duree: p.transition?.duree ?? (p.transition?.type === 'fondu' ? 0.25 : 0) };
    exiger(['coupe', 'fondu'].includes(transition.type), `${ou} : transition inconnue « ${transition.type} » (coupe, fondu).`);
    exiger(i > 0 || transition.type === 'coupe', `${ou} : pas de transition sur le premier plan (action dès l'image 0).`);
    // La règle 1 du brief donne la liste fermée de ce que le montage ajoute : une secousse du cadre n'y est pas.
    exiger(!p.secousses, `${ou} : "secousses" n'existe plus. Une secousse simule un choc que le jeu ne produit pas (règle 1 du brief).`);
    const avanceTouches = p.avanceTouches ?? 0;
    exiger(avanceTouches >= 0 && avanceTouches <= 0.2, `${ou} : "avanceTouches" va de 0 à 0,2 s.`);
    // Vignette (option) : un rectangle du rush, net et réduit, sur le cadre flouté. Voir lib/vignette.mjs.
    const vignette = p.vignette ? lireVignette(p.vignette, rush, `${ou}, vignette`) : null;
    exiger(!vignette || arrivee === depart, `${ou} : une vignette demande un cadre fixe.`);
    if (p.picto) avertissements.push(`${ou} : le pictogramme de rembobinage n'est pas dans la liste de la règle 1 du brief ; à faire valider par le fondateur.`);
    return {
      type: 'rush', id, rush, entree, sortie, vitesse, rembobinage, gel, images, duree: images / IPS,
      cadre: { depart, arrivee, courbe }, anime: arrivee !== depart, transition,
      touches: p.touches ?? (rembobinage ? false : 'auto'), sons: p.sons ?? (rembobinage ? false : 'auto'),
      gainSons: p.gainSons ?? 0, niveauSons: p.niveauSons, sonCarte: p.sonCarte, picto: !!p.picto, avanceTouches,
      ...(vignette ? { vignette } : {}),
    };
  });
  exiger(new Set(plans.map((p) => p.id)).size === plans.length, 'Deux plans portent le même "id".');

  // Carton final : un plan de plus, sur une image gelée et floutée.
  let final = null;
  if (brut.final) {
    const f = brut.final;
    const duree = f.duree ?? 4;
    const raccord = f.raccord ?? 0.3;
    final = {
      type: 'final', id: 'final', images: Math.round(duree * IPS), duree: Math.round(duree * IPS) / IPS, raccord,
      fond: f.fond ?? 'premiere-image', flou: f.flou ?? 22,
      transition: { type: f.transition?.type ?? 'fondu', duree: f.transition?.duree ?? (f.transition?.type === 'coupe' ? 0 : 0.25) },
      marque: f.marque ?? 'Spellmate', signature: typographier(f.signature ?? 'Gratuit · sans compte\ndans le navigateur'),
      url: f.url ?? 'chess-powers.com', voile: f.voile ?? 0.6,
      // Option : signature sous le cartouche de l'adresse (brief C), et son corps. Par défaut, au-dessus (A, B).
      signaturePosition: f.signaturePosition ?? 'dessus', tailleSignature: f.tailleSignature ?? null,
    };
    exiger(['dessus', 'dessous'].includes(final.signaturePosition), `Carton final : "signaturePosition" vaut « dessus » ou « dessous ».`);
    if (final.fond !== 'premiere-image') {
      const rush = lireRush(final.fond.rush);
      final.fond = { rush, t: final.fond.t ?? 0, cadre: cadreComplet(final.fond.cadre ?? {}, rush, 'Carton final, fond') };
    }
    plans.push(final);
  } else avertissements.push('Pas de carton final ("final") : le brief en exige un (règle 6).');

  // Ligne de temps (les fondus font se chevaucher deux plans).
  let t = 0;
  for (const p of plans) {
    p.debut = arrondi(t - (p.transition.type === 'fondu' ? p.transition.duree : 0));
    exiger(p.debut >= 0, `Plan « ${p.id} » : fondu plus long que ce qui précède.`);
    p.imageDebut = Math.round(p.debut * IPS);
    p.debut = p.imageDebut / IPS;
    t = p.debut + p.duree;
    p.fin = t;
  }
  const duree = t;
  const images = Math.round(duree * IPS);
  const planParId = (id, ou) => {
    const p = plans.find((q) => q.id === id);
    exiger(p, `${ou} : plan « ${id} » inconnu (plans : ${plans.map((q) => q.id).join(', ')}).`);
    return p;
  };
  /** Instant d'un élément : absolu, relatif à un plan ("plan"), ou repéré dans le rush du plan (clé …Rush). */
  const instant = (el, cle, ou, defaut) => {
    const plan = el.plan ? planParId(el.plan, ou) : null;
    const cleRush = `${cle}Rush`;
    if (el[cleRush] !== undefined) {
      exiger(plan && plan.type === 'rush', `${ou} : "${cleRush}" demande un "plan" filmé.`);
      const l = tempsLocal(plan, el[cleRush]);
      exiger(l !== null, `${ou} : ${cleRush} = ${el[cleRush]} s est hors du plan « ${plan.id} » (${plan.entree} → ${plan.sortie} s).`);
      return plan.debut + l;
    }
    if (el[cle] === undefined) return defaut(plan);
    return (plan ? plan.debut : 0) + el[cle];
  };

  // Cartons
  const cartons = (brut.cartons ?? []).map((c, i) => {
    const ou = `Carton ${i + 1} « ${c.texte} »`;
    exiger(typeof c.texte === 'string' && c.texte.trim(), `Carton ${i + 1} : "texte" manquant.`);
    const debut = instant(c, 'debut', ou, (p) => (p ? p.debut : 0));
    // Un carton ne déborde pas sur le carton final : il s'arrête quand le fondu commence, et c'est cette fin réelle
    // qui compte pour la règle d'une seconde.
    const fin = Math.min(instant(c, 'fin', ou, (p) => (p ? p.fin : duree)), final ? final.debut : Infinity);
    const mots = compterMots(c.texte);
    exiger(mots <= 8, `${ou} : ${mots} mots, 8 au plus (règle 4).`);
    exiger(fin - debut >= 1 - 1e-6, `${ou} : ${(fin - debut).toFixed(2)} s à l'écran, 1 s au moins (règle 4).`);
    exiger(debut >= -1e-6 && fin <= duree + 1e-6, `${ou} : hors de la vidéo (${debut.toFixed(2)} → ${fin.toFixed(2)} s sur ${duree.toFixed(2)} s).`);
    return {
      id: `c${i}`, texte: typographier(c.texte.trim()), debut: arrondi(debut), fin: arrondi(fin), style: c.style ?? 'carton',
      position: c.position ?? 'haut', taille: c.taille, largeur: c.largeur, entree: c.entree ?? 'pop', horsZone: !!c.horsZone,
      ouverture: debut <= 1e-6,
    };
  });
  if (!cartons.some((c) => c.debut <= 1)) avertissements.push('Aucune accroche lisible avant 2 s (règle 5).');

  // Ronds de toucher : ceux des rushes (touch, swipe), puis ceux ajoutés à la main.
  const touches = [];
  for (const p of plans) {
    if (p.type !== 'rush' || p.touches === false) continue;
    for (const ev of p.rush.evenements) {
      if (ev.type !== 'touch' && ev.type !== 'swipe') continue;
      const l = tempsLocal(p, ev.t);
      if (l === null || ev.t >= p.sortie - 1e-6) continue;
      // « avanceTouches » : le rond précède le toucher, pour être vu sur un bouton que ce toucher fait disparaître.
      touches.push({ plan: p, t: Math.max(p.debut, p.debut + l - p.avanceTouches), x: ev.x, y: ev.y, x2: ev.x2, y2: ev.y2, duree: ev.type === 'swipe' ? ev.duree / p.vitesse : 0, label: ev.label });
    }
  }
  for (const [i, ev] of (brut.touches ?? []).entries()) {
    const ou = `Toucher ajouté ${i + 1}`;
    const plan = ev.plan ? planParId(ev.plan, ou) : null;
    exiger(ev.x !== undefined && ev.y !== undefined, `${ou} : x et y manquants.`);
    touches.push({ plan: plan?.type === 'rush' && ev.repere !== 'sortie' ? plan : null, t: instant(ev, 't', ou, (p) => (p ? p.debut : 0)), x: ev.x, y: ev.y, x2: ev.x2, y2: ev.y2, duree: ev.duree ?? 0, label: ev.label });
  }

  // Sons : ceux que le site a joués (événements « sound »), puis ceux ajoutés ou renforcés à la main.
  const sons = [];
  for (const p of plans) {
    if (p.type !== 'rush' || p.sons === false) continue;
    for (const ev of p.rush.evenements) {
      if (ev.type !== 'sound') continue;
      const l = tempsLocal(p, ev.t);
      if (l === null || ev.t >= p.sortie - 1e-6) continue;
      const son = sonDeLEvenement(p.rush, ev, p);
      sons.push({ son, fichier: fichierSon(son), t: arrondi(p.debut + l), gain: p.gainSons, niveau: p.niveauSons, hauteur: 1, inverse: false, origine: `${p.id} @ ${ev.t} s` });
    }
  }
  for (const [i, s] of (brut.sons ?? []).entries()) {
    const ou = `Son ajouté ${i + 1} (${s.son})`;
    exiger(s.son, `Son ajouté ${i + 1} : "son" manquant.`);
    const tSon = instant(s, 't', ou, (p) => (p ? p.debut : 0));
    exiger(tSon >= 0 && tSon < duree, `${ou} : hors de la vidéo.`);
    sons.push({ son: s.son, fichier: fichierSon(s.son), t: arrondi(tSon), gain: s.gain ?? 0, niveau: s.niveau, hauteur: s.hauteur ?? 1, inverse: !!s.inverse, fondu: s.fondu, origine: 'ajouté' });
  }

  // Comptes à rebours graphiques (un chiffre par pas, avec le son « low » du jeu par défaut).
  const comptes = (brut.comptes ?? []).map((c, i) => {
    const ou = `Compte à rebours ${i + 1}`;
    const debut = instant(c, 'debut', ou, (p) => (p ? p.debut : 0));
    const de = c.de ?? 3;
    const a = c.a ?? 1;
    const pas = c.pas ?? 1;
    const chiffres = [];
    for (let n = de, k = 0; n >= a; n--, k++) {
      chiffres.push({ texte: String(n), debut: arrondi(debut + k * pas), fin: arrondi(debut + (k + 1) * pas) });
      if (c.son !== false) sons.push({ son: c.son ?? 'low', fichier: fichierSon(c.son ?? 'low'), t: arrondi(debut + k * pas), gain: c.gain ?? 0, niveau: c.niveau, hauteur: 1, inverse: false, origine: 'compte à rebours' });
    }
    return { chiffres, x: c.x ?? LARGEUR / 2, y: c.y ?? 760, taille: c.taille ?? 300 };
  });
  sons.sort((a, b) => a.t - b.t);

  if (final) {
    final.urlDebut = final.debut + Math.max(final.transition.duree, 0.2) + 0.25;
    final.urlFin = final.fin - final.raccord;
    exiger(final.urlFin - final.urlDebut >= 3 - 1e-6, `Carton final : l'adresse reste ${(final.urlFin - final.urlDebut).toFixed(2)} s, 3 s au moins (règle 6) ; allonger "final.duree".`);
  }

  // Couverture
  let couverture = null;
  if (brut.couverture) {
    const c = brut.couverture;
    const rush = lireRush(c.rush ?? brut.plans[0].rush);
    const texte = c.texte ?? brut.cartons?.[0]?.texte;
    exiger(texte, 'Couverture : "texte" manquant (l\'accroche).');
    exiger(compterMots(texte) <= 8, 'Couverture : 8 mots au plus.');
    couverture = {
      rush, t: c.t ?? 0, cadre: cadreComplet(c.cadre ?? {}, rush, 'Couverture'), texte: typographier(texte), style: c.style ?? 'accroche',
      position: c.position ?? 'haut', taille: c.taille, marque: c.marque === false ? null : c.marque ?? 'Spellmate',
      ...(c.vignette ? { vignette: lireVignette(c.vignette, rush, 'Couverture, vignette') } : {}),
    };
  } else avertissements.push('Pas de couverture ("couverture") : le brief en exige une par vidéo (règle 8).');

  return { nom, fichier, plans, final, cartons, touches, sons, comptes, couverture, duree, images, avertissements, legende: brut.legende };
}
