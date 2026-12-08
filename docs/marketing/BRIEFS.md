# Briefs de production : vidéos et infographie

*8 décembre 2026. Ces briefs découlent de la stratégie (`docs/marketing/STRATEGIE.md`) et intègrent les corrections de sa critique. Ils servent de commande au montage (Fable 5.2) et de référence pour les vidéos suivantes.*

## Règles communes (non négociables)

1. **Aucune image du jeu n'est fabriquée.**
   - L'échiquier, les pièces, les cartes et les effets viennent uniquement des rushes capturés sur le vrai client (`marketing/rushes/`, voir `marketing/rushes/INDEX.md`), recapturables avec `marketing/outils/capture-rushes.mjs`.
   - Si un rush manque ou ne convient pas, le monteur s'arrête et le signale. Il ne le recrée jamais.
   - Le montage n'ajoute que des cartons de texte, des ronds de toucher (aux positions notées dans le `.json` du rush), des zooms, des coupes, des ralentis ou accélérés (×1,5 au plus pour le jeu), un rembobinage, des transitions, un flou de fond et le carton final.
   - L'ASA a sanctionné King et Scopely le 4 novembre 2026, et la mention « not actual gameplay » ne suffit pas.
2. **Son : uniquement les sons du jeu.** Ce sont les WAV de `marketing/rushes/sons/`, synthétisés par le code du site, donc un son original. Ils sont placés aux instants notés dans les `.json` des rushes, puis éventuellement renforcés (par exemple une explosion doublée et plus forte au plan d'ouverture).
   - Pas de musique importée : une piste « libre de droits » peut être signalée et bloquer la promotion TikTok.
   - Le fondateur pourra ajouter un titre de la Commercial Music Library dans TikTok, en organique seulement.
3. **Pas de voix de synthèse, pas d'image réaliste générée.**
4. **Texte.**
   - Au plus 8 mots par carton, affiché au moins 1 s, en français correct.
   - Police grasse et très contrastée (Inter Black ou Extra Bold, avec contour ou ombre). Cinzel, la police des titres du site, est réservée au nom « Spellmate » et aux titres.
   - Zone sûre TikTok : texte entre x = 120 et 960 px, et entre y = 250 et 1250 px, sur 1080 × 1920. Rien d'important dans la colonne de droite (boutons) ni dans le bas (légende).
5. **Ouverture.**
   - L'action est visible dès l'image 0 : on ouvre sur la fin (« cold open »).
   - Ni logo ni écran de chargement en ouverture.
   - L'accroche est lisible dans les 2 premières secondes.
6. **Fin.**
   - « chess-powers.com » en très gros, visible **au moins 3 s**, avec la signature « Gratuit · sans compte · dans le navigateur ».
   - La dernière image se raccorde à la première, pour que la vidéo boucle.
7. **Interdits à l'écran :**
   - la boutique ;
   - le bouton « Affronter un humain » ;
   - une ancienne carte Duel (Foudre, Résurrection, Permutation…) ;
   - un faux salon plein ;
   - « des milliers de joueurs » ;
   - tout chiffre inventé ;
   - chess.com ou toute autre marque.
8. **Format de sortie.**
   - 1080 × 1920, 30 i/s.
   - MP4 H.264 High en yuv420p, AAC 48 kHz à 192 kb/s, `+faststart`.
   - Qualité constante (crf 18, 10 Mb/s au plus), sans dépasser 20 Mo par vidéo. Les plans de jeu, peu chargés, sortent entre 2 et 5 Mb/s sans perte visible.
   - Une image de couverture 1080 × 1920 (PNG) par vidéo, avec l'accroche.
9. **Outils disponibles.** ffmpeg 6.1, sans le filtre `drawtext` : le texte et les graphismes se composent en HTML, sont rendus par Playwright (Chromium) en images transparentes, puis superposés par ffmpeg. Les polices Inter et Cinzel sont dans `node_modules/@fontsource*`.

## A · « Échecs : chaque prise fait exploser ta pièce. »

**Usage.** Organique le 16 décembre, puis TikTok Promote du 11 au 15 janvier. C'est la vidéo « mascotte » : la Déflagration joue le rôle du canard de Duck Chess.
**Durée.** Environ 19 s, plus une version de 12 s (plans 1, 3, 4 et 7).

**Rushes à utiliser :** `A1_choix_cartes`, `A2_lancement`, `A3_explosion_f3` (et sa version gros plan), `A4_prenez_petit`.

**Partie filmée.** C'est une vraie partie « Défier un ami ».
- Les Blancs ont choisi Déflagration, Trêve et Faille.
- Coups : 1.e4 e5 2.Cf3 Cc6, puis 3. Déflagration lancée, Fc4.
- Ensuite 3...Df6 4.Cc3, et la Déflagration est active.
- Enfin 4...Dxf3 : la dame noire et le cavalier blanc explosent.

| Temps | Image | Texte | Son |
|---|---|---|---|
| 0,0 → 1,5 s | Explosion en f3 (gros plan, léger zoom avant) | « Échecs : chaque prise fait exploser ta pièce. » | Explosion du jeu, forte |
| 1,5 → 2,0 s | Rembobinage rapide jusqu'au 3e coup des Blancs | — | Bref effet de rembobinage, tiré des sons du jeu, ou silence |
| 2,0 → 5,0 s | Le toucher sur la carte Déflagration, la bulle de règle, « Lancer ce sort », puis 3.Fc4 | « Je lance Déflagration. » puis « Toute prise devient un sacrifice. » | Sélection, son de la carte |
| 5,0 → 9,0 s | 3...Df6 et 4.Cc3 (×1,5), puis 4...Dxf3 à vitesse normale | « Il prend avec sa dame… » puis « …adieu la dame. » | Déplacements, explosion |
| 9,0 → 12,0 s | Problème « Prenez petit » : exd5, le pion et le cavalier disparaissent | « Moi, je prends avec un pion. » | Explosion |
| 12,0 → 15,0 s | Écran de choix des cartes, trois touchers | « Tu choisis 3 pouvoirs. » puis « Ton adversaire les voit. » | Trois sélections |
| 15,0 → 19,0 s | Carton final sur l'échiquier flouté | « Gratuit · sans compte · dans le navigateur », puis « chess-powers.com » en très gros (≥ 3 s) | Retombée de l'explosion |

**Légende (TikTok).** Sous Déflagration, chaque prise coûte la pièce qui prend. Toi, tu aurais pris avec quoi ? Gratuit, sans compte, lien en bio. #echecs #chess #chesstok #jeudesociete

## A-pote · même vidéo, autre accroche

**Usage.** Organique le 19 décembre, puis TikTok Promote du 11 au 15 janvier, contre A. C'est l'accroche pensée pour la cible 1 : des adultes qui ne jouent pas en club.
**Montage.** Identique à A, sauf les 2 premières secondes :

| Temps | Image | Texte |
|---|---|---|
| 0,0 → 1,5 s | Explosion en f3 (identique à A) | « Tu perds toujours contre ton pote ? » |
| 1,5 → 2,0 s | Rembobinage | « Change les règles. » |

**Légende.** Tu perds toujours contre ton pote aux échecs ? Ajoute des pouvoirs. Gratuit, sans compte, lien en bio. #echecs #chess #chesstok #jeuxentreamis

## B · « Qui peut prendre DOIT prendre. » (défi « trouve le mat »)

**Usage.** Organique le 18 décembre et sur Discord. Ce n'est **pas** une candidate à la pub : elle est en notation et s'adresse aux joueurs.
**Durée.** Environ 18 s, plus une version de 12 s.

**Rushes à utiliser :** `B1_position`, `B2_refus_txa7`, `B3_solution`.

**Le problème filmé.** C'est le vrai problème « La Lune retournée » (`/problemes/carte-lune`).
- Position : Blancs Ta1, Te1, Rg1, Fb3, pions f2, g2, h2 ; Noirs Td8, Rg8, pions a7, d5, f7, g7, h7.
- La Lune de sang, lancée par les Noirs, est active.

| Temps | Image | Texte | Son |
|---|---|---|---|
| 0,0 → 1,5 s | La position, en plan serré | « Qui peut prendre DOIT prendre. » | Son de la Lune de sang |
| 1,5 → 3,0 s | Même position | « Mat en 2. Trouve. » | — |
| 3,0 → 5,0 s | Même position, compte à rebours 3, 2, 1 en gros (graphisme du montage) | « Indice : toi aussi, tu dois prendre. » | Son « low » du jeu à chaque chiffre |
| 5,0 → 7,0 s | Tentative Txa7 et refus réel du site (clignotement, message) | « Txa7 ? Raté. » | Son d'erreur du jeu |
| 7,0 → 9,0 s | Fxd5 | « Fxd5 ! » | Prise |
| 9,0 → 11,0 s | Réponse automatique Txd5 | « Sa propre Lune l'oblige à prendre… » | Prise |
| 11,0 → 13,5 s | Te8, mat, le roi bascule | « …Te8, mat. » | Mat |
| 13,5 → 15,0 s | Plan fixe sur le roi couché | « Son propre sort l'a perdu. » | Résonance |
| 15,0 → 18,0 s | Carton final | « Un nouveau problème chaque jour. Gratuit. », puis « chess-powers.com » en très gros (≥ 3 s) | Clic discret |

**Légende.** Tu avais trouvé avant la fin du compte à rebours ? Réponds en commentaire, sans spoiler. Problèmes gratuits, lien en bio. #echecs #chesspuzzle #chess #chesstok

## C · « Ce site est une partie d'échecs. » (démo zéro clic)

**Usage.** Organique le 20 décembre. Elle pourra servir à un second test payant, si le premier valide l'entonnoir.
**Durée.** Environ 25 s, plus une version de 15 s (plans 1, 3, 4, 6 et 8).

**Rushes à utiliser :** `C1_accueil`, `C2_sort_accueil` (et son gros plan), `C3_glace`, `C4_maree`, `C5_mur`, `C6_mat`, `C7_defi_ami`.

| Temps | Image | Texte | Son |
|---|---|---|---|
| 0,0 → 2,0 s | L'accueil : un toucher sur un pion, le coup est joué | « Ce site est une partie d'échecs. » | Déplacement |
| 2,0 → 5,0 s | Deux coups contre l'Oracle (×1,5 au plus) | « Pas de compte. Pas d'appli. » puis « Tu touches, tu joues. » | Déplacements |
| 5,0 → 8,0 s | Toucher sur une carte de la main, bulle de règle, « Lancer ce sort » | « Et tu as 3 pouvoirs. » | Sélection |
| 8,0 → 11,0 s | L'effet complet de la carte (la Faille si possible) | Règle de la carte filmée, 8 mots au plus (Faille : « Une rangée devient un gouffre. ») | Son de la carte |
| 11,0 → 14,0 s | Trois plans d'une seconde, dans l'ordre de la partie filmée : Mur de glace, Grande Marée, Ère glaciaire | « Case murée. Pour toujours. » / « Les pions avancent d'une case. » / « Pions gelés. Des deux côtés. » | Les trois sons des cartes |
| 14,0 → 17,0 s | Un mat, le roi bascule | « L'Oracle a 3 niveaux. Bon courage. » | Mat |
| 17,0 → 21,0 s | /jouer → « Défier un ami » → « Créer le lien » → lien créé | « Ou défie ton pote avec un simple lien. » | Clic |
| 21,0 → 25,0 s | Carton final | « chess-powers.com » en très gros, et dessous « Gratuit · mobile et ordinateur » (≥ 3 s). La dernière image reprend l'accueil du plan 1. | Son de la carte |

La Grande Marée fait avancer d'une case, si elle est libre, les pions des deux camps qui sont sur leurs 2e à 5e rangées (texte de /cartes). Sur le plan filmé, 12 pions sur 16 avancent : le carton dit donc « Les pions avancent d'une case. », pas « Tous les pions ».

**Légende.** Pas de compte, pas d'appli : l'accueil est déjà une partie. Tu lances quel pouvoir en premier ? Lien en bio. #echecs #chess #chesstok #jeuxvideo

## C-Noël · même vidéo, accroche de saison

**Usage.** Organique le 22 décembre seulement.
**Montage.** Identique à C, avec un plan 1 de 0 à 2 s : « Ton oncle te bat à chaque Noël ? » (0 → 1,2 s) puis « Cette année, tu as des sorts. » (1,2 → 2,4 s). Le reste du montage glisse de 0,4 s.
**Légende.** Cette année au réveillon, c'est toi qui choisis les règles. Gratuit, sans compte, sur le téléphone. #echecs #noel #chess #jeuxenfamille

## D · Infographie « Les échecs, avec 8 pouvoirs. »

**Usage.** Instagram (fil et carrousel), Facebook, LinkedIn, Discord, pièce jointe aux e-mails des clubs, kit créateurs. Elle répond en 10 secondes à « c'est quoi ? », et sert de carte des règles pour les créateurs (pour éviter l'« effet Hikaru »).

