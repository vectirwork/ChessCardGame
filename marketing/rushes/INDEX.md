# Rushes Spellmate

Séquences brutes de vrai gameplay pour le montage (vidéos verticales et infographie). Écrit par
`marketing/outils/index-rushes.mjs` à partir des `<rush>.json` ; tout est produit par `marketing/outils/capture-rushes.mjs`
(voir son en-tête).

- **Source** : le vrai client de ce dépôt, construit (`npm run build`, comme en production), servi par
  `scripts/serveur-jetable.mjs` sur une base neuve. Vrai moteur, vraie interface, coups joués au doigt (écran tactile
  émulé). Adversaire des parties entre amis : un second invité, client socket.io piloté par script.
- **Format** : MP4 H.264 (crf 12, preset slow, yuv420p, BT.709), 30 i/s, sans audio. Vue 432 × 768 CSS à densité 2,5
  (1080 × 1920) ; gros plans à densité 4 (1728 × 3072) ; vue 412 × 915 à densité 2,625 (1080 × 2400) quand le 9:16
  ne suffit pas (problèmes). Chaque image est calculée sur une horloge pilotée (rien n’est accéléré ni sauté dans
  une animation) ; les temps morts (calcul de l’IA, réseau) sont coupés.
- **À côté de chaque rush**, `<rush>.json` : durée, taille, et les événements horodatés en secondes : `touch`
  (x, y en pixels de la vidéo), `swipe`, `sound` (sons réellement joués par le site à cet instant : `move`, `capture`,
  `check`, `start`, `end`, `notify`, `low`, `select`, `error`, `card:generique` ou `card:glace` pour un sort ; les
  WAV sont dans `sons/`), `move` (notation française), `cast`, `mark`. `alertes` : texte interdit vu à l’écran.
- **Graine de l’accueil** : 1 (main tirée : Mur de glace, Grande Marée, Faille).

