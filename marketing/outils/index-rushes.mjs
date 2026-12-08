// INDEX.md des rushes, écrit à partir des <rush>.json présents dans le dossier de sortie (durées, tailles, instants
// clés réels) et des limites connues de chaque rush (ci-dessous). Appelé à la fin de capture-rushes.mjs ; seul :
//   node marketing/outils/index-rushes.mjs [--out=marketing/rushes]
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Ordre de la liste de montage. */
const ORDRE = [
  'A1_choix_cartes',
  'A2_lancement',
  'A3_explosion_f3',
  'A3_explosion_f3_gros_plan',
  'A4_prenez_petit_412x915',
  'B1_position',
  'B1_position_412x915',
  'B2_refus_txa7',
  'B2_refus_txa7_412x915',
  'B3_solution_412x915',
  'C1_accueil',
  'C2_sort_accueil',
  'C2_sort_accueil_gros_plan',
  'C3_glace',
  'C3b_glace_arrivee',
  'C4_maree',
  'C5_mur',
  'C6_mat',
  'C7_defi_ami',
  'C7b_defi_ami_formulaire',
];

/** Limites et écarts connus, par rush. */
const LIMITES = {
  A1_choix_cartes:
    'Partie « Défier un ami » en 10 + 0 : les huit Pouvoirs (Sablier fou compris, proposé seulement entre humains avec pendule). Adversaire : un second invité piloté par script, qui a choisi avant le début du film. Le compte à rebours suit le temps filmé ; le serveur, lui, compte en temps réel (validation faite dans ses 45 s).',
  A2_lancement: 'Partie séparée de A1 (même formule), sans limite de temps : pas de pendule à l’écran. Les Noirs sont joués par un second invité piloté par script.',
  A3_explosion_f3: 'Suite directe de A2 (même partie, même prise de vue). L’explosion est un effet 2D du plateau (≈ 0,8 s), pas une scène 3D ; l’arrivée de la Déflagration, elle, a son cercle runique.',
  A3_explosion_f3_gros_plan: 'La partie de A2-A3 rejouée à l’identique hors champ, filmée à densité 4 à partir de 3…Df6 (le son de Df6 est joué avant le début du film).',
  A4_prenez_petit_412x915:
    'Vue 412 × 915 (vidéo 1080 × 2400, recadrable en 9:16). En 432 × 768 le site fait défiler la page jusqu’au bouton « Problème suivant » (qui prend le focus) au moment de la résolution : l’explosion se jouerait hors champ. D’où le petit défilement au doigt avant le coup : le haut de l’échiquier (8e et 7e rangées) passe sous l’en-tête.',
  B1_position: 'Page non défilée : l’en-tête du problème et la pastille « Lune de sang » sont visibles.',
  B1_position_412x915: 'Même cadrage que B2_refus_txa7_412x915 et B3_solution_412x915 (page défilée de 120 px), pour enchaîner les trois.',
  B2_refus_txa7: 'Page défilée de 175 px pour que l’échiquier entier et le message d’erreur tiennent dans le 9:16.',
  B2_refus_txa7_412x915: 'Variante 412 × 915 (1080 × 2400), page défilée de 120 px.',
  B3_solution_412x915:
    'Seulement en 412 × 915 (1080 × 2400) : en 432 × 768, au mat, la page saute jusqu’au texte de la solution (bouton « Problème suivant » qui prend le focus) et le roi qui bascule n’est plus à l’écran. Txd5 est la réponse automatique du problème.',
  C1_accueil: 'Accueil neuf (aucun stockage), hasard semé (graine indiquée). L’Oracle est la vraie IA du site (Worker du navigateur, hasard semé) ; son temps de calcul est coupé, son temps de « réflexion » affiché est filmé.',
  C2_sort_accueil: 'Suite directe de C1. Faille posée sur la 5e rangée.',
  C2_sort_accueil_gros_plan: 'L’accueil de C1-C2 rejoué à l’identique hors champ (même graine, mêmes coups), filmé à densité 4 à partir du toucher de la carte Faille.',
  C3_glace: 'Partie entre amis (les problèmes n’ont pas les effets 3D). L’Ère glaciaire est un Présage : ce rush montre l’annonce ; l’arrivée est dans C3b_glace_arrivee.',
  C3b_glace_arrivee: 'En plus de la liste : la suite de C3, l’Ère glaciaire arrive au début du tour des Blancs (cercle runique, pions gelés).',
  C4_maree: 'Partie entre amis (même partie que C5 et C3). La Grande Marée remplace le coup : c’est ensuite aux Noirs.',
  C5_mur: 'Partie entre amis (1.e4 e5 joués hors champ). Mur de glace posé en d4, puis 2.Cf3.',
  C6_mat:
    'Mat du berger dans une partie entre amis (1.e4 e5 2.Fc4 Cc6 3.Dh5 Cf6 joués hors champ, Noirs pilotés par script). Hors champ aussi, une carte touchée puis « Annuler » : le site ne prépare sa scène 3D qu’à la première intention de jouer une carte, et sans elle le mat n’a pas de coup de grâce (la chute du roi seule). Fin : carte « Victoire. Échec et mat. ».',
  C7b_defi_ami_formulaire:
    'En plus de la liste : la même création de lien à partir du formulaire (/jouer?mode=invite, page défilée), sans la liste des portes ni « Partie amicale ». Site servi sous https://chess-powers.com comme C7.',
  C7_defi_ami:
    'Le site local est servi sous https://chess-powers.com (interception dans le navigateur de capture, rien n’est envoyé à la production), pour que le lien d’invitation affiché soit celui de la production ; le code de partie du lien est local (lien mort). Les premières secondes montrent aussi, en bas, la porte « Partie amicale · Ouverte à tous » de la page /jouer : à couper si elle tombe sous l’interdit « Affronter un humain » (C7b_defi_ami_formulaire ne la montre pas).',
};