**Matière.**
- Les 8 cartes (`D1_*`) avec leurs textes exacts (`D_cartes.json`).
- L'écran de choix des cartes (`D2`).
- Des échiquiers pendant un sort (`D3_*`).
- Uniquement de vraies captures. Les pictogrammes et les fonds peuvent être dessinés, à condition de rester stylisés.

**Composition (1080 × 1350)** : fond sombre, couleurs propres à chaque carte, comme dans le jeu.

| Zone | y | Contenu |
|---|---|---|
| 1 | 0 → 190 | Titre « Les échecs, avec 8 pouvoirs. » ; dessous, en petit : « Spellmate · chess-powers.com » |
| 2 | 190 → 400 | Trois étapes avec pictogrammes : « Choisis 3 cartes sur 8 » · « Ton adversaire les voit » · « Une carte par tour, avant ton coup » |
| 3 | 400 → 1120 | Grille de 2 colonnes et 4 lignes, une case par pouvoir : carte capturée, nom, règle courte, pastille de famille, durée telle qu'affichée par le site |
| 4 | 1120 → 1220 | Bandeau très contrasté : « Chaque pouvoir touche les DEUX camps. » |
| 5 | 1220 → 1350 | « Gratuit · sans compte · sans installation · mobile et ordinateur », et en gros « chess-powers.com » |