| Rush | Fichier | Durée | Taille | Contenu | Instants clés | Limites |
| --- | --- | --- | --- | --- | --- | --- |
| A1_choix_cartes | `A1_choix_cartes.mp4` | 7,633 s | 1080 × 1920 | Écran de choix des cartes (formule Pouvoirs, partie Défier un ami 10 + 0) : Trêve, Déflagration, Faille, validation, mains révélées. | 1,567 s Trêve choisie · 2,733 s Déflagration choisie · 3,9 s Faille choisie · 4,6 s validation · 4,633 s mains révélées | Partie « Défier un ami » en 10 + 0 : les huit Pouvoirs (Sablier fou compris, proposé seulement entre humains avec pendule). Adversaire : un second invité piloté par script, qui a choisi avant le début du film. Le compte à rebours suit le temps filmé ; le serveur, lui, compte en temps réel (validation faite dans ses 45 s). |
| A2_lancement | `A2_lancement.mp4` | 11,1 s | 1080 × 1920 | Partie Défier un ami vue des Blancs : 1.e4 e5 2.Cf3 Cc6, carte Déflagration touchée, bulle de règle, « Lancer ce sort », annonce, 3.Fc4. | 1,433 s e4 · 2,133 s e5 · 3,567 s Cf3 · 4,267 s Cc6 · 5,167 s bulle de règle · 7,567 s sort : Déflagration · 7,567 s annonce de la Déflagration · 10,1 s Fc4 | Partie séparée de A1 (même formule), sans limite de temps : pas de pendule à l’écran. Les Noirs sont joués par un second invité piloté par script. |
| A3_explosion_f3 | `A3_explosion_f3.mp4` | 7,033 s | 1080 × 1920 | Suite : 3…Df6, la Déflagration arrive, 4.Cc3, 4…Dxf3 : la dame noire et le cavalier blanc explosent. | 0,5 s Df6 · 0,8 s la Déflagration arrive · 3,233 s Cc3 · 4,233 s Dxf3 · 4,233 s explosion en f3 | Suite directe de A2 (même partie, même prise de vue). L’explosion est un effet 2D du plateau (≈ 0,8 s), pas une scène 3D ; l’arrivée de la Déflagration, elle, a son cercle runique. |
| A3_explosion_f3_gros_plan | `A3_explosion_f3_gros_plan.mp4` | 6,533 s | 1728 × 3072 | Gros plan (densité 4) de A3 : la même partie rejouée, filmée de l’arrivée de la Déflagration à l’explosion en f3. | 0 s Df6 · 0 s 3…Df6 joué (début du gros plan) · 0,3 s la Déflagration arrive · 2,733 s Cc3 · 3,733 s Dxf3 · 3,733 s explosion en f3 | La partie de A2-A3 rejouée à l’identique hors champ, filmée à densité 4 à partir de 3…Df6 (le son de Df6 est joué avant le début du film). |
| A4_prenez_petit_412x915 | `A4_prenez_petit_412x915.mp4` | 8,767 s | 1080 × 2400 | Problème « Prenez petit » (vue 412 × 915) : la Déflagration des Blancs est active ; défilement au doigt, exd5 : le pion et le cavalier disparaissent ; le texte de la solution apparaît ; retour à l’échiquier entier. | 3,067 s exd5 · 3,067 s explosion en d5 · 6,767 s échiquier entier | Vue 412 × 915 (vidéo 1080 × 2400, recadrable en 9:16). En 432 × 768 le site fait défiler la page jusqu’au bouton « Problème suivant » (qui prend le focus) au moment de la résolution : l’explosion se jouerait hors champ. D’où le petit défilement au doigt avant le coup : le haut de l’échiquier (8e et 7e rangées) passe sous l’en-tête. |
| B1_position | `B1_position.mp4` | 4 s | 1080 × 1920 | Problème « La Lune retournée » : position de départ, Lune de sang des Noirs levée (échiquier teinté, pastille « Lune de sang »), immobile. |  | Page non défilée : l’en-tête du problème et la pastille « Lune de sang » sont visibles. |
| B1_position_412x915 | `B1_position_412x915.mp4` | 4 s | 1080 × 2400 | Problème « La Lune retournée » : position de départ, Lune de sang des Noirs levée (échiquier teinté, pastille « Lune de sang »), immobile. |  | Même cadrage que B2_refus_txa7_412x915 et B3_solution_412x915 (page défilée de 120 px), pour enchaîner les trois. |
| B2_refus_txa7 | `B2_refus_txa7.mp4` | 3,867 s | 1080 × 1920 | Tentative Txa7 (la tour a1 prend a7) : refusée (clignotement, son d’erreur, « Ce n’est pas le meilleur coup. Réessayez. »). | 1,267 s Txa7 (refusé) · 1,267 s refus · 1,267 s message d’erreur | Page défilée de 175 px pour que l’échiquier entier et le message d’erreur tiennent dans le 9:16. |
| B2_refus_txa7_412x915 | `B2_refus_txa7_412x915.mp4` | 3,867 s | 1080 × 2400 | Tentative Txa7 (la tour a1 prend a7) : refusée (clignotement, son d’erreur, « Ce n’est pas le meilleur coup. Réessayez. »). | 1,267 s Txa7 (refusé) · 1,267 s refus · 1,267 s message d’erreur | Variante 412 × 915 (1080 × 2400), page défilée de 120 px. |
| B3_solution_412x915 | `B3_solution_412x915.mp4` | 6,167 s | 1080 × 2400 | Solution (vue 412 × 915) : Fxd5, réponse automatique Txd5 (la Lune oblige la tour à prendre), Te8 mat, le roi noir bascule ; le texte de la solution apparaît. | 1,267 s Fxd5 · 1,8 s Txd5 · 3,167 s Te8# · 3,167 s mat · 3,167 s le roi bascule | Seulement en 412 × 915 (1080 × 2400) : en 432 × 768, au mat, la page saute jusqu’au texte de la solution (bouton « Problème suivant » qui prend le focus) et le roi qui bascule n’est plus à l’écran. Txd5 est la réponse automatique du problème. |
| C1_accueil | `C1_accueil.mp4` | 7,333 s | 1080 × 1920 | Accueil neuf (aucun stockage, graine 1) : on touche le pion e2, on joue e4 ; l’échiquier passe en plein écran, l’Oracle répond ; un deuxième coup et sa réponse. | 2,4 s e4 · 2,4 s premier coup : l’échiquier passe en plein écran · 3,9 s Cc6 · 3,9 s réponse de l’Oracle (Cc6) · 5,367 s Cf3 · 6,133 s Cf6 · 6,133 s réponse de l’Oracle (Cf6) | Accueil neuf (aucun stockage), hasard semé (graine indiquée). L’Oracle est la vraie IA du site (Worker du navigateur, hasard semé) ; son temps de calcul est coupé, son temps de « réflexion » affiché est filmé. |
| C2_sort_accueil | `C2_sort_accueil.mp4` | 6,433 s | 1080 × 1920 | Sur l’accueil : carte Faille touchée, bulle de règle, « Lancer ce sort », rangée choisie, effet 3D complet. | 0,5 s bulle de règle · 2,7 s choix de la rangée · 3,6 s sort : Faille · 3,6 s Faille sur la rangée de d5 · 4,933 s fin de l’effet | Suite directe de C1. Faille posée sur la 5e rangée. |
| C2_sort_accueil_gros_plan | `C2_sort_accueil_gros_plan.mp4` | 6,233 s | 1728 × 3072 | Gros plan (densité 4) de C2 : le même accueil rejoué (même graine), la Faille filmée de la carte touchée à la fin de l’effet. | 0,3 s bulle de règle · 2,5 s choix de la rangée · 3,4 s sort : Faille · 3,4 s Faille sur la rangée de d5 · 4,733 s fin de l’effet | L’accueil de C1-C2 rejoué à l’identique hors champ (même graine, mêmes coups), filmé à densité 4 à partir du toucher de la carte Faille. |
| C3_glace | `C3_glace.mp4` | 5 s | 1080 × 1920 | Ère glaciaire lancée (partie entre amis) : carte touchée, bulle, « Lancer ce sort », annonce du Présage ; puis Fe2. | 2,1 s sort : Ère glaciaire · 2,1 s annonce de l’Ère glaciaire · 4,2 s Fe2 | Partie entre amis (les problèmes n’ont pas les effets 3D). L’Ère glaciaire est un Présage : ce rush montre l’annonce ; l’arrivée est dans C3b_glace_arrivee. |
| C3b_glace_arrivee | `C3b_glace_arrivee.mp4` | 3,4 s | 1080 × 1920 | Suite : les Noirs jouent, l’Ère glaciaire arrive au début du tour des Blancs : tous les pions sont gelés. | 0,4 s Cge7 · 0,4 s l’Ère glaciaire arrive · 0,4 s pions gelés | En plus de la liste : la suite de C3, l’Ère glaciaire arrive au début du tour des Blancs (cercle runique, pions gelés). |
| C4_maree | `C4_maree.mp4` | 6,1 s | 1080 × 1920 | Grande Marée lancée (partie entre amis) : carte touchée, bulle, « Lancer ce sort » ; tous les pions qui le peuvent avancent d’une case, des deux côtés. | 2,1 s sort : Grande Marée · 2,1 s la marée monte · 5,3 s fin de l’effet | Partie entre amis (même partie que C5 et C3). La Grande Marée remplace le coup : c’est ensuite aux Noirs. |
| C5_mur | `C5_mur.mp4` | 6,3 s | 1080 × 1920 | Mur de glace lancé (partie entre amis) : carte touchée, bulle, « Lancer ce sort », case d4 choisie, effet 3D ; puis 2.Cf3. | 2,8 s sort : Mur de glace · 2,8 s mur de glace en d4 · 3,667 s fin de l’effet · 5,3 s Cf3 | Partie entre amis (1.e4 e5 joués hors champ). Mur de glace posé en d4, puis 2.Cf3. |
| C6_mat | `C6_mat.mp4` | 5,767 s | 1080 × 1920 | Mat du berger dans une partie entre amis : 4.Dxf7#, le roi noir bascule avec le coup de grâce (gerbe 3D), carte de fin. | 1,267 s Dxf7# · 1,267 s mat · 1,267 s le roi bascule · 5,767 s fin | Mat du berger dans une partie entre amis (1.e4 e5 2.Fc4 Cc6 3.Dh5 Cf6 joués hors champ, Noirs pilotés par script). Hors champ aussi, une carte touchée puis « Annuler » : le site ne prépare sa scène 3D qu’à la première intention de jouer une carte, et sans elle le mat n’a pas de coup de grâce (la chute du roi seule). Fin : carte « Victoire. Échec et mat. ». |
| C7_defi_ami | `C7_defi_ami.mp4` | 6,433 s | 1080 × 1920 | Page Jouer : porte « Défier un ami », défilement jusqu’au formulaire, « Créer le lien », écran « Invitez votre adversaire » avec le lien. | 1 s porte Défier un ami · 3,4 s Créer le lien · 3,433 s lien créé | Le site local est servi sous https://chess-powers.com (interception dans le navigateur de capture, rien n’est envoyé à la production), pour que le lien d’invitation affiché soit celui de la production ; le code de partie du lien est local (lien mort). Les premières secondes montrent aussi, en bas, la porte « Partie amicale · Ouverte à tous » de la page /jouer : à couper si elle tombe sous l’interdit « Affronter un humain » (C7b_defi_ami_formulaire ne la montre pas). **Alertes** : « Partie amicale » à 0 s. |
| C7b_defi_ami_formulaire | `C7b_defi_ami_formulaire.mp4` | 5,833 s | 1080 × 1920 | Formulaire « Défier un ami » (sans la liste des portes de /jouer) : défilement, « Créer le lien », écran « Invitez votre adversaire » avec le lien. | 2,8 s Créer le lien · 2,833 s lien créé | En plus de la liste : la même création de lien à partir du formulaire (/jouer?mode=invite, page défilée), sans la liste des portes ni « Partie amicale ». Site servi sous https://chess-powers.com comme C7. |

