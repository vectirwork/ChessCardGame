# Livrables marketing Spellmate

État au 8 décembre 2026. Ce dossier contient les vidéos, l'infographie et les GIF commandés par
`docs/marketing/BRIEFS.md` et `docs/marketing/KIT-LANCEMENT.md`. Les dates viennent de `docs/marketing/STRATEGIE.md`
(§ 4 et § 10).

Rien de ce dossier n'a encore été publié ni essayé sur TikTok, Reels ou Shorts.
Le son n'a encore été écouté par personne : il a seulement été mesuré. Lire « Points ouverts » avant de publier.

## En bref

| Fichier | Durée | Taille | Première publication prévue |
|---|---|---|---|
| `A_deflagration.mp4` | 19,03 s | 9,77 Mo | TikTok mer. 16 déc. ; pub TikTok du 11 au 15 janv. |
| `A_deflagration_12s.mp4` | 12,63 s | 6,40 Mo | Pas de date prévue (version courte) |
| `A-pote.mp4` | 19,03 s | 9,75 Mo | TikTok sam. 19 déc. ; pub TikTok du 11 au 15 janv. |
| `B_lune.mp4` | 18,80 s | 4,66 Mo | TikTok ven. 18 déc. ; Discord ensuite |
| `B_lune_12s.mp4` | 12,33 s | 3,22 Mo | Pas de date prévue (version courte) |
| `C_accueil.mp4` | 23,97 s | 14,61 Mo | TikTok dim. 20 déc. |
| `C_accueil_15s.mp4` | 14,17 s | 8,33 Mo | Pas de date prévue (version courte) |
| `C-noel.mp4` | 24,37 s | 15,02 Mo | TikTok mar. 22 déc. seulement |
| `D_infographie_fr.png` | image | 1,52 Mo | Instagram, Facebook, Discord ; e-mails aux clubs du 5 au 8 janv. |
| `D_infographie_story.png` | image | 2,25 Mo | Stories Instagram (pas de date) |
| `D_infographie_en.png` | image | 1,50 Mo | Reddit r/chessvariants, mar. 19 janv. |
| `D_infographie_animee.mp4` | 15,00 s | 4,07 Mo | TikTok sam. 2 janv. |
| `gif/*.gif` (5 GIF) | 1,6 à 3,1 s | 0,69 à 3,21 Mo | Kit créateurs (6 au 15 janv.), Discord, Reddit, LinkedIn |

Chaque vidéo a sa couverture : même nom, suivi de `_couverture.png` (de 0,81 à 2,02 Mo).
Les versions courtes reprennent la couverture de leur version longue.

Règle de la stratégie : publier d'abord sur TikTok, puis **le lendemain** sur Reels et Shorts, sans filigrane.

Taille totale du dossier : environ 108 Mo.

## Format mesuré

Mesures du 8 décembre (ffprobe, ebur128, blackdetect), après les dernières corrections :

- 1080 × 1920, 30 images par seconde, H.264 High, yuv420p, BT.709 : conforme.
- Son AAC 48 kHz stéréo, réglé à 192 kb/s : conforme. Le débit moyen paraît bas (54 à 70 kb/s) parce que la piste
  est surtout du silence.
- `+faststart` (lecture avant la fin du téléchargement) : conforme.
- Moins de 20 Mo par vidéo : conforme (15,02 Mo au plus).
- Débit vidéo de 1,9 à 4,9 Mb/s, en qualité constante (crf 18, 10 Mb/s au plus) : conforme à la règle 8 du brief.
- Aucune image noire (blackdetect) dans les 9 vidéos.
- Couvertures en PNG 1080 × 1920 ; infographies en 1080 × 1350 (fr, en) et 1080 × 1920 (story) : conforme.

