# Gabarit de montage Spellmate

Un outil pour monter les vidéos verticales de Spellmate (TikTok, Reels, Shorts) à partir des rushes du vrai jeu.
Une vidéo est décrite par un fichier JSON, et une commande la rend :

```
node marketing/montage/rendre.mjs marketing/montage/videos/<nom>.json
```

La commande écrit `marketing/livrables/<nom>.mp4` et `marketing/livrables/<nom>_couverture.png`.

Le gabarit applique les règles de `docs/marketing/BRIEFS.md` : il refuse un montage qui en viole une quand il peut le
vérifier (voir « Ce que le gabarit contrôle »). Le reste se contrôle à l'œil (voir « Avant de livrer »).

## Ce que fait le gabarit, et ce qu'il ne fait pas

- **Il ne dessine jamais le jeu.** L'échiquier, les pièces, les cartes et les effets viennent des rushes de
  `marketing/rushes/`, filmés sur le vrai client par `marketing/outils/capture-rushes.mjs`.
- Il coupe, change la vitesse (×1,5 au plus), rembobine, gèle, recadre et zoome (cadre fixe ou animé).
- Il ajoute des cartons de texte, des ronds de toucher, un compte à rebours, un fondu entre deux plans et le carton
  final sur fond flouté. Rien d'autre : la règle 1 du brief donne une liste fermée. Une secousse du cadre, par
  exemple, simulerait un choc que le jeu ne produit pas : le gabarit n'en fait pas.
- Le son vient uniquement des WAV du jeu (`marketing/rushes/sons/`). Ni musique ni voix.

Si un plan manque dans les rushes, on ne le recrée pas : on le recapture, ou on adapte le montage et on le signale.

## Commandes

| Commande | Effet |
|---|---|
| `node marketing/montage/rendre.mjs <montage.json>` | Rendu final dans `marketing/livrables/` (1 à 2 minutes pour 20 s). |
| `… --liste` | Affiche la ligne de temps (plans, cartons, ronds de toucher, sons) sans rien rendre. À lancer d'abord. |
| `… --essai` | Rendu rapide en 540 × 960 dans `marketing/montage/sortie/<nom>_essai.mp4`, sans couverture. |
| `… --extrait=A-B` | Ne garde que les secondes A à B, dans `sortie/`. Se combine avec `--essai`. |
| `… --controle` | Écrit en plus `sortie/<nom>_controle/` : de quoi regarder la vidéo sans la lire (voir plus bas). |

Les plans rendus sont gardés dans `marketing/montage/.cache/` : changer un carton ne refait pas les plans.
`.cache/` et `sortie/` sont ignorés par git et peuvent être supprimés à tout moment.

La machine de rendu a peu de processeurs : un seul rendu à la fois.

## Écrire un montage

Le plus simple est de copier un exemple de `videos/` :

| Fichier | Ce qu'il montre |
|---|---|
| `videos/A_deflagration.json` | Ouverture en gros plan ralenti avec zoom animé, rembobinage, coupes dans un même rush, accéléré ×1,25 et ×1,5, rush 1080 × 2400 recadré, explosion renforcée et niveaux relatifs des sons, carton final et boucle. |
| `videos/A_deflagration_12s.json` | La version courte : les mêmes plans, moins nombreux. |
| `videos/A-pote.json` | La même vidéo avec une autre accroche, en deux cartons. |

Méthode conseillée :

1. Lire `marketing/rushes/INDEX.md`, puis le `.json` de chaque rush utilisé : il donne les instants des coups, des
   touchers et des sons.
2. Regarder le rush (une planche contact suffit : `ffmpeg -i rush.mp4 -vf "fps=2,scale=216:-1,tile=8x3" planche.png`).
3. Écrire les plans, lancer `--liste` pour voir la ligne de temps, puis `--essai --controle`.
4. Regarder les planches et les images des cartons, corriger, puis faire le rendu final avec `--controle`.