## Images fixes (D2, D3)

PNG en pixels de l’appareil, prises pendant les rushes (même horloge) :

- `D2_ecran_choix_cartes.png` : écran de choix des cartes (A1, à 0,9 s), 1080 × 1920
- `D3_deflagration_active.png` : la Déflagration arrive : plateau teinté, cercle runique (A3)
- `D3_deflagration_annoncee.png` : Déflagration annoncée : carte et bandeau « Vous annoncez Déflagration » (A2, 0,7 s après « Lancer ce sort »)
- `D3_faille.png` : Faille : plateau incliné, éclair le long de la 5e rangée, onde de choc (C2, 1,1 s après le choix de la rangée)
- `D3_mur_de_glace.png` : Mur de glace : cristaux en d4 sur le plateau incliné, bandeau « Sort lancé » (C5)

## Cartes (D1)

`D1/` : pour chacun des 8 Pouvoirs, `<id>_carte.png` (la carte de la page /cartes, densité 8, fond
transparent, avec son ombre), `<id>_embleme.png` (l’emblème seul, blanc avec la lueur de la carte, fond transparent) et
`<id>_embleme.svg` (le SVG du jeu, blanc, sans la lueur). Textes exacts relevés dans la page : `D_cartes.json`.

| Id | Nom | Accroche | Arrivée | Votre coup | Durée | Rareté |
| --- | --- | --- | --- | --- | --- | --- |
| hourglass | Sablier fou | Le temps s’emballe pour tout le monde. | Au prochain tour (annoncée) | Joué en plus | 6 coups (3 chacun) | Rare |
| truce | Trêve | Les armes se taisent. | Au prochain tour (annoncée) | Joué en plus | 3 coups (vous, lui, vous) | Commune |
| blood_moon | Lune de sang | Qui peut prendre, doit prendre. | Au prochain tour (annoncée) | Joué en plus | 3 coups (vous, lui, vous) | Épique |
| ice_age | Ère glaciaire | Le front se fige. | Au prochain tour (annoncée) | Joué en plus | 4 coups (2 chacun) | Rare |
| blast | Déflagration | Chaque prise est un sacrifice. | Au prochain tour (annoncée) | Joué en plus | 4 coups (2 chacun) | Épique |
| ice_wall | Mur de glace | Ici, plus personne ne passe. | Immédiate | Joué en plus | Jusqu’à la fin de la partie | Commune |
| rift | Faille | Le plateau se fend en deux. | Immédiate | Joué en plus | 4 coups (2 chacun) | Commune |
| tide | Grande Marée | La mer avance pour tout le monde. | Immédiate | Remplacé par la carte | Instantané | Rare |