Règles courtes proposées. Elles sont à vérifier contre les textes du site : une règle fausse est pire qu'une règle longue.

| Carte | Famille | Règle courte |
|---|---|---|
| Sablier fou | Climat (annoncé un tour avant) | « Les deux pendules filent 2× plus vite », avec la mention « entre humains, avec pendule » |
| Trêve | Climat | « Aucune prise, sauf pour parer un échec » |
| Lune de sang | Climat | « Qui peut prendre doit prendre » |
| Ère glaciaire | Climat | « Tous les pions sont gelés » |
| Déflagration | Climat | « Toute prise détruit aussi le preneur », avec la mention « un roi prend normalement » |
| Mur de glace | Terrain | « Une case bloquée jusqu'à la fin » |
| Faille | Terrain | « Une rangée devient un gouffre » |
| Grande Marée | Événement | « Les pions des deux camps avancent d'une case », avec la mention « de la 2e à la 5e rangée · remplace ton coup » |

**Déclinaisons :**
- 1080 × 1920 pour les stories ;
- version **anglaise** 1080 × 1350 pour Reddit : *Chess, with 8 powers*, avec les noms *Mad Hourglass, Truce, Blood Moon, Ice Age, Detonation, Ice Wall, Rift, Great Tide* et la mention « Site in French for now » ;
- version **animée** de 15 s en 9:16 : chaque zone apparaît en 1 à 2 s, chaque pouvoir avec son son du jeu, et le carton final reste au moins 3 s.