### Vue d'ensemble du fichier

```json
{
  "nom": "A_deflagration",
  "titre": "pour mémoire",
  "legende": "pour mémoire : la légende de la publication",
  "plans": [],
  "cartons": [],
  "touches": [],
  "sons": [],
  "comptes": [],
  "final": {},
  "couverture": {}
}
```

`nom` donne le nom des fichiers livrés. `titre` et `legende` ne sont pas rendus. Seul `plans` est obligatoire, mais le
brief exige aussi un carton final et une couverture : le gabarit le rappelle s'ils manquent.

Toutes les durées sont en secondes. Toutes les positions à l'écran sont en pixels de la sortie 1080 × 1920, sauf
mention contraire. Les positions dans un rush sont en pixels de la vidéo du rush, comme dans son `.json`.

### Plans

Les plans se suivent dans l'ordre du tableau. Chaque plan est un morceau d'un rush.

| Clé | Défaut | Rôle |
|---|---|---|
| `id` | `plan1`, `plan2`… | Nom du plan, pour y accrocher des cartons et des sons. |
| `rush` | obligatoire | Nom du rush, sans extension (`A2_lancement`). |
| `entree`, `sortie` | tout le rush | Début et fin du morceau, en secondes du rush. |
| `vitesse` | 1 | 0,5 = ralenti deux fois ; 1,5 = accéléré. **Jamais plus de 1,5**, sauf rembobinage. |
| `rembobinage` | `false` | Lit le morceau à l'envers, de `sortie` vers `entree`. La vitesse est libre. Ni ronds de toucher ni sons du rush. |
| `picto` | `false` | `true` affiche un pictogramme ◀◀ pendant le plan. **Hors de la liste de la règle 1 du brief** : seulement avec l'accord écrit du fondateur, jamais dans une vidéo payante. Le gabarit avertit. |
| `gel` | aucun | `{ "debut": 0.5, "fin": 1 }` : image gelée avant et après le morceau, en secondes. |
| `cadre` | 9:16 centré le plus grand | Recadrage et zoom, voir ci-dessous. |
| `transition` | coupe | `{ "type": "fondu", "duree": 0.25 }` : fondu enchaîné avec le plan précédent. Les deux plans se chevauchent, la vidéo raccourcit d'autant. |
| `touches` | `"auto"` | `false` pour ne pas dessiner les ronds de toucher du rush. |
| `avanceTouches` | 0 | Avance des ronds de toucher du plan, en secondes (0,2 au plus). Pour un toucher qui fait disparaître ce qu'il touche (« Lancer ce sort » ferme la bulle) : avec 0,12, le rond se voit sur le bouton. |
| `sons` | `"auto"` | `false` pour ne pas reprendre les sons du rush. |
| `gainSons` | 0 | Gain en dB des sons repris du rush, avant le mixage. |
| `niveauSons` | selon le son | Niveau relatif des sons repris du rush, voir « Sons ». |
| `sonCarte` | déduit du rush | Identifiant de la carte (`blast`, `rift`…) si le son d'un sort ne peut pas être déduit. |

La durée d'un plan est `(sortie − entree) / vitesse`, plus les gels, arrondie à l'image.

**Le cadre** est un rectangle 9:16 dans le rush, donné par son centre et sa largeur :

```json
"cadre": { "cx": 540, "cy": 960, "largeur": 1080 }
```

- `largeur` vaut 1080 pour une image sans zoom. Plus petit, on zoome : `largeur` 540 grossit deux fois.
- `x` et `y` (coin haut gauche) peuvent remplacer `cx` et `cy`. Un rush 1080 × 2400 cadré en haut s'écrit
  `{ "y": 0, "largeur": 1080 }`.
- Le cadre doit rester dans le rush. Le gabarit refuse le montage sinon.
- Au-delà de ×1,6 sur les pixels du rush, le gabarit avertit que l'image sera douce. Pour un gros plan, préférer les
  rushes `_gros_plan` (1728 × 3072).