## Sons (E)

`sons/` : WAV PCM 24 bits, mono, 48000 Hz. Gain général du jeu (0,55) compris. Bruit semé : un rendu parmi d’autres possibles du même son. 7 des 8 Pouvoirs partagent la signature générique (dans le jeu aussi) : seuls le grain du bruit et la graine diffèrent.

| Nom | Fichier | Durée | Crête | Description |
| --- | --- | --- | --- | --- |
| move | `sons/move.wav` | 0,19 s | -13,1 dBFS | Coup joué (sans prise ni échec) : claquement bref et note grave descendante. |
| capture | `sons/capture.wav` | 0,24 s | -13,5 dBFS | Prise : claquement plus lourd et note triangle grave. |
| check | `sons/check.wav` | 0,36 s | -17,6 dBFS | Échec : deux notes aiguës (880 puis 1 320 Hz). |
| start | `sons/start.wav` | 0,61 s | -19,8 dBFS | Début de partie (mains révélées après le choix des cartes, partie de l’accueil qui commence) : arpège do-mi-sol montant. |
| end | `sons/end.wav` | 0,929 s | -19,2 dBFS | Fin de partie (mat, abandon, temps écoulé ; problème résolu par un mat) : arpège descendant sol-mi-do-sol. |
| notify | `sons/notify.wav` | 0,39 s | -19,3 dBFS | Notification (l’adversaire a choisi ses cartes, réaction envoyée par l’adversaire, leçon réussie) : deux notes cristallines. |
| low | `sons/low.wav` | 0,15 s | -30,4 dBFS | Moins de 10 s à la pendule de la partie ou au compte à rebours du choix des cartes : bip court. |
| select | `sons/select.wav` | 0,22 s | -23,9 dBFS | Sélection : carte choisie au tirage, « Lancer ce sort », case visée par un sort, carte jouée en problème (glissando montant). |
| error | `sons/error.wav` | 0,279 s | -29 dBFS | Refus : coup illégal ou pas le meilleur coup en problème, carte impossible (bourdon en dents de scie). |
| carte_hourglass | `sons/carte_hourglass.wav` | 1,35 s | -18,6 dBFS | Carte Sablier fou lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_truce | `sons/carte_truce.wav` | 1,35 s | -17,3 dBFS | Carte Trêve lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_blood_moon | `sons/carte_blood_moon.wav` | 1,35 s | -17,3 dBFS | Carte Lune de sang lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_ice_age | `sons/carte_ice_age.wav` | 1,35 s | -16,6 dBFS | Carte Ère glaciaire lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_blast | `sons/carte_blast.wav` | 1,35 s | -17,4 dBFS | Carte Déflagration lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_ice_wall | `sons/carte_ice_wall.wav` | 1,67 s | -17,4 dBFS | Carte Mur de glace lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature « glace » (carillon aigu et crissement). |
| carte_rift | `sons/carte_rift.wav` | 1,35 s | -18 dBFS | Carte Faille lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |
| carte_tide | `sons/carte_tide.wav` | 1,35 s | -17,5 dBFS | Carte Grande Marée lancée : nappe scintillante (bruit filtré montant, arpège la-do#-mi-la) puis, à 0,85 s, signature générique (glissando triangle et éclat). |

## Écarts avec la liste demandée

- A1 et A2-A3 sont deux parties : A1 en 10 + 0 (pour avoir les huit Pouvoirs), A2-A3 sans limite de temps (une pendule
  du serveur, en temps réel, sauterait pendant une capture plus lente que le temps réel).
- A4 et B3 n’existent qu’en 412 × 915 (voir leurs limites) ; B1 et B2 existent dans les deux vues.
- C3, C4, C5 sont filmés dans une partie entre amis et non dans des problèmes : les problèmes n’ont pas les effets 3D.
  C3b_glace_arrivee est en plus (arrivée de l’Ère glaciaire).
- Le hasard du navigateur (Math.random de la page et du Worker de l’IA) est semé, pour que chaque rush se refasse à
  l’identique ; sur le site, il ne l’est pas.

## Ce qui n’a pas été vérifié

- Rien n’a été filmé sur chess-powers.com : c’est le client construit depuis ce dépôt (src/ identique au commit f7c6ebd,
  celui du commit « Production : déployer f7c6ebd »), servi en local. Le site en ligne n’a pas été comparé.
- Rendu WebGL logiciel (SwiftShader) : les effets 3D sont ceux du site, mais un vrai téléphone peut réduire leur
  qualité selon sa puissance (réglage automatique du site).
- Le contrôle des interdits est automatique (texte visible relevé toutes les 0,5 s) plus quelques images regardées par
  rush ; chaque image n’a pas été regardée.