**Contrôle avant publication :**
- l'image se lit sur un écran de téléphone sans zoomer (28 px au moins) ;
- chaque règle correspond au texte de /cartes ;
- aucune carte Duel n'apparaît.

**Légende.** Tu choisis 3 pouvoirs sur 8, ton adversaire les voit, et chacun change la règle pour les deux camps. Lequel tu bannirais ? Gratuit, sans compte : chess-powers.com #echecs #chess #jeudesociete #variantes

## Ajustements après la capture (8 décembre)

Les rushes existent (`marketing/rushes/INDEX.md`). Ils diffèrent du plan sur quelques points ; ces ajustements priment sur les tableaux ci-dessus.

- **Son d'explosion.** Le jeu n'a pas de son d'explosion propre : à la prise sous Déflagration, il joue `capture`. Pour le plan d'ouverture de A, ce son est « renforcé » : doublé, plus grave, plus fort. Il reste le son du jeu.
- **Sons des cartes.** Sept Pouvoirs sur huit partagent la même signature dans le jeu. Seul le Mur de glace a un son propre. « Son de la carte » veut dire `sons/carte_<id>.wav`.
- **A, plan « Prenez petit ».**
  - Le rush n'existe qu'en 412 × 915 (`A4_prenez_petit_412x915`, 1080 × 2400). On le recadre en 9:16 sur l'échiquier.
  - En 432 × 768, le site fait sauter la page au moment de la résolution : le bouton « Problème suivant » prend le focus.
