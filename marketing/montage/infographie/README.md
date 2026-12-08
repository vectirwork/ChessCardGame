# Infographie D : « Les échecs, avec 8 pouvoirs. »

Source reproductible de l'infographie (brief D de `docs/marketing/BRIEFS.md`).

```
node marketing/montage/infographie/rendre.mjs            # tout (≈ 1 min 30)
node marketing/montage/infographie/rendre.mjs fr en      # seulement certaines variantes : fr, story, en, animee
```

Sorties, dans `marketing/livrables/` :

| Fichier | Format |
| --- | --- |
| `D_infographie_fr.png` | 1080 × 1350, français |
| `D_infographie_story.png` | 1080 × 1920, contenu entre y 250 et y 1500 |
| `D_infographie_en.png` | 1080 × 1350, anglais (les cartes capturées restent en français, le nom anglais est en légende) |
| `D_infographie_animee.mp4` | 1080 × 1920, 15 s, 30 i/s, sons du jeu |
| `D_infographie_animee_couverture.png` | 1080 × 1920, image de la vidéo à 1 s |

## Fichiers

- `contenu.mjs` : tous les textes (règles courtes, traductions, étapes, bandeau) et la chronologie de la version animée.
- `gabarit.html`, `style.css`, `composition.js` : la page. `composition.js` la construit à partir de `window.DONNEES` ;
  pour la version animée, `regler(t)` pose l'état de l'image à l'instant `t` (aucune animation CSS : rendu identique à chaque fois).
- `rendre.mjs` : lit `marketing/rushes/D_cartes.json`, rend avec Playwright, contrôle, encode avec ffmpeg.

## Règles tenues par le script

- **Matière** : uniquement les vraies captures de `marketing/rushes/` (cartes `D1/<id>_carte.png`, plateaux `D3_faille.png` et
  `D3_mur_de_glace.png`). Les pictogrammes des trois étapes sont dessinés et stylisés ; aucun échiquier ni carte n'est redessiné.
- **Textes du site** : nom, durée (champ `duree`), famille (au singulier) et restriction (`restriction`) viennent de
  `D_cartes.json`. Les règles courtes de `contenu.mjs` résument le champ `regle` : à relire si le texte de /cartes change.
- **Contrôles** à chaque rendu (le script sort en erreur s'ils échouent) : aucun texte sous 28 px, aucun texte qui déborde de sa
  case, tout dans la zone utile (story : y 250 à 1500 ; animée : x 120 à 960, y 250 à 1250).
- **Légende des familles** : « Climat · au prochain tour », « Terrain · immédiat », « Événement · remplace le coup ». Ce sont les
  étiquettes imprimées sur les cartes ; le script s'arrête si elles ne correspondent plus à `D_cartes.json`. La version animée,
  plus étroite, n'affiche que la ligne des Climats, et la Grande Marée y garde sa mention « Remplace ton coup ».
- **Chronologie** de la version animée (`CHRONO`) : titre 0 à 1,25 s ; étapes à 1,45, 1,8 et 2,15 s, tenues jusqu'à 3,65 s ;
  grille de 3,85 à 5,6 s (un pouvoir toutes les 0,25 s), entière jusqu'à 9,7 s ; bandeau de 9,9 à 11,45 s ; carton final de 11,6 à 14,8 s.
- **Son** de la version animée : uniquement les WAV de `marketing/rushes/sons/` (`start`, `select`, `carte_<id>`, `notify`,
  `end`), aux instants de `CHRONO` ; sonie ramenée à -14 LUFS (loudnorm en deux passes, crête vraie ≤ -1,5 dBTP). Dans
  `carte_<id>.wav`, l'éclat arrive à 0,85 s : le début de la nappe est coupé (0,45 s) et le son part 0,4 s avant sa case
  (`SON_CARTE`), pour que l'éclat tombe sur l'apparition.
- **Carton final** : même dessin que celui du gabarit vidéo (`marketing/montage/lib/calques.mjs`) ; si ce dernier change,
  reporter le changement dans `style.css` (bloc « Carton final »).

Fichiers de travail : `marketing/montage/.cache/infographie/` (ignoré par git).