| Vidéo | Débit vidéo | Sonie | Crête vraie |
|---|---|---|---|
| A_deflagration | 4,03 Mb/s | -15,4 LUFS | -1,7 dBTP |
| A_deflagration_12s | 3,97 Mb/s | -14,8 LUFS | -1,8 dBTP |
| A-pote | 4,02 Mb/s | -15,4 LUFS | -1,7 dBTP |
| B_lune | 1,91 Mb/s | -14,1 LUFS | -2,1 dBTP |
| B_lune_12s | 2,03 Mb/s | -14,1 LUFS | -2,1 dBTP |
| C_accueil | 4,80 Mb/s | -14,1 LUFS | -3,1 dBTP |
| C_accueil_15s | 4,63 Mb/s | -14,1 LUFS | -3,1 dBTP |
| C-noel | 4,85 Mb/s | -14,1 LUFS | -3,0 dBTP |
| D_infographie_animee | 2,10 Mb/s | -13,9 LUFS | -1,4 dBTP |

Toutes les vidéos sont à -14 LUFS à 1 LU près, sauf A et A-pote (-15,4 LUFS). C'est voulu. Les sons d'interface
(lancement de la carte, « start ») ont été baissés pour que l'explosion d'ouverture reste l'événement le plus fort
**aussi sur un haut-parleur de téléphone**, qui ne rend pas les basses. Mesures (sonie momentanée) : l'ouverture
domine la prise suivante de 3,3 à 3,5 LU en pleine bande, et de 3,0 à 3,2 LU avec un passe-haut à 300 Hz.
Avant ce réglage, l'écart tombait à environ 0,5 LU sur téléphone. Le gain général étant déjà au plafond, la sonie
intégrée ne peut pas remonter sans tasser l'explosion. Les plateformes normalisent le son de toute façon.

## Fiche par livrable

### A · « Échecs : chaque prise fait exploser ta pièce. »

- **Fichiers** : `A_deflagration.mp4` (19,03 s, 9,77 Mo) et `A_deflagration_couverture.png`.
- **Usage** : la vidéo « mascotte ». TikTok le mercredi 16 décembre, Reels et Shorts le 17.
  Puis pub TikTok (Promote) du lundi 11 au vendredi 15 janvier, face à A-pote.
- **Contenu** : l'explosion de la dame en f3 dès la première image, le rembobinage, le lancement de la Déflagration,
  la prise 4...Dxf3, le problème « Prenez petit », le choix des cartes, puis le carton final.
- **Légende TikTok** :

```
Sous Déflagration, chaque prise coûte la pièce qui prend. Toi, tu aurais pris avec quoi ? Gratuit, sans compte, lien en bio. #echecs #chess #chesstok #jeudesociete
```

### A · version 12 s

- **Fichiers** : `A_deflagration_12s.mp4` (12,63 s, 6,40 Mo) et `A_deflagration_12s_couverture.png`.
- **Usage** : la stratégie ne lui donne pas de date. C'est une version courte de réserve, à placer par le fondateur.
- **Contenu** : plans 1, 3, 4 et 7 de A (explosion, lancement, prise, carton final).
- **Légende TikTok** : la même que A.

### A-pote · « Tu perds toujours contre ton pote ? »

- **Fichiers** : `A-pote.mp4` (19,03 s, 9,75 Mo) et `A-pote_couverture.png`.
- **Usage** : TikTok le samedi 19 décembre, Reels et Shorts le 20. Puis pub TikTok du 11 au 15 janvier, face à A.
  C'est l'accroche pour les adultes qui ne jouent pas en club.
- **Contenu** : le montage de A, avec « Tu perds toujours contre ton pote ? » (0 à 1,4 s) puis « Change les règles. »
  (1,4 à 2,5 s) au début.
- **Légende TikTok** :

```
Tu perds toujours contre ton pote aux échecs ? Ajoute des pouvoirs. Gratuit, sans compte, lien en bio. #echecs #chess #chesstok #jeuxentreamis
```

### B · « Qui peut prendre DOIT prendre. »

- **Fichiers** : `B_lune.mp4` (18,80 s, 4,66 Mo) et `B_lune_couverture.png`.
- **Usage** : TikTok le vendredi 18 décembre, Reels et Shorts le 19, puis Discord.
  Ce n'est **pas** une vidéo pour la pub : elle parle aux joueurs, en notation.