- **B.** On prend les trois rushes en 412 × 915 (`B1_position_412x915`, `B2_refus_txa7_412x915`, `B3_solution_412x915`). Ils ont le même cadrage, recadré en 9:16.
- **C, plan des trois effets.**
  - Ère glaciaire : `C3b_glace_arrivee`, où les pions gèlent (`C3_glace` ne montre que l'annonce).
  - Grande Marée : `C4_maree`, de 2,1 à 5,3 s.
  - Mur de glace : `C5_mur`, de 2,8 à 3,7 s.
- **C, plan du mat.**
  - `C6_mat` est un mat du berger dans une partie entre amis. L'en-tête affiche l'adversaire « Hugo · Invité », et non l'Oracle.
  - Le carton devient donc « Le coup du berger marche encore. » au lieu de « L'Oracle a 3 niveaux. Bon courage. ».
  - On coupe avant le panneau de fin de partie, qui parle de « débloquer des skins ».
- **C, plan « Défier un ami ».** On prend `C7b_defi_ami_formulaire`. `C7_defi_ami` montre deux secondes la porte « Partie amicale · Ouverte à tous » (partie contre un inconnu).
- **Grande Marée (D).** Le texte exact de /cartes parle des pions « sur leurs 2e à 5e rangées » ; la règle courte du tableau D est corrigée en conséquence.

## Gabarit de montage (pour les vidéos suivantes)

C'est un outil réutilisable, sous `marketing/montage/`. Il décrit une vidéo par un fichier de montage (rushes avec entrée, sortie, vitesse et zoom ; cartons ; ronds de toucher ; sons) et la rend en une commande, dans le style de A, B et C : mêmes polices, cartons, carton final et boucle. Un exemple documenté par vidéo livrée sert de modèle. Les 14 sujets du calendrier éditorial (`STRATEGIE.md` § 4) doivent pouvoir se produire ainsi à partir de nouveaux rushes.