**Un cadre animé** va d'un rectangle à un autre pendant le plan :

```json
"cadre": {
  "depart": { "cx": 1120, "cy": 1415, "largeur": 800 },
  "arrivee": { "cx": 1120, "cy": 1415, "largeur": 640 },
  "courbe": "ralentie"
}
```

`courbe` vaut `lineaire`, `douce` (départ et arrivée amortis, par défaut) ou `ralentie` (arrivée amortie).

Le trajet peut être plus haut qu'un 9:16 du rush (descendre le long d'un rush 1080 × 2400, comme `refus_glisse` dans
`videos/B_lune.json`) : le gabarit travaille alors sur le rectangle qui englobe tout le trajet. Il refuse le rendu si
un cadre du trajet sort de ce rectangle, car le filtre étirerait les pixels du bord (des images que le rush ne
contient pas).

**Couper dans un rush** : faire plusieurs plans du même rush. Dans `A_deflagration.json`, `carte`, `lancer` et `fc4`
sont trois morceaux de `A2_lancement`.

### Vignette : l'échiquier réduit sur fond flouté

Option d'un plan (et de la couverture), sans effet sur les montages qui ne l'emploient pas. Quand l'échiquier remplit
toute la zone sûre (rushes 1080 × 2400 des problèmes), aucun carton ne tient sans masquer une pièce. La vignette
montre un rectangle du rush, net et réduit, posé sur le cadre du plan flouté et assombri : la place libérée au-dessus
reçoit l'accroche ou le compte à rebours. Ce n'est qu'un recadrage et un flou de fond : tous les pixels viennent du rush.

```json
{ "id": "position", "rush": "B1_position_412x915", "cadre": { "y": 200, "largeur": 1080 },
  "vignette": { "source": { "x": 48, "y": 273, "largeur": 984, "hauteur": 984 },
                "x": 150, "y": 462, "largeur": 780, "rayon": 28, "flou": 26, "voile": 0.45 } }
```