- **Contenu** : le problème « La Lune retournée ». Compte à rebours, essai raté Txa7, solution Fxd5 puis Te8 mat.
- **Légende TikTok** :

```
Tu avais trouvé avant la fin du compte à rebours ? Réponds en commentaire, sans spoiler. Problèmes gratuits, lien en bio. #echecs #chesspuzzle #chess #chesstok
```

Le carton final dit « Un nouveau problème chaque jour. » : c'est exact. Le site tire un problème du jour
(`dailyPuzzle`, `src/shared/puzzles.ts`), différent de celui de la veille.

### B · version 12 s

- **Fichiers** : `B_lune_12s.mp4` (12,33 s, 3,22 Mo) et `B_lune_12s_couverture.png`.
- **Usage** : pas de date dans la stratégie. Version courte de réserve.
- **Contenu** : la position, le compte à rebours, la solution et le carton final, sans l'essai raté.
- **Légende TikTok** : la même que B.

### C · « Ce site est une partie d'échecs. »

- **Fichiers** : `C_accueil.mp4` (23,97 s, 14,61 Mo) et `C_accueil_couverture.png`.
- **Usage** : TikTok le dimanche 20 décembre, Reels et Shorts le 21.
  Elle pourra servir à un second test de pub, si le premier (11 au 15 janvier) est bon.
