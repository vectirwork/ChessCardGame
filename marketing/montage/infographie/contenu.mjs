// Textes de l'infographie D, en français et en anglais.
// Les règles courtes résument le champ « regle » de marketing/rushes/D_cartes.json (texte de /cartes).
// La durée française n'est pas écrite ici : elle est lue dans D_cartes.json (champ « duree »).

export const ORDRE = ['hourglass', 'truce', 'blood_moon', 'ice_age', 'blast', 'ice_wall', 'rift', 'tide'];

// Famille au singulier (D_cartes.json donne « Climats », « Terrains », « Événement »).
// « quand » : la légende des familles. En français, c'est l'étiquette imprimée sur les cartes du jeu (« Au prochain tour »,
// « Immédiat », « Remplace le coup ») : rendre.mjs vérifie qu'elle correspond toujours à D_cartes.json.
export const FAMILLES = {
  Climats: { fr: 'Climat', en: 'Climate', cle: 'climat', quand: { fr: 'au prochain tour', en: 'next turn' }, etiquette: 'etiquetteHaut' },
  Terrains: { fr: 'Terrain', en: 'Terrain', cle: 'terrain', quand: { fr: 'immédiat', en: 'instant' }, etiquette: 'etiquetteHaut' },
  Événement: { fr: 'Événement', en: 'Event', cle: 'evenement', quand: { fr: 'remplace le coup', en: 'replaces your move' }, etiquette: 'etiquetteBas' },
};

// Durées françaises : le site vouvoie (« vous, lui, vous »), l'infographie tutoie (« Choisis », « ton coup »).
// Seul le pronom change ; le reste du champ « duree » est repris mot pour mot.
export const DUREES_FR = {
  '3 coups (vous, lui, vous)': '3 coups (toi, lui, toi)',
};

// Durées anglaises : traduction mot pour mot du champ « duree ».
export const DUREES_EN = {
  '6 coups (3 chacun)': '6 moves (3 each)',
  '3 coups (vous, lui, vous)': '3 moves (you, them, you)',
  '4 coups (2 chacun)': '4 moves (2 each)',
  'Jusqu’à la fin de la partie': 'Until the end of the game',
  'Instantané': 'Instant',
};

// « mention: true » (Sablier fou) : la mention est le champ « restriction » de D_cartes.json.
// « mentionAnimee » : seconde mention, seulement dans la version animée (les images fixes la portent dans la légende des familles).
export const CARTES = {
  hourglass: {
    fr: { regle: 'Les deux pendules filent 2× plus vite', mention: true },
    en: { nom: 'Mad Hourglass', regle: 'Both clocks run 2× faster', mention: 'Timed games, humans only' },
  },
  truce: {
    fr: { regle: 'Aucune prise, sauf pour sortir d’un échec' },
    en: { nom: 'Truce', regle: 'No captures, except to get out of check' },
  },
  blood_moon: {
    fr: { regle: 'Qui peut prendre doit&nbsp;prendre' },
    en: { nom: 'Blood Moon', regle: 'If you can capture, you must' },
  },
  ice_age: {
    fr: { regle: 'Tous les pions sont gelés', mention: 'Ni mouvement ni prise' },
    en: { nom: 'Ice Age', regle: 'All pawns are frozen', mention: 'No moves, no captures' },
  },
  blast: {
    fr: { regle: 'Toute prise détruit aussi la&nbsp;pièce qui prend', mention: 'Un roi prend normalement' },
    en: { nom: 'Detonation', regle: 'Every capture also destroys the capturing piece', mention: 'A king captures normally' },
  },
  ice_wall: {
    fr: { regle: 'Une case vide devient infranchissable' },
    en: { nom: 'Ice Wall', regle: 'One empty square becomes impassable' },
  },
  rift: {
    fr: { regle: 'Une rangée devient un&nbsp;gouffre', mention: '4e ou 5e · cases vides' },
    en: { nom: 'Rift', regle: 'One rank becomes a&nbsp;chasm', mention: '4th or 5th · empty squares' },
  },
  tide: {
    fr: { regle: 'Les pions des deux camps avancent d’une case', mention: 'Sur leurs 2e à 5e rangées', mentionAnimee: 'Remplace ton coup' },
    en: { nom: 'Great Tide', regle: 'Both sides’ pawns advance one square', mention: 'On their 2nd–5th ranks', mentionAnimee: 'Replaces your move' },
  },
};

export const TEXTES = {
  fr: {
    titre: 'Les échecs, avec 8&nbsp;pouvoirs.',
    titreAnimee: 'Les échecs,<br>avec 8&nbsp;pouvoirs.',
    legendeAnimee: 'annoncé, arrive au prochain tour',
    bandeauAnimee: 'Chaque pouvoir touche<br>les <b>DEUX</b> camps.',
    etapes: ['Choisis 3&nbsp;cartes sur&nbsp;8', 'Ton adversaire les voit', 'Une carte par&nbsp;tour, avant&nbsp;ton&nbsp;coup'],
    bandeau: 'Chaque pouvoir touche les <b>DEUX</b> camps.',
    atouts: 'Gratuit · sans compte · sans installation · mobile et ordinateur',
    signature: 'Gratuit · sans compte · dans le navigateur',
    note: null,
  },
  en: {
    titre: 'Chess, with 8&nbsp;powers',
    titreAnimee: 'Chess,<br>with 8&nbsp;powers',
    legendeAnimee: 'announced, kicks in next turn',
    bandeauAnimee: 'Every power hits<br><b>BOTH</b> sides.',
    etapes: ['Pick 3&nbsp;cards out of&nbsp;8', 'Your opponent sees them', 'One card per&nbsp;turn, before&nbsp;your&nbsp;move'],
    bandeau: 'Every power hits <b>BOTH</b> sides.',
    atouts: 'Free · no account · no install · mobile and desktop',
    signature: 'Free · no account · in your browser',
    note: 'Site in French for now',
  },
};

// Chronologie de la version animée (secondes). rendre.mjs place les sons d'après ces instants.
// Chaque plan reste lisible au moins 1 s ; la grille apparaît en moins de 2 s, puis reste entière près de 4 s.
export const CHRONO = {
  duree: 15,
  ips: 30,
  titre: { fin: 1.25 },
  etapes: { debut: [1.45, 1.8, 2.15], fin: 3.65 },
  grille: { debut: 3.85, pas: 0.25, fin: 9.7 },
  bandeau: { debut: 9.9, fin: 11.45 },
  final: { debut: 11.6, fin: 14.8 },
};

// Sons des cartes : dans carte_<id>.wav, la signature (glissando et éclat) arrive 0,85 s après le début, après une nappe.
// On coupe le début de la nappe (« coupe ») et on fait partir le son en avance (« montee ») : l'éclat tombe sur l'apparition de la case.
export const SON_CARTE = { eclat: 0.85, montee: 0.4, gain: 0.8 };