const fmt = n => String(n).replace('.', ',');

/** Instants clés d'un rush : repères, sorts lancés et coups. */
function instants(info) {
  const ev = info.evenements.filter(e => e.type === 'mark' || e.type === 'cast' || e.type === 'move');
  const vus = new Set();
  return ev
    .map(e => `${fmt(e.t)} s ${e.type === 'mark' ? e.label : e.type === 'cast' ? `sort : ${e.card}` : e.san}`)
    .filter(s => (vus.has(s) ? false : vus.add(s)))
    .join(' · ');
}

const cellule = s => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

/**
 * @param {string} out dossier des rushes
 * @param {{ graineAccueil?: number, main?: string[] }} [infos]
 */
export function ecrireIndex(out, infos = {}) {
  const rushes = readdirSync(out)
    .filter(f => f.endsWith('.json') && existsSync(path.join(out, f.replace(/\.json$/, '.mp4'))))
    .map(f => JSON.parse(readFileSync(path.join(out, f), 'utf8')))
    .sort((a, b) => (ORDRE.indexOf(a.nom) + 1 || 99) - (ORDRE.indexOf(b.nom) + 1 || 99) || a.nom.localeCompare(b.nom));
  const lignes = [];
  const p = (...l) => lignes.push(...l);
  const c1 = rushes.find(r => r.nom === 'C1_accueil');
  const graine = c1?.graine ?? infos.graineAccueil;
  const main = c1?.main ?? infos.main;
  p(
    '# Rushes Spellmate',
    '',
    'Séquences brutes de vrai gameplay pour le montage (vidéos verticales et infographie). Écrit par',
    '`marketing/outils/index-rushes.mjs` à partir des `<rush>.json` ; tout est produit par `marketing/outils/capture-rushes.mjs`',
    '(voir son en-tête).',
    '',
    '- **Source** : le vrai client de ce dépôt, construit (`npm run build`, comme en production), servi par',
    '  `scripts/serveur-jetable.mjs` sur une base neuve. Vrai moteur, vraie interface, coups joués au doigt (écran tactile',
    '  émulé). Adversaire des parties entre amis : un second invité, client socket.io piloté par script.',
    '- **Format** : MP4 H.264 (crf 12, preset slow, yuv420p, BT.709), 30 i/s, sans audio. Vue 432 × 768 CSS à densité 2,5',
    '  (1080 × 1920) ; gros plans à densité 4 (1728 × 3072) ; vue 412 × 915 à densité 2,625 (1080 × 2400) quand le 9:16',
    '  ne suffit pas (problèmes). Chaque image est calculée sur une horloge pilotée (rien n’est accéléré ni sauté dans',
    '  une animation) ; les temps morts (calcul de l’IA, réseau) sont coupés.',
    '- **À côté de chaque rush**, `<rush>.json` : durée, taille, et les événements horodatés en secondes : `touch`',
    '  (x, y en pixels de la vidéo), `swipe`, `sound` (sons réellement joués par le site à cet instant : `move`, `capture`,',
    '  `check`, `start`, `end`, `notify`, `low`, `select`, `error`, `card:generique` ou `card:glace` pour un sort ; les',
    '  WAV sont dans `sons/`), `move` (notation française), `cast`, `mark`. `alertes` : texte interdit vu à l’écran.',
    graine !== undefined ? `- **Graine de l’accueil** : ${graine}${main ? ` (main tirée : ${main.join(', ')})` : ''}.` : '',
    '',
    '| Rush | Fichier | Durée | Taille | Contenu | Instants clés | Limites |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const r of rushes) {
    const alertes = r.alertes?.length ? ` **Alertes** : ${r.alertes.map(a => `« ${a.texte} » à ${fmt(a.t)} s`).join(', ')}.` : '';
    p(`| ${r.nom} | \`${r.fichier}\` | ${fmt(r.duree)} s | ${r.largeur} × ${r.hauteur} | ${cellule(r.description)} | ${cellule(instants(r))} | ${cellule((LIMITES[r.nom] ?? '') + alertes)} |`);
  }
  const fixes = readdirSync(out).filter(f => /^D[23]_.*\.png$/.test(f)).sort();
  p('', '## Images fixes (D2, D3)', '', 'PNG en pixels de l’appareil, prises pendant les rushes (même horloge) :', '');
  const quoi = {
    'D2_ecran_choix_cartes.png': 'écran de choix des cartes (A1, à 0,9 s), 1080 × 1920',
    'D3_deflagration_annoncee.png': 'Déflagration annoncée : carte et bandeau « Vous annoncez Déflagration » (A2, 0,7 s après « Lancer ce sort »)',
    'D3_deflagration_active.png': 'la Déflagration arrive : plateau teinté, cercle runique (A3)',
    'D3_faille.png': 'Faille : plateau incliné, éclair le long de la 5e rangée, onde de choc (C2, 1,1 s après le choix de la rangée)',
    'D3_mur_de_glace.png': 'Mur de glace : cristaux en d4 sur le plateau incliné, bandeau « Sort lancé » (C5)',
  };
  for (const f of fixes) p(`- \`${f}\` : ${quoi[f] ?? ''}`);
  const cartes = path.join(out, 'D_cartes.json');
  if (existsSync(cartes)) {
    const d = JSON.parse(readFileSync(cartes, 'utf8'));
    p(
      '',
      '## Cartes (D1)',
      '',
      `\`D1/\` : pour chacun des ${d.cartes.length} Pouvoirs, \`<id>_carte.png\` (la carte de la page /cartes, densité ${d.densite}, fond`,
      'transparent, avec son ombre), `<id>_embleme.png` (l’emblème seul, blanc avec la lueur de la carte, fond transparent) et',
      '`<id>_embleme.svg` (le SVG du jeu, blanc, sans la lueur). Textes exacts relevés dans la page : `D_cartes.json`.',
      '',
      '| Id | Nom | Accroche | Arrivée | Votre coup | Durée | Rareté |',
      '| --- | --- | --- | --- | --- | --- | --- |',
    );
    for (const c of d.cartes) p(`| ${c.id} | ${c.nom} | ${cellule(c.accroche)} | ${cellule(c.arrivee)} | ${cellule(c.votreCoup)} | ${cellule(c.duree)} | ${cellule(c.rarete)} |`);
  }
  const sons = path.join(out, 'sons', 'sons.json');
  if (existsSync(sons)) {
    const d = JSON.parse(readFileSync(sons, 'utf8'));
    p('', '## Sons (E)', '', `\`sons/\` : ${d.format}. ${d.note}`, '', '| Nom | Fichier | Durée | Crête | Description |', '| --- | --- | --- | --- | --- |');
    for (const [nom, s] of Object.entries(d.sons)) p(`| ${nom} | \`sons/${s.fichier}\` | ${fmt(s.duree)} s | ${fmt(s.creteDBFS)} dBFS | ${cellule(s.description)} |`);
  }
  p(
    '',
    '## Écarts avec la liste demandée',
    '',
    '- A1 et A2-A3 sont deux parties : A1 en 10 + 0 (pour avoir les huit Pouvoirs), A2-A3 sans limite de temps (une pendule',
    '  du serveur, en temps réel, sauterait pendant une capture plus lente que le temps réel).',
    '- A4 et B3 n’existent qu’en 412 × 915 (voir leurs limites) ; B1 et B2 existent dans les deux vues.',
    '- C3, C4, C5 sont filmés dans une partie entre amis et non dans des problèmes : les problèmes n’ont pas les effets 3D.',
    '  C3b_glace_arrivee est en plus (arrivée de l’Ère glaciaire).',
    '- Le hasard du navigateur (Math.random de la page et du Worker de l’IA) est semé, pour que chaque rush se refasse à',
    '  l’identique ; sur le site, il ne l’est pas.',
    '',
    '## Ce qui n’a pas été vérifié',
    '',
    '- Rien n’a été filmé sur chess-powers.com : c’est le client construit depuis ce dépôt (src/ identique au commit f7c6ebd,',
    '  celui du commit « Production : déployer f7c6ebd »), servi en local. Le site en ligne n’a pas été comparé.',
    '- Rendu WebGL logiciel (SwiftShader) : les effets 3D sont ceux du site, mais un vrai téléphone peut réduire leur',
    '  qualité selon sa puissance (réglage automatique du site).',
    '- Le contrôle des interdits est automatique (texte visible relevé toutes les 0,5 s) plus quelques images regardées par',
    '  rush ; chaque image n’a pas été regardée.',
    '',
  );
  writeFileSync(path.join(out, 'INDEX.md'), lignes.filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const arg = process.argv.find(a => a.startsWith('--out='))?.slice(6);
  ecrireIndex(path.resolve(arg ?? path.join(racine, 'marketing/rushes')));
}
