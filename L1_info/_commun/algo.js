/* Interpréteur du langage algorithmique du cours (Algorithmique 1).
   Algo.lancer(source, { entrees: [...] }) → { ok, erreur, ligne, sorties, texte, trace, conseils } */
(function (G) {
'use strict';

function Err(msg, ligne) { this.msg = msg; this.ligne = ligne; }
function deburr(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

var MOTS = {};
('algorithme constantes constante variables variable debut fin si alors sinon finsi pour finpour faire tantque fintantque ' +
 'lire ecrire retourne retourner fonction procedure avec sans entier reel booleen caractere chaine vrai faux div mod et ou non tableau')
  .split(' ').forEach(function (m) { MOTS[m] = 1; });
var TYPES = { entier: 'entier', reel: 'réel', booleen: 'booléen', caractere: 'caractère', chaine: 'chaîne' };
var JOLI = { debut: 'début', ecrire: 'écrire', reel: 'réel', booleen: 'booléen', caractere: 'caractère', chaine: 'chaîne', procedure: 'procédure' };
function joli(m) { return JOLI[m] || m; }

/* ---------------------------------------------------------------- lexique */
function lexer(src) {
  src = src.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/−/g, '-').replace(/×/g, '*').replace(/\u00a0/g, ' ').replace(/\t/g, '    ');
  var t = [], i = 0, l = 1, deb = 0, m;
  function add(k, v, n, x) { t.push({ k: k, v: v, l: l, c: i - deb, x: x }); i += n; }
  while (i < src.length) {
    var c = src[i], r = src.slice(i);
    if (c === '\n') { i++; l++; deb = i; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (r.startsWith('//')) { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (r.startsWith('/*')) {
      var f = src.indexOf('*/', i + 2);
      if (f < 0) throw new Err('Commentaire /* jamais fermé : il manque */', l);
      for (; i < f + 2; i++) if (src[i] === '\n') { l++; deb = i + 1; }
      continue;
    }
    if ((m = /^\d+(\.\d+)?/.exec(r))) {
      if (/^[A-Za-zÀ-ÿ_]/.test(r.slice(m[0].length))) throw new Err('« ' + /^[\wÀ-ÿ.]+/.exec(r)[0] + ' » : un nom de variable ne peut pas commencer par un chiffre.', l);
      add('num', parseFloat(m[0]), m[0].length, !!m[1]); continue;
    }
    if (c === '"') {
      if (!(m = /^"((?:\\.|[^"\\\n])*)"/.exec(r))) throw new Err('Guillemet " jamais fermé.', l);
      add('str', m[1].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(.)/g, '$1'), m[0].length); continue;
    }
    if (c === "'") {
      if (!(m = /^'(\\.|[^'\n])'/.exec(r))) throw new Err("Entre apostrophes on met un seul caractère ('a'). Pour une chaîne, utilise des guillemets : \"bonjour\".", l);
      add('car', m[1] === '\\n' ? '\n' : m[1].replace(/^\\/, ''), m[0].length); continue;
    }
    if ((m = /^[A-Za-zÀ-ÿ_][\wÀ-ÿ]*/.exec(r))) {
      var d = deburr(m[0]);
      // « tant que », « fin si », « fin pour », « fin tantque » écrits en deux mots
      var deux = /^(tant)[ ]+(que)\b/i.exec(r) || /^(fin)[ ]+(si|pour|tantque)\b/i.exec(r) || /^(fin)[ ]+(tant)[ ]+(que)\b/i.exec(r);
      if (deux) { add('mot', deburr(deux.slice(1).join('')), deux[0].length); continue; }
      if (MOTS[d]) add('mot', d === 'retourner' ? 'retourne' : d, m[0].length); else add('id', m[0], m[0].length);
      continue;
    }
    if ((m = /^(<-|←|<=|≤|>=|≥|!=|<>|≠|==|&&|\|\||[-+*\/%=<>()[\],;!{}])/.exec(r))) {
      var o = { '<-': '←', '<=': '≤', '>=': '≥', '!=': '≠', '<>': '≠' }[m[0]] || m[0];
      var c2 = { '==': 'Pour tester l\'égalité on écrit = (un seul), pas == comme en C.', '&&': 'On écrit « et », pas && (c\'est du C).', '||': 'On écrit « ou », pas || (c\'est du C).',
        '%': 'On écrit « mod », pas % (c\'est du C).', '!': 'On écrit « non », pas ! (c\'est du C).', '{': 'Pas d\'accolades en langage algorithmique : début/fin, alors/finsi, faire/finpour.', '}': 'Pas d\'accolades en langage algorithmique : début/fin, alors/finsi, faire/finpour.' }[o];
      if (c2) throw new Err(c2, l);
      add('op', o, m[0].length); continue;
    }
    throw new Err('Caractère inattendu : ' + c, l);
  }
  t.push({ k: 'eof', v: 'la fin du texte', l: l, c: 0 });
  return t;
}

/* ---------------------------------------------------------------- syntaxe */
function parser(src) {
  var T = lexer(src), p = 0;
  function cur() { return T[p]; }
  function est(v) { return T[p].v === v && (T[p].k === 'mot' || T[p].k === 'op'); }
  function prend(v) { if (est(v)) { p++; return true; } return false; }
  function montre(t) { return t.k === 'eof' ? 'la fin du texte' : '« ' + (t.k === 'str' ? '"' + t.v + '"' : t.k === 'mot' ? joli(t.v) : t.v) + ' »'; }
  function veut(v, aide) {
    if (prend(v)) return;
    var av = T[Math.max(0, p - 1)], ici = cur();
    if (v === ';') throw new Err('Il manque un point-virgule ; à la fin de cette instruction' + (ici.l === av.l ? ' (avant ' + montre(ici) + ')' : '') + '.', av.l);
    throw new Err('J\'attendais « ' + joli(v) + ' » mais je trouve ' + montre(ici) + '.' + (aide ? ' ' + aide : ''), ici.k === 'eof' ? av.l : ici.l);
  }
  function motContextuel(v) { var t = cur(); if (t.k === 'id' && deburr(t.v) === v) { p++; return true; } return false; }
  function veutCtx(v, aff) { if (!motContextuel(v)) throw new Err('Dans une boucle pour, j\'attendais « ' + aff + ' ». Forme : pour (i allant de 1 à n pas 1) faire', cur().l); }
  function ident(quoi) {
    var t = cur();
    if (t.k !== 'id') throw new Err('J\'attendais ' + (quoi || 'un nom de variable') + ' mais je trouve ' + montre(t) + (t.k === 'mot' ? ' (c\'est un mot-clé réservé)' : '') + '.', t.l);
    p++; return t.v;
  }
  function type() { var t = cur(); if (t.k === 'mot' && TYPES[t.v]) { p++; return TYPES[t.v]; } return null; }

  /* expressions : ou < et < non < comparaisons < + - < * / div mod < - unaire */
  function bin(suivant, ops) {
    return function () {
      var g = suivant();
      while (ops.indexOf(cur().v) >= 0 && (cur().k === 'op' || cur().k === 'mot')) { var o = T[p++]; g = { k: 'bin', o: o.v, g: g, d: suivant(), l: o.l }; }
      return g;
    };
  }
  function base() {
    var t = cur(), e;
    if (t.k === 'num') { p++; return { k: 'lit', v: t.v, ty: t.x ? 'réel' : 'entier', l: t.l }; }
    if (t.k === 'str') { p++; return { k: 'lit', v: t.v, ty: 'chaîne', l: t.l }; }
    if (t.k === 'car') { p++; return { k: 'lit', v: t.v, ty: 'caractère', l: t.l }; }
    if (est('vrai') || est('faux')) { p++; return { k: 'lit', v: t.v === 'vrai', ty: 'booléen', l: t.l }; }
    if (prend('(')) {
      if (cur().k === 'mot' && TYPES[cur().v] && T[p + 1].v === ')') { var ty = type(); p++; return { k: 'cast', ty: ty, e: unaire(), l: t.l }; }
      e = expr(); veut(')', 'Vérifie tes parenthèses.'); return { k: 'par', e: e, l: t.l };
    }
    if (t.k === 'id') {
      p++;
      if (prend('(')) {
        var a = [];
        if (!est(')')) do {
          if (cur().k === 'mot' && TYPES[cur().v]) throw new Err('Dans un appel, on ne remet pas les types : écris juste les valeurs ou les noms.', cur().l);
          a.push(expr());
        } while (prend(','));
        veut(')'); return { k: 'appel', n: t.v, a: a, l: t.l };
      }
      e = { k: 'var', n: t.v, l: t.l };
      while (prend('[')) { e = { k: 'idx', t: e, i: expr(), l: t.l }; veut(']'); }
      return e;
    }
    throw new Err('Expression incomplète : je trouve ' + montre(t) + '.', t.k === 'eof' ? T[Math.max(0, p - 1)].l : t.l);
  }
  function unaire() { var t = cur(); if (prend('-')) return { k: 'neg', e: unaire(), l: t.l }; return base(); }
  var mul = bin(unaire, ['*', '/', 'div', 'mod']), add = bin(mul, ['+', '-']);
  function comp() {
    var g = add();
    if (cur().k === 'op' && ['=', '≠', '<', '≤', '>', '≥'].indexOf(cur().v) >= 0) {
      var o = T[p++]; g = { k: 'bin', o: o.v, g: g, d: add(), l: o.l };
      if (cur().k === 'op' && ['=', '≠', '<', '≤', '>', '≥'].indexOf(cur().v) >= 0) throw new Err('On ne peut pas enchaîner les comparaisons (10 ≤ a ≤ 20). Écris (10 ≤ a) et (a ≤ 20).', o.l);
    }
    return g;
  }
  function non() { var t = cur(); if (prend('non')) return { k: 'non', e: non(), l: t.l }; return comp(); }
  var expr = bin(bin(non, ['et']), ['ou']);

  /* instructions */
  function bloc(fins, ouvre) {
    var r = [];
    while (true) {
      var t = cur();
      if (t.k === 'mot' && fins.indexOf(t.v) >= 0) return r;
      if (t.k === 'eof' || (t.k === 'mot' && ['fin', 'finsi', 'finpour', 'fintantque', 'sinon'].indexOf(t.v) >= 0))
        throw new Err('Il manque « ' + joli(fins[fins.length - 1]) + ' » pour fermer le « ' + ouvre.nom + ' » de la ligne ' + ouvre.l + ' (je trouve ' + montre(t) + ').', t.k === 'eof' ? T[Math.max(0, p - 1)].l : t.l);
      r.push(instr());
    }
  }
  function instr() {
    var t = cur(), c, n, r;
    if (t.k === 'mot') {
      if (prend('si')) {
        c = expr(); veut('alors', 'Forme : si (condition) alors … sinon … finsi');
        var A = bloc(['sinon', 'finsi'], { nom: 'si', l: t.l }), S = [], ls = cur().l, cs = cur().c;
        if (prend('sinon')) S = bloc(['finsi'], { nom: 'si', l: t.l }); else ls = 0;
        var ff = cur(); veut('finsi'); prend(';');
        return { k: 'si', c: c, a: A, s: S, l: t.l, col: t.c, fin: ff, ls: ls, cs: cs };
      }
      if (prend('tantque')) {
        c = expr(); veut('faire', 'Forme : tantque (condition) faire … fintantque');
        r = { k: 'tq', c: c, b: bloc(['fintantque'], { nom: 'tantque', l: t.l }), l: t.l, col: t.c, fin: cur() }; p++; prend(';'); return r;
      }
      if (prend('pour')) {
        var par = prend('('); n = ident('le compteur de la boucle'); veutCtx('allant', 'allant'); veutCtx('de', 'de');
        var a = expr(); veutCtx('a', 'à'); var b = expr(), pas = { k: 'lit', v: 1, ty: 'entier', l: t.l };
        if (motContextuel('pas')) { motContextuel('de'); pas = expr(); } else throw new Err('Il manque le pas : pour (' + n + ' allant de … à … pas 1) faire', t.l);
        if (par) veut(')'); veut('faire', 'Forme : pour (i allant de 1 à n pas 1) faire … finpour');
        r = { k: 'pour', n: n, a: a, z: b, p: pas, b: bloc(['finpour'], { nom: 'pour', l: t.l }), l: t.l, col: t.c, fin: cur() }; p++; prend(';'); return r;
      }
      if (prend('lire')) {
        var L = []; do { var v = base(); if (v.k !== 'var' && v.k !== 'idx') throw new Err('lire attend un nom de variable, pas une valeur ni un message.', t.l); L.push(v); } while (prend(','));
        veut(';'); return { k: 'lire', v: L, l: t.l, col: t.c };
      }
      if (prend('ecrire')) { var E = []; do E.push(expr()); while (prend(',')); veut(';'); return { k: 'ecr', e: E, l: t.l, col: t.c }; }
      if (prend('retourne')) { c = expr(); veut(';'); return { k: 'ret', e: c, l: t.l, col: t.c }; }
      if (TYPES[t.v]) throw new Err('Une déclaration (« ' + joli(t.v) + ' … ») se met dans la partie variables, avant début.', t.l);
      throw new Err('Une instruction ne peut pas commencer par ' + montre(t) + '.', t.l);
    }
    if (t.k === 'id') {
      var g = base();
      if (g.k === 'appel') { veut(';'); return { k: 'app', e: g, l: t.l, col: t.c }; }
      if (est('=')) throw new Err('Pour affecter une valeur on écrit ← (tape <-). Le signe = sert à comparer.', t.l);
      if (!est('←') && cur().k === 'id') throw new Err('Instruction incomprise : « ' + t.v + ' ' + cur().v + ' ».', t.l);
      veut('←'); c = expr(); veut(';'); return { k: 'aff', v: g, e: c, l: t.l, col: t.c };
    }
    throw new Err('Instruction incomprise : je trouve ' + montre(t) + '.', t.l);
  }
  function decls(cst) {
    var D = [], ty;
    while ((ty = type())) {
      var tab = prend('tableau');
      do {
        var l = cur().l, n = ident(), dims = [], init = null;
        while (prend('[')) { dims.push(expr()); veut(']'); }
        if (tab && !dims.length) throw new Err('Un tableau se déclare avec sa taille : entier ' + n + '[10] ;', l);
        if (cst) { veut('←', 'Une constante reçoit sa valeur à la déclaration.'); init = expr(); }
        else if (est('←')) throw new Err('On déclare d\'abord (dans variables), on affecte ensuite (après début).', l);
        D.push({ n: n, ty: ty, dims: dims, init: init, l: l });
      } while (prend(','));
      veut(';');
    }
    return D;
  }
  function entete() {
    var r = { cst: [], vars: [] };
    while (true) {
      if (prend('constantes') || prend('constante')) r.cst = r.cst.concat(decls(true));
      else if (prend('variables') || prend('variable')) r.vars = r.vars.concat(decls(false));
      else return r;
    }
  }
  function corps(r, nom) {
    var o = cur();
    if (cur().k === 'mot' && TYPES[cur().v]) throw new Err('Les déclarations se mettent après le mot « variables ».', cur().l);
    veut('debut', 'Le corps ' + nom + ' est entre début et fin.');
    r.b = bloc(['fin'], { nom: 'début', l: o.l }); r.l = o.l; r.col = o.c; r.fin = cur().l; p++; prend(';');
    return r;
  }
  function fonction() {
    var t = T[p++], ret = null;
    if (t.v === 'fonction') {
      if (prend('avec')) { if (!motContextuel('retour')) throw new Err('J\'attendais « avec retour » suivi du type.', t.l); ret = type(); if (!ret) throw new Err('Il manque le type du résultat : fonction avec retour entier nom(…)', t.l); }
      else if (prend('sans')) { if (!motContextuel('retour')) throw new Err('J\'attendais « sans retour ».', t.l); }
      else throw new Err('Écris « fonction avec retour type nom(…) » ou « procédure nom(…) ».', t.l);
    }
    var n = ident('le nom de la fonction'), P = [], ty; veut('(');
    if (!est(')')) do {
      ty = type(); if (!ty) throw new Err('Chaque paramètre a son type : ' + n + '(entier a, entier b).', cur().l);
      prend('tableau'); var l = cur().l, pn = ident('le nom du paramètre'), d = 0;
      while (prend('[')) { if (!est(']')) expr(); veut(']'); d++; }
      P.push({ n: pn, ty: ty + '[]'.repeat(d), l: l });
    } while (prend(','));
    veut(')'); prend(';');
    var r = entete(); r.n = n; r.p = P; r.ret = ret; r.lf = t.l;
    return corps(r, 'de la fonction');
  }
  var F = {}, main = null;
  while (cur().k !== 'eof') {
    if (est('fonction') || est('procedure')) { var f = fonction(); if (F[f.n]) throw new Err('La fonction ' + f.n + ' est définie deux fois.', f.lf); F[f.n] = f; continue; }
    if (main) throw new Err('Il y a du texte après le fin du programme : je trouve ' + montre(cur()) + '.', cur().l);
    if (prend('algorithme')) { if (cur().k === 'id') p++; prend(';'); while (est('fonction') || est('procedure')) { var h = fonction(); F[h.n] = h; } }
    main = corps(entete(), 'du programme');
  }
  return { F: F, main: main };
}

/* ---------------------------------------------------------------- types */
var PRE = {
  racineCarrée: { p: ['réel'], r: 'réel', f: function (x) { if (x < 0) throw 'racineCarrée d\'un nombre négatif.'; return Math.sqrt(x); } },
  cos: { p: ['réel'], r: 'réel', f: Math.cos }, sin: { p: ['réel'], r: 'réel', f: Math.sin },
  puissance: { p: ['réel', 'réel'], r: 'réel', f: Math.pow },
  entierEnChaine: { p: ['entier'], r: 'chaîne', f: String },
  nombreAléatoire: { p: [], r: 'entier', f: function () { return Math.floor(Math.random() * 32768); } }
};
PRE.racineCarree = PRE.racineCarrée; PRE.nombreAleatoire = PRE.nombreAléatoire; PRE.entierEnChaîne = PRE.entierEnChaine;
function num(t) { return t === 'entier' || t === 'réel'; }

function verifier(P) {
  var mainVars = {}; if (P.main) P.main.vars.forEach(function (d) { mainVars[d.n] = 1; });
  var cstG = {}; if (P.main) P.main.cst.forEach(function (d) { cstG[d.n] = { ty: d.ty, cst: 1 }; });
  function scope(R, params) {
    var S = Object.create(cstG);
    function dec(d, info) { if (Object.prototype.hasOwnProperty.call(S, d.n)) throw new Err('« ' + d.n + ' » est déclaré deux fois' + (S[d.n].par ? ' : c\'est déjà un paramètre, on ne le redéclare pas dans les variables' : '') + '.', d.l); S[d.n] = info; }
    (params || []).forEach(function (d) { dec(d, { ty: d.ty, par: 1 }); });
    R.cst.forEach(function (d) { typ(d.init, S, R); compat(d.ty, d.init, d.l, 'la constante ' + d.n); dec(d, { ty: d.ty, cst: 1 }); });
    R.vars.forEach(function (d) { d.dims.forEach(function (e) { typ(e, S, R); }); dec(d, { ty: d.ty + '[]'.repeat(d.dims.length) }); });
    return S;
  }
  function compat(ty, e, l, quoi) {
    if (ty === e.ty || (ty === 'réel' && e.ty === 'entier')) return;
    var plus = ty === 'entier' && e.ty === 'réel' ? ' On perdrait la partie décimale : utilise (entier)… ou une variable réel' + (contientDiv(e) ? ', ou div si tu veux le quotient entier' : '') + '.' : '';
    throw new Err('Types incompatibles : ' + quoi + ' est de type ' + ty + ', mais la valeur est de type ' + e.ty + '.' + plus, l);
  }
  function contientDiv(e) { return e && (e.k === 'bin' && (e.o === '/' || contientDiv(e.g) || contientDiv(e.d)) || e.k === 'par' && contientDiv(e.e)); }
  function typ(e, S, R) { return (e.ty = typ0(e, S, R)); }
  function typ0(e, S, R) {
    var a, b;
    switch (e.k) {
      case 'lit': return e.ty;
      case 'par': return typ(e.e, S, R);
      case 'neg': if (!num(typ(e.e, S, R))) throw new Err('Le signe - s\'applique à un nombre.', e.l); return e.e.ty;
      case 'non': if (typ(e.e, S, R) !== 'booléen') throw new Err('« non » s\'applique à un booléen, pas à un ' + e.e.ty + '. Mets des parenthèses : non (…).', e.l); return 'booléen';
      case 'cast': a = typ(e.e, S, R); if (!num(a) || !num(e.ty)) throw new Err('Conversion impossible de ' + a + ' vers ' + e.ty + '.', e.l); return e.ty;
      case 'var':
        if (!S[e.n]) {
          if (R !== P.main && mainVars[e.n]) throw new Err('« ' + e.n + ' » est une variable du programme : la fonction ne la voit pas. Passe-la en paramètre ou déclare une variable locale.', e.l);
          throw new Err('« ' + e.n + ' » n\'est pas déclaré. Ajoute-le dans variables (ou mets des guillemets si c\'est un texte).', e.l);
        }
        return S[e.n].ty;
      case 'idx':
        a = typ(e.t, S, R); if (!/\[\]$/.test(a)) throw new Err('Ce n\'est pas un tableau : on ne peut pas écrire […] après une variable de type ' + a + '.', e.l);
        if (typ(e.i, S, R) !== 'entier') throw new Err('L\'indice d\'un tableau doit être un entier.', e.l);
        return a.slice(0, -2);
      case 'appel': return appel(e, S, R);
      case 'bin':
        a = typ(e.g, S, R); b = typ(e.d, S, R);
        if (/\[\]$/.test(a + ' ' + b) || /\[\]/.test(a)) throw new Err('On ne peut pas calculer avec un tableau entier : utilise ses cases t[i].', e.l);
        if (e.o === 'et' || e.o === 'ou') { if (a !== 'booléen' || b !== 'booléen') throw new Err('« ' + e.o + ' » relie deux conditions (booléens), ici : ' + a + ' ' + e.o + ' ' + b + '. Écris chaque comparaison en entier : (x = 1) ou (x = 2).', e.l); return 'booléen'; }
        if ('=≠<≤>≥'.indexOf(e.o) >= 0) {
          var txt = function (t) { return t === 'chaîne' || t === 'caractère'; };
          if ((num(a) && num(b)) || a === b && (e.o === '=' || e.o === '≠' || a === 'caractère')) return 'booléen';
          throw new Err('Comparaison impossible entre ' + a + ' et ' + b + '.' + (txt(a) !== txt(b) && (a === 'booléen' || b === 'booléen') ? ' vrai et "vrai" sont différents !' : ''), e.l);
        }
        if (e.o === '+' && (a === 'chaîne' || a === 'caractère') && (b === 'chaîne' || b === 'caractère')) return 'chaîne';
        if (!num(a) || !num(b)) throw new Err('Opération « ' + e.o + ' » impossible entre ' + a + ' et ' + b + '.' + (e.o === '+' ? ' Dans écrire, sépare le texte et les valeurs par des virgules.' : ''), e.l);
        if (e.o === 'div' || e.o === 'mod') { if (a !== 'entier' || b !== 'entier') throw new Err('« ' + e.o + ' » ne marche qu\'avec des entiers.', e.l); return 'entier'; }
        return e.o === '/' || a === 'réel' || b === 'réel' ? 'réel' : 'entier';
    }
  }
  function appel(e, S, R) {
    var f = P.F[e.n], pr = f ? f.p.map(function (x) { return x.ty; }) : PRE[e.n] && PRE[e.n].p;
    if (!pr) throw new Err('La fonction « ' + e.n + ' » n\'existe pas.', e.l);
    if (pr.length !== e.a.length) throw new Err(e.n + ' attend ' + pr.length + ' paramètre(s), tu en donnes ' + e.a.length + '.', e.l);
    e.a.forEach(function (x, i) { typ(x, S, R); compat(pr[i], x, e.l, 'le paramètre ' + (i + 1) + ' de ' + e.n); });
    return (f ? f.ret : PRE[e.n].r) || 'rien';
  }
  function gauche(v, S, R, l) {
    var ty = typ(v, S, R), r = v; while (r.k === 'idx') r = r.t;
    if (S[r.n].cst) throw new Err('« ' + r.n + ' » est une constante : on ne peut pas la modifier.', l);
    if (/\[\]$/.test(ty)) throw new Err('On remplit un tableau case par case : ' + r.n + '[i] ← … ;', l);
    return ty;
  }
  function cond(c, S, R, q, l) { if (typ(c, S, R) !== 'booléen') throw new Err('La condition du ' + q + ' doit être vraie ou fausse, ici elle est de type ' + c.ty + '.', l); }
  function ins(L, S, R, cpt) {
    L.forEach(function (s) {
      switch (s.k) {
        case 'aff': var g = gauche(s.v, S, R, s.l); typ(s.e, S, R); if (s.e.ty === 'rien') throw new Err('« ' + (s.e.n || '') + ' » est une procédure : elle ne renvoie rien.', s.l); compat(g, s.e, s.l, s.v.n || 'la case'); if (cpt.indexOf(s.v.n) >= 0) throw new Err('On ne modifie jamais le compteur « ' + s.v.n + ' » dans sa boucle pour.', s.l); break;
        case 'lire': s.v.forEach(function (v) { gauche(v, S, R, s.l); }); break;
        case 'ecr': s.e.forEach(function (x) { typ(x, S, R); if (/\[\]$/.test(x.ty)) throw new Err('On ne peut pas écrire un tableau d\'un coup : parcours-le avec une boucle pour.', s.l); if (x.ty === 'rien') throw new Err('Une procédure ne renvoie rien : on ne peut pas l\'écrire.', s.l); }); break;
        case 'si': cond(s.c, S, R, 'si', s.l); ins(s.a, S, R, cpt); ins(s.s, S, R, cpt); break;
        case 'tq': cond(s.c, S, R, 'tantque', s.l); ins(s.b, S, R, cpt); break;
        case 'pour': if (gauche({ k: 'var', n: s.n, l: s.l }, S, R, s.l) !== 'entier') throw new Err('Le compteur « ' + s.n + ' » doit être un entier.', s.l);
          [s.a, s.z, s.p].forEach(function (x) { if (typ(x, S, R) !== 'entier') throw new Err('Les bornes et le pas d\'une boucle pour sont des entiers.', s.l); }); ins(s.b, S, R, cpt.concat(s.n)); break;
        case 'app': typ(s.e, S, R); if (s.e.ty !== 'rien') throw new Err('Le résultat de ' + s.e.n + '(…) est perdu : affecte-le (x ← ' + s.e.n + '(…) ;) ou écris-le.', s.l); break;
        case 'ret': if (R === P.main) throw new Err('retourne ne s\'utilise que dans une fonction. Dans le programme, utilise écrire.', s.l); if (!R.ret) throw new Err('Une procédure (fonction sans retour) ne contient pas de retourne.', s.l); typ(s.e, S, R); compat(R.ret, s.e, s.l, 'le résultat de ' + R.n); R.aRet = 1; break;
      }
    });
  }
  Object.keys(P.F).forEach(function (n) { var f = P.F[n]; ins(f.b, scope(f, f.p), f, []); if (f.ret && !f.aRet) throw new Err('La fonction ' + n + ' doit finir par « retourne … ; ».', f.fin); });
  if (P.main) ins(P.main.b, scope(P.main), P.main, []);
}

/* ---------------------------------------------------------------- exécution */
function fmt(v, ty) {
  if (v === undefined) return '?';
  if (ty === 'booléen') return v ? 'vrai' : 'faux';
  if (ty === 'réel') { var r = parseFloat(v.toPrecision(12)); return Number.isInteger(r) && Math.abs(r) < 1e15 ? r + '.0' : String(r); }
  return String(v);
}
function executer(P, opt) {
  var ent = (opt.entrees || []).slice(), pas = 0, max = opt.max || 200000, sorties = [], trace = [], prof = 0;
  function tick(l) { if (++pas > max) throw new Err('Arrêté après ' + max + ' étapes : la boucle ne s\'arrête sans doute jamais. Est-ce que la condition finit par devenir fausse ?', l); }
  function tr(r) { if (trace.length < 400) trace.push(r); }
  function tableau(dims, ty) { var t = { ty: ty, c: new Array(dims[0]) }; if (dims.length > 1) for (var i = 0; i < dims[0]; i++) t.c[i] = tableau(dims.slice(1), ty); return t; }
  var glob = {};
  function cadre(R, args) {
    var C = { v: Object.create(glob), nom: R === P.main ? '' : R.n + '.' };
    (R.p || []).forEach(function (d, i) { C.v[d.n] = args[i]; });
    R.cst.forEach(function (d) { (R === P.main ? glob : C.v)[d.n] = ev(d.init, C); });
    R.vars.forEach(function (d) {
      if (!d.dims.length) { C.v[d.n] = undefined; return; }
      var D = d.dims.map(function (e) { var n = ev(e, C); if (!(n > 0 && n <= 10000)) throw new Err('Taille de tableau invalide : ' + (n === undefined ? '?' : n) + '.', d.l); return n; });
      C.v[d.n] = tableau(D, d.ty);
    });
    return C;
  }
  function caseDe(e, C) {
    var t = ev(e.t, C), i = ev(e.i, C);
    if (i < 0 || i >= t.c.length) throw new Err('La case d\'indice ' + i + ' n\'existe pas : les indices vont de 0 à ' + (t.c.length - 1) + '.', e.l);
    return { t: t, i: i };
  }
  function nomDe(v, C) { return v.k === 'var' ? v.n : nomDe(v.t, C) + '[' + ev(v.i, C) + ']'; }
  function mettre(v, x, C, ligne, r) {
    var n = nomDe(v, C);
    if (v.k === 'var') C.v[v.n] = x; else { var k = caseDe(v, C); k.t.c[k.i] = x; }
    r.set[C.nom + n] = fmt(x, v.ty);
  }
  function ev(e, C) {
    var a, b;
    switch (e.k) {
      case 'lit': return e.v;
      case 'par': return ev(e.e, C);
      case 'neg': return -ev(e.e, C) || 0;
      case 'non': return !ev(e.e, C);
      case 'cast': a = ev(e.e, C); return e.ty === 'entier' ? Math.trunc(a) : a;
      case 'var': a = C.v[e.n]; if (a === undefined) throw new Err('« ' + e.n + ' » n\'a pas encore de valeur : il faut l\'initialiser avant de l\'utiliser.', e.l); return a;
      case 'idx': a = caseDe(e, C); b = a.t.c[a.i]; if (b === undefined) throw new Err('La case ' + nomDe(e, C) + ' n\'a pas encore de valeur.', e.l); return b;
      case 'appel': return appeler(e, C);
      case 'bin':
        a = ev(e.g, C);
        if (e.o === 'et') return a && ev(e.d, C);
        if (e.o === 'ou') return a || ev(e.d, C);
        b = ev(e.d, C);
        switch (e.o) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b;
          case '/': case 'div': case 'mod': if (b === 0) throw new Err('Division par zéro.', e.l); return e.o === '/' ? a / b : e.o === 'div' ? Math.trunc(a / b) : (a % b) || 0;
          case '=': return a === b; case '≠': return a !== b; case '<': return a < b; case '≤': return a <= b; case '>': return a > b; case '≥': return a >= b;
        }
    }
  }
  function appeler(e, C) {
    var a = e.a.map(function (x) { return ev(x, C); }), f = P.F[e.n];
    tick(e.l);
    if (!f) { try { return PRE[e.n].f.apply(null, a); } catch (m) { throw typeof m === 'string' ? new Err(m, e.l) : m; } }
    if (++prof > 500) throw new Err('Trop d\'appels imbriqués : la fonction ' + e.n + ' s\'appelle elle-même sans s\'arrêter.', e.l);
    var N = cadre(f, a), r = { l: f.lf, set: {} };
    f.p.forEach(function (d, i) { if (!/\[\]$/.test(d.ty)) r.set[N.nom + d.n] = fmt(a[i], d.ty); });
    tr(r);
    var R = bloc(f.b, N); prof--;
    if (f.ret && !R) throw new Err('La fonction ' + e.n + ' est arrivée à fin sans passer par un retourne.', f.fin);
    return R ? R.v : undefined;
  }
  function lireVal(ty, l) {
    if (!ent.length) throw new Err('Le programme attend une valeur au clavier (lire), mais il n\'y en a plus. Ajoute des valeurs dans « Clavier ».', l);
    var s = String(ent.shift()).trim(), n;
    if (num(ty)) { n = Number(s.replace(',', '.')); if (s === '' || isNaN(n) || (ty === 'entier' && !Number.isInteger(n))) throw new Err('J\'attendais un ' + ty + ' au clavier, j\'ai reçu « ' + s + ' ».', l); return n; }
    if (ty === 'booléen') { s = deburr(s); if (s !== 'vrai' && s !== 'faux') throw new Err('Pour un booléen, tape vrai ou faux au clavier.', l); return s === 'vrai'; }
    s = s.replace(/^(["'])(.*)\1$/, '$2'); if (ty === 'caractère' && s.length !== 1) throw new Err('J\'attendais un seul caractère au clavier.', l); return s;
  }
  function bloc(L, C) { for (var i = 0; i < L.length; i++) { var r = ins(L[i], C); if (r) return r; } return null; }
  function ins(s, C) {
    var r = { l: s.l, set: {} }, x, R;
    tick(s.l);
    switch (s.k) {
      case 'aff': x = ev(s.e, C); mettre(s.v, x, C, s.l, r); tr(r); break;
      case 'lire': s.v.forEach(function (v) { mettre(v, lireVal(v.ty, s.l), C, s.l, r); }); tr(r); break;
      case 'ecr':
        x = s.e.map(function (e) { var i = e; while (i.k === 'par') i = i.e; return { s: fmt(ev(e, C), e.ty), fixe: i.k === 'lit' && (e.ty === 'chaîne' || e.ty === 'caractère'), ty: e.ty }; });
        sorties.push(x); if (sorties.length > 3000) throw new Err('Beaucoup trop d\'affichages : boucle infinie ?', s.l);
        r.out = x.map(function (y) { return y.s; }).join(''); tr(r); break;
      case 'si': x = ev(s.c, C); r.test = x; tr(r); return bloc(x ? s.a : s.s, C);
      case 'tq': while (true) { tick(s.l); x = ev(s.c, C); tr({ l: s.l, set: {}, test: x }); if (!x) return null; if ((R = bloc(s.b, C))) return R; } break;
      case 'pour':
        var a = ev(s.a, C), z = ev(s.z, C), p = ev(s.p, C); if (p === 0) throw new Err('Le pas ne peut pas être 0.', s.l);
        for (var i = a; p > 0 ? i <= z : i >= z; i += p) { tick(s.l); C.v[s.n] = i; var q = { l: s.l, set: {} }; q.set[C.nom + s.n] = String(i); tr(q); if ((R = bloc(s.b, C))) return R; }
        return null;
      case 'app': ev(s.e, C); break;
      case 'ret': x = ev(s.e, C); r.ret = fmt(x, s.e.ty); tr(r); return { v: x };
    }
    return null;
  }
  if (!P.main) throw new Err('Il n\'y a pas de programme à lancer, seulement des fonctions : ajoute variables … début … fin.', 1);
  var out = { sorties: sorties, trace: trace };
  try { bloc(P.main.b, cadre(P.main, [])); } catch (e) {
    if (!(e instanceof Err) && !(e instanceof RangeError)) throw e;
    out.erreur = e.msg || 'Trop d\'appels imbriqués.'; out.ligne = e.ligne;
  }
  return out;
}

/* indentation : obligatoire à l'examen */
function indentation(src, P) {
  var L = src.replace(/\t/g, '    ').split('\n'), R = [];
  function ind(l) { return /^\s*/.exec(L[l - 1] || '')[0].length; }
  function verif(B, o) {
    var ref = null, avant = 0;
    B.forEach(function (s) {
      if (s.l === o || ind(s.l) <= ind(o)) R.push(s.l);                 // sur la même ligne que alors / faire, ou pas décalée
      else if (ref === null) ref = ind(s.l); else if (ind(s.l) !== ref || s.l === avant) R.push(s.l);   // même décalage dans tout le bloc, une instruction par ligne
      avant = s.fin ? s.fin.l : s.l;
      if (s.k === 'si') { verif(s.a, s.l); if (s.ls) { if (s.ls !== s.l && ind(s.ls) !== ind(s.l) && L[s.ls - 1].trim().startsWith('sinon')) R.push(s.ls); verif(s.s, s.ls); } }
      if (s.k === 'tq' || s.k === 'pour') verif(s.b, s.l);
      if (s.fin && (s.fin.l === s.l || !/^\s*fin/i.test(L[s.fin.l - 1]) || ind(s.fin.l) !== ind(s.l))) R.push(s.fin.l);
    });
  }
  Object.keys(P.F).forEach(function (n) { verif(P.F[n].b, P.F[n].l); });
  if (P.main) verif(P.main.b, P.main.l);
  // variables, début et fin alignés ; déclarations décalées
  var tete = 0, decl = false;
  L.forEach(function (l, i) {
    var t = deburr(l.replace(/\/\/.*/, '').trim()).toLowerCase(), n = ind(i + 1); if (!t) return;
    if (/^(fonction|procedure|algorithme)\b/.test(t)) { tete = n; decl = false; } else if (/^(variables?|constantes?|debut|fin)\b/.test(t)) { if (n !== tete) R.push(i + 1); decl = /^[vc]/.test(t); } else if (decl && n <= tete) R.push(i + 1);
  });
  return R.filter(function (x, i) { return R.indexOf(x) === i; }).sort(function (a, b) { return a - b; });
}

function texte(sorties) {
  var brut = sorties.some(function (o) { return o.some(function (x) { return x.s.indexOf('\n') >= 0; }); });
  return sorties.map(function (o) { return o.map(function (x) { return x.s; }).join(''); }).join(brut ? '' : '\n');
}
function lancer(src, opt) {
  opt = opt || {};
  try {
    var P = parser(src);
    if (opt.principal) { var M = parser(opt.principal); P.main = M.main; }   // exercice « écris la fonction » : on ajoute notre programme
    verifier(P);
    var r = executer(P, opt);
    return { ok: !r.erreur, erreur: r.erreur, ligne: r.ligne, sorties: r.sorties, texte: texte(r.sorties), trace: r.trace, mal: indentation(src, opt.principal ? { F: P.F } : P) };
  } catch (e) {
    if (e instanceof RangeError) return { ok: false, erreur: 'Trop d\'appels imbriqués.', sorties: [], texte: '', trace: [], mal: [] };
    if (!(e instanceof Err)) throw e;
    return { ok: false, syntaxe: true, erreur: e.msg, ligne: e.ligne, sorties: [], texte: '', trace: [], mal: [] };
  }
}

/* ---------------------------------------------------------------- tests automatiques
   test = { e:[clavier], vals:[valeurs affichées] | mot:'…' | texte:'…' , prog:'programme ajouté' } ou { appel:'f(2)', r: 4 } */
function pareil(a, b) {
  a = String(a).trim(); b = String(b).trim(); if (a === b) return true;
  var x = Number(a), y = Number(b); return a !== '' && b !== '' && !isNaN(x) && !isNaN(y) && Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y));
}
function tester(src, t) {
  var nom = t.nom || (t.appel ? t.appel : t.e && t.e.length ? 'clavier : ' + t.e.join(', ') : 'exécution'), prog = t.prog, r;
  if (t.appel) prog = 'variables\n entier zz ;\ndébut\n écrire ' + t.appel + ' ;\nfin';
  r = lancer(src, { entrees: t.e, principal: prog });
  var att = t.appel ? [t.r] : t.vals, o = { nom: nom, r: r, attendu: att ? att.join(', ') : t.mot || t.texte };
  if (!r.ok) { o.ok = false; o.msg = (r.ligne ? 'ligne ' + r.ligne + ' : ' : '') + r.erreur; return o; }
  if (t.texte !== undefined) {
    var net = function (s) { return s.replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, ''); };
    o.ok = net(r.texte) === net(t.texte); o.obtenu = r.texte; return o;
  }
  if (t.mot) {
    var mots = function (s) { return ' ' + deburr(s).replace(/[^a-z0-9.]+/g, ' ').trim() + ' '; }, tx = mots(r.texte);
    o.ok = tx.indexOf(mots(t.mot)) >= 0 && !(t.pas || []).some(function (m) { return tx.indexOf(mots(m)) >= 0; }); o.obtenu = r.texte || '(rien)'; return o;
  }
  var v = []; (t.appel ? r.sorties.slice(-1) : r.sorties).forEach(function (l) { l.forEach(function (x) { if (!x.fixe) v.push(x.s); }); });
  v = v.filter(function (x) { return x.trim() !== ''; });
  var i = 0, trop = false, ent = (t.e || []).map(String);
  v.forEach(function (x) { if (i < att.length && pareil(x, att[i])) i++; else if (!ent.some(function (y) { return pareil(x, y); })) trop = true; });
  o.ok = i === att.length && !trop; o.obtenu = v.length ? v.join(', ') : 'aucune valeur affichée' + (r.texte ? ' (seulement du texte)' : '');
  return o;
}

G.Algo = { lancer: lancer, tester: tester, parser: parser, deburr: deburr };
})(typeof window !== 'undefined' ? window : globalThis);