| Clé | Défaut | Rôle |
|---|---|---|
| `source` | obligatoire | Rectangle du rush montré net (`x`, `y`, `largeur`, `hauteur`, en pixels du rush). |
| `x`, `y`, `largeur` | centrée, taille de la source | Place de la vignette dans la sortie 1080 × 1920. |
| `rayon` | 0 | Coins arrondis, en pixels du rush (28 pour le cadre de l'échiquier des problèmes). |
| `flou`, `voile` | 26 et 0,45 | Flou du fond et assombrissement (0 à 1). Le fond est le `cadre` du plan, qui doit être fixe. |

Les ronds de toucher du plan suivent la vignette. Exemples : `videos/B_lune.json` et `videos/B_lune_12s.json`
(ouverture en vignette avec compte à rebours à côté d'un carton, puis plein cadre avec les cartons posés sur des
rangées vides de l'échiquier, un gel après chaque coup, et un plan serré final). Code : `lib/vignette.mjs`.

### Instants : trois façons de dater

Les cartons, les sons, les touchers ajoutés et les comptes à rebours se datent de trois façons :

| Écriture | Sens |
|---|---|
| `"debut": 12.5` | Seconde 12,5 de la vidéo finale. |
| `"plan": "prise", "debut": 0.8` | 0,8 s après le début du plan `prise`. |
| `"plan": "prise", "debutRush": 4.233` | L'instant 4,233 s du rush, où qu'il tombe après les coupes et la vitesse. |

La deuxième et la troisième écriture suivent le plan quand on le déplace : à préférer. Les clés sont `debut` et `fin`
(cartons), `t` (sons, touchers), avec leurs variantes `debutRush`, `finRush` et `tRush`. Le carton final s'appelle
`final` comme plan.

### Cartons

| Clé | Défaut | Rôle |
|---|---|---|
| `texte` | obligatoire | 8 mots au plus. `*mot*` met un mot en or. `\n` force un saut de ligne. |
| `debut`, `fin` | tout le plan, ou toute la vidéo | Voir « Instants ». Au moins 1 s à l'écran. Un carton s'arrête au plus tard quand le fondu du carton final commence : c'est cette fin réelle qui compte pour la seconde. |
| `style` | `carton` | Voir « Styles ». |
| `position` | `haut` | `haut` (y = 258), `centre`, `bas` (bas à y = 1242), ou `{ "y": 905 }`. Une capitale accentuée dépasse de la ligne : pour « Échecs », `{ "y": 268 }`. Avec `"ancre": "centre"` ou `"bas"`, `y` désigne le milieu ou le bas du carton. `x` déplace le centre (540 par défaut). |
| `taille` | celle du style | Corps du texte en pixels. |
| `largeur` | 820 | Largeur maximale du bloc, 820 au plus. |
| `entree` | `pop` | `pop`, `fondu` ou `aucune`. Un carton qui commence à 0 est toujours affiché dès l'image 0, sans animation. |
| `horsZone` | `false` | `true` pour accepter un carton hors de la zone sûre. À éviter. |

La typographie française est appliquée automatiquement : espace insécable avant `:`, espace fine insécable avant
`;`, `?` et `!`, espaces insécables dans les guillemets, apostrophe courbe. On écrit le texte normalement.

Le texte se replie tout seul sur plusieurs lignes équilibrées. Pour tenir sur une ligne, réduire `taille`.

### Styles

| Style | Police | Corps | Usage |
|---|---|---|---|
| `accroche` | Inter 900, contour nuit et ombre | 96 | L'accroche des deux premières secondes, la couverture. |
| `carton` | Inter 850, contour nuit et ombre | 72 | Tous les cartons courants. |
| `petit` | Inter 800, contour nuit et ombre | 54 | Une précision. À utiliser rarement. |
| `bandeau` | Inter 850 sur cartouche nuit opaque bordé d'or | 60 | Sur un fond chargé de texte (liste de cartes, page de règles), où un contour ne suffit pas. Il masque ce qu'il recouvre : ne pas le poser à cheval sur un bloc de l'interface. |
| `titre` | Cinzel 700, or | 84 | Réservé au nom « Spellmate » et aux titres. |

Couleurs : blanc `#ffffff`, or `#ffd257`, nuit `#0b0820`. Elles sont dans `lib/calques.mjs` (`COULEURS`, `STYLES`),
avec la feuille de style de tous les éléments.

Où poser un carton : jamais sur une pièce qui bouge, une explosion ou un effet de carte. Sur les rushes en
432 × 768, la bande y 258 → 400 recouvre la 8e rangée : elle est libre tant qu'aucune pièce n'en part.

### Ronds de toucher

Les événements `touch` et `swipe` du rush sont dessinés automatiquement dans chaque plan qui les contient : un point
doré et une onde blanche, 0,5 s. Leur position suit le cadre, même animé, et leur instant suit les coupes et la
vitesse. Rien à écrire.

Pour en ajouter un :

```json
"touches": [
  { "plan": "carte", "tRush": 5.6, "x": 540, "y": 1727 },
  { "t": 3.2, "x": 540, "y": 900 }
]
```

Avec `plan`, `x` et `y` sont en pixels du rush. Sans `plan`, ils sont en pixels de la sortie. Un glissé s'écrit avec
`x2`, `y2` et `duree`. N'ajouter un rond que là où un doigt a vraiment touché.

### Sons

Les événements `sound` du rush sont repris automatiquement, à leur instant recalculé. Le son d'un sort
(`card:generique`, `card:glace`) devient `carte_<id>.wav` d'après la carte lancée.

Pour ajouter ou renforcer un son :

```json
"sons": [
  { "son": "capture", "plan": "ouverture", "tRush": 3.933, "niveau": 0 },
  { "son": "capture", "plan": "ouverture", "tRush": 3.933, "hauteur": 0.5, "gain": 3 },
  { "son": "carte_blast", "plan": "rembobine1", "t": 0, "inverse": true, "hauteur": 2.6, "niveau": -9 }
]
```

| Clé | Défaut | Rôle |
|---|---|---|
| `son` | obligatoire | Nom d'un WAV de `marketing/rushes/sons/`, sans extension. Rien d'autre n'est accepté. |
| `t` | début du plan, ou 0 | Voir « Instants ». |
| `gain` | 0 | En dB, avant le mixage : règle l'équilibre entre des sons superposés. |
| `niveau` | selon le son | En dB, 0 au plus : niveau de l'événement dans la vidéo, voir ci-dessous. |
| `hauteur` | 1 | 0,5 : une octave plus bas et deux fois plus long. 2 : plus aigu et plus court. |
| `inverse` | `false` | Lit le son à l'envers (effet de rembobinage). |
| `fondu` | aucun | `{ "debut": 0.3, "duree": 0.2 }` : fondu de sortie, en secondes du son. |

**Le mixage.** Les sons du jeu sont brefs et séparés par du silence. Pour atteindre −14 LUFS, il faut un gain d'une
quarantaine de décibels et un limiteur, qui ramène toutes les crêtes au même plafond : sans autre réglage, un
déplacement sonnerait aussi fort que l'explosion. Le gabarit mixe donc en deux temps :

1. Les sons qui se recouvrent forment un **événement**. Le gain général et le limiteur amènent chaque événement au
   plafond.
2. Chaque événement est ensuite baissé de son `niveau` : 0 dB pour la référence (l'explosion d'ouverture), moins pour
   le reste. Le niveau d'un événement est celui de son son le plus fort.

Niveaux par défaut : `capture` −3, `carte_…` −6, `move` −7, `select`, `low` et `error` −8, les autres −7.

Points à connaître :

- Le rendu affiche la sonie momentanée de chaque événement (fenêtre de 400 ms). **Règle de la maison : l'explosion
  d'ouverture est l'événement le plus fort, d'au moins 3 LU.** Vérifier ces chiffres, puis écouter.
- Le jeu n'a pas de son d'explosion : sous Déflagration il joue `capture`. On le renforce en superposant le même son
  plus grave (`hauteur` 0,5, 0,35, 0,25), décalé de quelques centièmes : l'événement dure plus longtemps et pèse plus
  lourd. Ce sont ces couches qui portent la sonie de la vidéo : sans elles, −14 LUFS est hors d'atteinte.
- Un son du rush joué **avant** `entree` n'est pas repris : on l'ajoute à la main.
- Deux événements de niveaux différents ne doivent pas se recouvrir : ils fusionneraient au niveau du plus fort.
  Exemple : la queue de l'explosion d'ouverture finit avant le son du rembobinage.
- Si la sonie visée n'est pas atteinte (tout est déjà au plafond), le gabarit garde le réglage le plus proche et
  signale l'écart au-delà de 1 LU. Remède : épaissir les explosions ou remonter les niveaux.

### Compte à rebours

```json
"comptes": [{ "plan": "position", "debut": 0.5, "de": 3, "a": 1, "pas": 1, "y": 760, "taille": 300 }]
```

Un chiffre par `pas`, en gros, centré sur (`x`, `y`). Chaque chiffre joue le son `low` du jeu (`"son": false` pour
le silence, `"son": "select"` pour un autre son, `"niveau"` en dB).

### Carton final

```json
"final": {
  "duree": 4.0,
  "signature": "Gratuit · sans compte\ndans le navigateur",
  "url": "chess-powers.com",
  "raccord": 0.3
}
```

| Clé | Défaut | Rôle |
|---|---|---|
| `duree` | 4 | Durée du carton final. L'adresse doit rester 3 s : 3,8 s au moins avec les réglages par défaut. |
| `signature` | « Gratuit · sans compte / dans le navigateur » | La signature demandée par le brief de la vidéo. `\n` choisit la coupure de ligne. |
| `url` | `chess-powers.com` | Toujours en très gros, dans le cartouche or. |
| `signaturePosition` | `dessus` | `dessous` place la signature sous le cartouche de l'adresse (brief C : « et dessous… »). L'adresse remonte alors sous le filet. |
| `tailleSignature` | 58 | Corps de la signature en pixels. Pour la tenir sur une ligne sous l'adresse : 48 (voir `videos/C_accueil.json`). |
| `marque` | `Spellmate` | En Cinzel, au-dessus. |
| `fond` | `"premiere-image"` | Ou `{ "rush": "C1_accueil", "t": 0.5, "cadre": {} }` pour une autre image du jeu. |
| `flou` | 22 | Force du flou du fond. |
| `raccord` | 0,3 | Durée du retour à la première image, pour la boucle. |
| `transition` | fondu de 0,25 s | `{ "type": "coupe" }` pour une coupe franche. |

**La boucle.** Le fond du carton final est la première image de la vidéo, gelée et floutée. Dans les `raccord`
dernières secondes, le flou et le carton s'effacent et les cartons présents à l'image 0 reviennent : la dernière
image est la première. Avec un autre `fond`, la boucle n'est plus assurée.

### Couverture

```json
"couverture": {
  "rush": "A3_explosion_f3_gros_plan",
  "t": 4.033,
  "cadre": { "cx": 1120, "cy": 1415, "largeur": 680 },
  "texte": "Échecs : chaque prise fait *exploser* ta pièce.",
  "position": { "y": 268 },
  "marque": false
}
```

Une vraie image d'un rush, à l'instant `t`, avec l'accroche (`style`, `position` et `taille` comme pour un carton).
`marque` ajoute « Spellmate » en Cinzel en bas de la zone sûre : `false` quand il tomberait sur l'action.

## Ce que le gabarit contrôle

Le rendu est refusé, avec un message qui dit quoi corriger, dans ces cas :

- un rush ou un son inconnu, une entrée ou une sortie hors du rush, un cadre qui sort du rush ;
- un plan de jeu accéléré au-delà de ×1,5 ;
- un carton de plus de 8 mots, de moins de 1 s (fin réelle, avant le carton final), ou hors de la vidéo ;
- un carton hors de la zone sûre (x 120 → 960, y 250 → 1250) : le gabarit rend le carton seul et mesure ses pixels
  opaques (texte, contour, accents, cartouche). Le halo et l'ombre, translucides, ne comptent pas ;
- une clé `secousses` (retirée du gabarit, voir plus haut) ;
- un carton final dont l'adresse reste moins de 3 s, ou qui descend sous y = 1500 ;
- une transition sur le premier plan (l'action commence à l'image 0).

Il avertit, sans refuser : pas d'accroche dans la première seconde, pas de carton final, pas de couverture, zoom
trop fort, piste muette.

Après le rendu, il vérifie le fichier : 1080 × 1920, 30 i/s, H.264 High, yuv420p, BT.709, AAC 48 kHz stéréo, 20 Mo au
plus, sonie à ±1 LU de −14 LUFS, crête vraie sous −1 dBTP. Un écart est affiché et le code de sortie vaut 2.

Réglages de codage : `libx264` preset slow, crf 18, `-maxrate 10M -bufsize 20M`, AAC à 192 kb/s, `+faststart`.

## Avant de livrer

Le gabarit ne voit pas les images. Avec `--controle`, il écrit dans `sortie/<nom>_controle/` :

| Fichier | À vérifier |
|---|---|
| `planche_N.png` | Toute la vidéo à 4 images par seconde : l'ordre des plans, les coupes, aucun interdit à l'écran. |
| `carton_NN_debut.png`, `carton_NN_fin.png` | Chaque carton est lisible et ne masque ni pièce qui bouge, ni explosion, ni effet de carte. |
| `image_premiere.png`, `image_derniere.png` | Les deux images se raccordent (boucle). L'action et l'accroche sont là dès l'image 0. |
| `final_debut.png`, `final_fin.png` | L'adresse est en très gros du début à la fin. |
| `onde.png` | La forme d'onde, 100 pixels par seconde : chaque son tombe à l'instant listé par `--liste`. |
| `controle.json` | Format, sonie, boîte de chaque carton, liste des sons, sonie momentanée de chaque événement (`son.evenements`). |

Les règles du brief à vérifier à l'œil, sur chaque image retenue :

- **Interdits à l'écran** : la boutique, « Affronter un humain », « Partie amicale · Ouverte à tous », le mot
  « skins », une carte Duel (Foudre, Résurrection, Permutation…), un faux salon plein, un chiffre inventé, une autre
  marque. Le `.json` d'un rush signale dans `alertes` les textes interdits vus à la capture.
- **Ouverture** : action dès l'image 0, accroche lisible avant 2 s, ni logo ni écran de chargement.
- **Fin** : « chess-powers.com » en très gros pendant 3 s au moins, avec la signature du brief.
- **Texte** : français correct, 8 mots au plus, 1 s au moins.
- **Son** : uniquement les sons du jeu. L'écouter, ce que le gabarit ne fait pas.

## Ajouter une vidéo à partir de nouveaux rushes

1. **Capturer.** Ajouter le scénario dans `marketing/outils/capture-rushes.mjs` (un groupe par rush, voir son
   en-tête), puis lancer par exemple `node marketing/outils/capture-rushes.mjs --only=C8`. Chaque rush arrive dans
   `marketing/rushes/` avec son `.json` (touchers, sons, coups, repères) et `INDEX.md` est réécrit.
   - Vue 432 × 768 à densité 2,5 pour le 9:16 direct.
   - Densité 4 pour un gros plan qu'on zoomera.
   - Vue 412 × 915 quand la page est trop haute : on recadre ensuite avec `cadre`.
2. **Vérifier le rush.** Lire son `.json` : `alertes` doit être vide, ou le passage fautif sera coupé au montage.
3. **Écrire le montage.** Copier `videos/A_deflagration.json` sous un nouveau nom, changer `nom`, remplacer les plans.
   Reprendre les instants du `.json` du rush pour `entree`, `sortie` et les clés `…Rush`.
4. **Régler.** `--liste`, puis `--essai --controle`, regarder, corriger.
5. **Livrer.** Rendu final avec `--controle`, contrôle à l'œil, puis écoute du son.

Garder le style commun : accroche en style `accroche` en haut, cartons en style `carton`, un mot en or par carton au
plus, carton final et boucle par défaut.

## Organisation du code

| Fichier | Rôle |
|---|---|
| `rendre.mjs` | La commande : enchaîne plans, calque, son, assemblage, couverture, vérification. |
| `lib/montage.mjs` | Lit le JSON, contrôle les règles, calcule la ligne de temps (plans, cartons, ronds, sons). |
| `lib/images.mjs` | Rend chaque plan avec ffmpeg : coupe, vitesse, rembobinage, gel, cadre ; fond flouté du carton final. |
| `lib/calques.mjs` | Compose en HTML les cartons, ronds, compte à rebours et carton final ; Chromium les rend en PNG transparents. |
| `lib/son.mjs` | Mixe les WAV du jeu, applique les niveaux relatifs, met la bande son à niveau et mesure chaque événement. |
| `lib/vignette.mjs` | Option « vignette » d'un plan : rectangle du rush net et réduit sur le cadre flouté. |
| `lib/outils.mjs` | Chemins, constantes du format, lancement de ffmpeg et de Playwright. |

Dépendances : Node 22, ffmpeg 6.1 (sans `drawtext`, d'où le rendu du texte par Chromium), Playwright (celui du dépôt,
ou `/opt/node-tools`), et les polices `@fontsource-variable/inter` et `@fontsource/cinzel` de `node_modules`.
