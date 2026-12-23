# L1 Info

Un dossier par matière, puis un dossier par chapitre. Commence par [index.html](index.html).

| Matière | Chapitres |
|---|---|
| `01_Algorithmique/` | Premières notions, Conditionnelles, Boucles, Fonctions et procédures, Tableaux |
| `02_Representation_Information/` | Bases, Entiers, Virgule fixe et flottante, Caractères, Fichiers en C, Détection d'erreurs |
| `03_Systemes_Exploitation/` | Fichiers et chemins, Texte tubes et jokers, Regex et grep, sed et awk, Droits et scripts |

Dans chaque chapitre :

- `cours.html` : le cours
- `exos_interactifs.html` : exercices à faire dans la page (QCM, trous, traces, code, terminal)
- `exos_corriges.html` : TD et TP corrigés
- `pdf/` : les documents du prof

`00_Tout_le_programme/` contient la fiche complète, les annales et les flashcards de la matière.

## Modifier le contenu

- Le texte du cours est à deux endroits : `ChX_…/cours.html` et `00_Tout_le_programme/fiche_tout_le_cours.html`. Une correction se fait dans les deux.
- Les anciennes adresses sont redirigées par `404.html`, à la racine du dépôt.

## Ajouter un exercice interactif

Les exercices sont en bas de chaque `exos_interactifs.html`, dans `Exos.page('id', [{ titre, intro, exos: [ … ] }])`.
Le plus simple est de copier un exercice du même type. La progression suit le numéro de l'exercice : ajoute les nouveaux à la fin.

Champs communs : `t` (type), `titre`, `q` (énoncé), `i` (indice), `e` (explication).

| `t` | À faire | Champs principaux |
|---|---|---|
| `qcm` | choisir | `c` (choix), `r` (numéro de la bonne réponse, ou liste) |
| `trou` | compléter | `code` ou texte avec `{{réponse}}` |
| `trace` | remplir le tableau des variables | `code`, `entrees` (les valeurs sont calculées toutes seules) |
| `ordre` | remettre les lignes en ordre | `l` (lignes dans le bon ordre) |
| `code` | écrire en langage algorithmique | `sol`, `tests` |
| `shell` | taper une commande | `monde` (fichiers de départ, voir `mondes.js`), `sol`, `verif` (`sortie`, `etat` ou `tout`) |
| `regex` | écrire une regex | `oui`, `non`, `sol` |
| `gen` | questions tirées au hasard | `g` (noms dans `repr.js`), `but` |
| `outil` | manipuler, sans note | |