- **Contenu** : on joue dès l'accueil, la Faille, puis trois autres pouvoirs dans l'ordre de la partie filmée
  (« Case murée. Pour toujours. », « Les pions avancent d'une case. », « Pions gelés. Des deux côtés. »), un mat,
  « Défier un ami », le carton final.
- **Légende TikTok** :

```
Pas de compte, pas d'appli : l'accueil est déjà une partie. Tu lances quel pouvoir en premier ? Lien en bio. #echecs #chess #chesstok #jeuxvideo
```

### C · version 15 s

- **Fichiers** : `C_accueil_15s.mp4` (14,17 s, 8,33 Mo) et `C_accueil_15s_couverture.png`.
- **Usage** : pas de date dans la stratégie. Version courte de réserve.
- **Contenu** : accueil, carte Faille, gouffre, mat, carton final.
- **Légende TikTok** : la même que C.

### C-Noël · « Ton oncle te bat à chaque Noël ? »

- **Fichiers** : `C-noel.mp4` (24,37 s, 15,02 Mo) et `C-noel_couverture.png`.
- **Usage** : TikTok le mardi 22 décembre **seulement** (l'accroche ne vaut plus après Noël). Reels et Shorts le 23.
- **Contenu** : la vidéo C, avec « Ton oncle te bat à chaque Noël ? » puis « Cette année, tu as des sorts. » au début.
- **Légende TikTok** :

```
Cette année au réveillon, c'est toi qui choisis les règles. Gratuit, sans compte, sur le téléphone. #echecs #noel #chess #jeuxenfamille
```

### D · infographie « Les échecs, avec 8 pouvoirs. » (images)

- **Fichiers** :
  - `D_infographie_fr.png` (1080 × 1350, 1,52 Mo) : version principale.
  - `D_infographie_story.png` (1080 × 1920, 2,25 Mo) : pour les stories.
  - `D_infographie_en.png` (1080 × 1350, 1,50 Mo) : version anglaise, pour Reddit.
- **Usage** :
  - Version française : fil et carrousel Instagram, Facebook, LinkedIn, Discord. En pièce jointe des e-mails aux
    clubs (du 5 au 8 janvier) et dans le kit envoyé aux créateurs (du 6 au 15 janvier).
  - Version story : stories Instagram, pas de date.
  - Version anglaise : r/chessvariants le mardi 19 janvier, seulement si le compte Reddit a deux semaines
    d'historique. Le texte du post est dans `docs/marketing/KIT-LANCEMENT.md`.
- **Légende** (Instagram et autres) :

```
Tu choisis 3 pouvoirs sur 8, ton adversaire les voit, et chacun change la règle pour les deux camps. Lequel tu bannirais ? Gratuit, sans compte : chess-powers.com #echecs #chess #jeudesociete #variantes
```

Les règles reprennent mot pour mot les textes du site (`marketing/rushes/D_cartes.json`), avec une exception :
l'infographie tutoie, donc « 3 coups (vous, lui, vous) » devient « 3 coups (toi, lui, toi) » (Trêve, Lune de sang).
Pour revenir au texte exact du site, vider `DUREES_FR` dans `marketing/montage/infographie/contenu.mjs`.

### D · infographie animée

- **Fichiers** : `D_infographie_animee.mp4` (15,00 s, 4,07 Mo) et `D_infographie_animee_couverture.png`.
- **Usage** : vidéo du samedi 2 janvier sur TikTok, Reels et Shorts le 3. Accroche : « Les échecs, avec 8 pouvoirs. »
  (le calendrier de la stratégie a été aligné sur la vidéo).
- **Contenu** : le titre, les trois étapes, les 8 pouvoirs un par un avec leur son, le bandeau « les DEUX camps »,
  puis le carton final.
- **Légende TikTok** : reprendre celle de l'infographie D, ci-dessus.

### GIF du kit créateurs

- **Fichiers** (`gif/`) :

| GIF | Pouvoir | Taille | Durée | Poids |
|---|---|---|---|---|
| `deflagration.gif` | Déflagration : la dame prend en f3, les deux pièces explosent | 480 × 518 | 3,0 s | 0,69 Mo |
| `faille.gif` | Faille : la 5e rangée devient un gouffre | 480 × 466 | 2,7 s | 3,00 Mo |
| `grande_maree.gif` | Grande Marée : les pions des deux camps avancent | 480 × 466 | 3,1 s | 3,05 Mo |
| `mur_de_glace.gif` | Mur de glace : un bloc de glace en d4 | 480 × 466 | 1,6 s | 1,76 Mo |
| `ere_glaciaire.gif` | Ère glaciaire : les pions se couvrent de givre | 480 × 466 | 2,2 s | 3,21 Mo |

- **Usage** : `deflagration.gif` est le « [GIF Déflagration] » et le « [GIF] » des messages de
  `docs/marketing/KIT-LANCEMENT.md` (créateurs, Discord, LinkedIn). Les autres servent aux réponses en commentaire
  (« et la Faille, ça fait quoi ? ») et aux salons Discord.
- **Forme** : cadrés sur l'échiquier, 15 images par seconde, boucle infinie avec un fondu de raccord.
  L'adresse chess-powers.com est dans une bande sous l'échiquier : elle ne cache aucune pièce.
  Tous pèsent moins de 8 Mo (limite d'envoi de Discord sans abonnement).
- Pas de GIF pour Trêve, Sablier fou et Lune de sang : aucun rush ne montre leur effet sur l'échiquier.

## Refaire un livrable

Toutes les commandes se lancent depuis la racine du dépôt. Un seul rendu à la fois : la machine a peu de processeurs.
Le nouveau fichier remplace l'ancien dans ce dossier.

**Vidéos A, B et C** (de 1 à 2 minutes par vidéo) :

```
node marketing/montage/rendre.mjs marketing/montage/videos/A_deflagration.json --controle
```

Remplacer `A_deflagration` par le nom du livrable, sans `.mp4` : `A_deflagration_12s`, `A-pote`, `B_lune`,
`B_lune_12s`, `C_accueil`, `C_accueil_15s` ou `C-noel`. La commande écrit la vidéo et sa couverture.

- `--liste` montre la ligne de temps sans rien rendre. C'est la commande à lancer d'abord.
- `--essai` fait un rendu rapide en petit format dans `marketing/montage/sortie/`.
- `--controle` écrit aussi des images de contrôle dans `marketing/montage/sortie/<nom>_controle/`.
- Le mode d'emploi complet est dans `marketing/montage/README.md`. La commande sans argument affiche l'usage.

**Infographie D** (environ 1 min 30 pour tout) :

```
node marketing/montage/infographie/rendre.mjs
node marketing/montage/infographie/rendre.mjs fr story en animee
```

La seconde forme ne refait que les variantes nommées. `animee` refait aussi sa couverture.
Les textes sont dans `marketing/montage/infographie/contenu.mjs`.

**GIF** (quelques secondes) :

```
node marketing/montage/gifs.mjs
node marketing/montage/gifs.mjs faille
```

Les extraits (rush, entrée, sortie, cadre, fondu) sont en tête de `marketing/montage/gifs.mjs`.

**Rushes.** Ces commandes lisent les captures du jeu dans `marketing/rushes/`. Ces fichiers ne sont pas dans git.
S'ils manquent, on les recapture avec `marketing/outils/capture-rushes.mjs` (voir `marketing/rushes/INDEX.md`).

## Points ouverts

### À valider par le fondateur

1. **Écouter le son avant de publier**, au casque et sur un haut-parleur de téléphone : les explosions de A
   (0,27 s, vers 8 s et vers 10 s), très compressées par le limiteur ; le rembobinage (1,5 à 2 s) ; les huit sons de
   cartes de D, qui se chevauchent (3,85 à 5,6 s).
2. **C : sons ajoutés.** Trois sons ne viennent pas d'un événement du rush : le son de l'Ère glaciaire à son arrivée,
   le clic sur « Créer le lien », le son de la Faille au carton final. Ce sont bien des sons du jeu.
3. **Infographie : « toi, lui, toi »** au lieu du « vous, lui, vous » du site (voir la fiche D).
4. **B : textes du site coupés ou bas.** En bas des plans pleins, l'énoncé s'arrête à « … est levée : qui »
   tant que la pastille « Lune de sang » est affichée. Le message « Ce n'est pas le meilleur coup » est bas dans
   l'image, là où TikTok écrit la légende. Le carton « Txa7? Raté. » dit déjà l'essentiel ; seule une nouvelle
   capture, page plus défilée, réglerait les deux.
5. **C : bas de l'image.** La main de cartes, le toucher sur la Faille et le bouton « Créer le lien » sont dans la bande
   que la légende TikTok peut cacher. À regarder dans l'aperçu de TikTok avant de publier.
6. **Durées.** C fait 24 s (brief : environ 25 s), sa version courte 14,2 s (brief : 15 s), B 18,8 s (environ 18 s).

### Petits défauts connus, laissés en l'état

- **C : cartons du haut.** Les quatre cartons des pouvoirs (corps 52, sur une ligne) effleurent le sommet des pièces
  noires de la 8e rangée. Ces pièces ne bougent pas.
- **B : cartons tout juste à 1 s.** « Fxd5 ! » reste 0,97 s, « …Te8, mat. » et les deux cartons de coups de B 12 s
  1,00 s : la première image de chaque carton est transparente.
- **B : coupe brusque à 8,13 s** (plan serré sur le message vers le plein échiquier), et fondu de 4,77 à 5,0 s
  (12 s : 2,95 à 3,2 s) où deux échiquiers de tailles différentes se superposent pendant 6 images.
- **A : image un peu douce** sur l'ouverture et le rembobinage (zoom ×1,69 sur les pixels du rush).

### Pas encore vérifié

- **Rien n'a été essayé sur TikTok, Reels ou Shorts** : zone cachée par les boutons et la légende, recodage, boucle.
- **Le son n'a été écouté par personne** (voir plus haut).
- **Les vidéos ont été contrôlées image par image** (planches, coupes, cartons) par deux relecteurs, et pas regardées
  en mouvement de bout en bout par un humain.
- **L'anglais de D** n'a pas été relu par un anglophone.
- **Rien n'a été comparé au site en ligne.** Les captures viennent du site construit en local. Les règles de D sont
  vérifiées contre ce relevé, pas contre chess-powers.com/cartes.
- **Le GIF « prise en passant sous Déflagration »** prévu pour r/AnarchyChess (`KIT-LANCEMENT.md`) n'existe pas :
  il demande une nouvelle capture.
