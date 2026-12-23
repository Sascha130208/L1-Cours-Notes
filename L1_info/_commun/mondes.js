/* Fichiers de départ des terminaux (les mêmes que dans les TD et TP) */
(function () {
var E10 = 'Alice:Martin:L1:14\nBob:Dupont:L1:11\nCharlie:Durand:L2:16\nDavid:Petit:L1:9\nEmma:Bernard:L2:13\nFarid:Leroy:L2:11\nGabrielle:Simon:L1:15\nHugo:Moreau:L3:16\nInes:Garcia:L3:13\nJules:Roux:L2:9\n';
var h = '/home/alice/';
function m(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k[0] === '/' ? k : h + k] = o[k]; }); return { fichiers: r }; }
window.MONDES = {
  td1: Object.assign(m({ 'cours/systeme/cours1.txt': 'Le système de fichiers\n', 'cours/systeme/notes.txt': 'revoir les chemins relatifs\n', 'cours/programmation/tp1.c': 'int main(void) { return 0; }\n', 'cours/programmation/tp2.c': 'int main(void) { return 1; }\n', 'documents/cv.txt': 'CV Alice\n', 'photo.jpg': '(image)\n', '.bashrc': '# configuration\n', '/home/bob/rapport.txt': 'Rapport de Bob\n' }), { reps: ['/etc', '/tmp'] }),
  texte: m({ 'etudiants.txt': E10, 'villes.txt': 'Paris\nLille\nPARIS\nparis\nAmiens\nlille\namiens\n', 'nombres.txt': '25\n3\n100\n8\n42\n12\n', 'ventes.txt': 'clavier:Alice:25\necran:Bob:250\nsouris:Charlie:20\nclavier:David:40\nordinateur:Emma:900\necran:Alice:300\nclavier:Bob:35\n' }),
  jokers: m({ 'a.txt': 'a\n', 'ab.txt': 'ab\n', 'abc.txt': 'abc\n', 'notes1.txt': '12\n15\n', 'notes2.txt': '9\n12\n', 'notes10.txt': '18\n', 'programme.c': 'int main(void)\n', 'programme.h': '#define N 10\n', 'photo.jpg': '(image)\n', '.secret.txt': 'chut\n', 'groupe1/notes.txt': '11\n', 'groupe2/notes.txt': '14\n', 'groupe10/notes.txt': '8\n' }),
  outils: m({ 'etudiants.txt': E10, 'acces.log': '10.0.0.1:200:/index.html\n10.0.0.2:404:/image.png\n10.0.0.1:200:/cours.html\n10.0.0.3:500:/login\n10.0.0.2:403:/admin\n10.0.0.4:200:/index.html\n', 'inscriptions.txt': '# liste du groupe A\nAlice:Martin:L1\n\n   Bob:Dupont:L2\nEmma:Bernard:L2\n# fin\n' }),
  scripts: { fichiers: (function () { var r = m({ 'etudiants.txt': E10, 'compte rendu.txt': 'Titre du compte rendu\nPremier point\nDeuxieme point\n', 'notes1.txt': '12\n', 'notes2.txt': '9\n' }).fichiers;
    r[h + 'bonjour.sh'] = { t: '#!/bin/bash\necho "Bonjour $1"\n', m: 420 };
    r[h + 'fiche.sh'] = { t: '#!/bin/bash\nfichier="$1"\nlignes=$(wc -l < "$fichier")\npremiere=$(head -n 1 "$fichier")\necho "Fichier : $fichier"\necho "Lignes : $lignes"\necho "Première ligne : $premiere"\necho "Paramètres : $#"\n', m: 493 };
    r[h + 'secret.txt'] = { t: 'mot de passe\n', m: 420 }; return r; })() }
};
})();
