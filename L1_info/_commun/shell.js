/* Mini-terminal Linux dans le navigateur : les commandes du cours de Systèmes d'exploitation.
   var s = Shell.creer({ fichiers: {'/home/alice/f.txt': '...'}, reps: ['/tmp'], cwd: '/home/alice' }); s.exec('ls | wc -l') → { out, err, code } */
(function (G) {
'use strict';

/* ------------------------------------------------ expressions régulières POSIX → JavaScript */
var CL = { digit: '0-9', alpha: 'A-Za-zÀ-ÖØ-öø-ÿ', alnum: '0-9A-Za-zÀ-ÖØ-öø-ÿ', space: '\\s', upper: 'A-ZÀ-ÖØ-Þ', lower: 'a-zß-öø-ÿ', punct: '!-\\/:-@\\[-`{-~', blank: ' \\t', xdigit: '0-9A-Fa-f' };
function regex(m, ere, flags) {
  var r = '', i = 0;
  while (i < m.length) {
    var c = m[i];
    if (c === '[') {
      var j = i + 1, neg = m[j] === '^'; if (neg) j++;
      var s = '', prem = true;
      while (j < m.length && (m[j] !== ']' || prem)) {
        prem = false;
        var cl = /^\[:(\w+):\]/.exec(m.slice(j));
        if (cl) { if (!CL[cl[1]]) throw 'classe de caractères invalide [:' + cl[1] + ':]'; s += CL[cl[1]]; j += cl[0].length; continue; }
        s += /[\\\]\[^]/.test(m[j]) ? '\\' + m[j] : m[j]; j++;
      }
      if (j >= m.length) throw 'crochet [ non fermé';
      r += '[' + (neg ? '^' : '') + s + ']'; i = j + 1; continue;
    }
    if (c === '\\') {
      var n = m[i + 1]; if (n === undefined) throw 'antislash \\ final';
      if (!ere && '(){}|+?'.indexOf(n) >= 0) r += n; else if (/[1-9wWsSbB]/.test(n)) r += '\\' + n; else if (n === 'n' || n === 't') r += '\\' + n; else r += '\\' + n.replace(/[A-Za-z]/, '$&');
      i += 2; continue;
    }
    if (!ere && '(){}|+?'.indexOf(c) >= 0) { r += '\\' + c; i++; continue; }
    if (!ere && c === '*' && (r === '' || r === '^')) { r += '\\*'; i++; continue; }
    if (ere && c === '{' && !/^\{\d*(,\d*)?\}/.test(m.slice(i))) { r += '\\{'; i++; continue; }
    if (c === '}' && !/\{\d*(,\d*)?$/.test(r)) { r += '\\}'; i++; continue; }
    r += c === '/' ? '\\/' : c; i++;
  }
  try { return new RegExp(r, flags || ''); } catch (e) { throw 'expression régulière invalide : ' + m; }
}

/* ------------------------------------------------ analyse de la ligne de commande */
function lex(src) {
  var T = [], i = 0;
  function dollar(q) { // sur un $ : renvoie un morceau
    var r = src.slice(i), m;
    if (r.startsWith('$(')) {
      var n = 1, j = i + 2, q1 = null;
      while (j < src.length && n) { var c = src[j]; if (q1) { if (c === q1) q1 = null; } else if (c === "'" || c === '"') q1 = c; else if (c === '(') n++; else if (c === ')') n--; j++; }
      if (n) throw 'parenthèse de $( non fermée'; var s = src.slice(i + 2, j - 1); i = j; return { t: 'cmd', v: s, q: q };
    }
    if ((m = /^\$\{(\w+|#)\}/.exec(r)) || (m = /^\$([A-Za-z_]\w*|[0-9#?@*])/.exec(r))) { i += m[0].length; return { t: 'var', v: m[1], q: q }; }
    i++; return { t: 'lit', v: '$', q: true };
  }
  while (i < src.length) {
    var c = src[i];
    if (c === '\n') { T.push({ op: ';' }); i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    var m = /^(2>&1|2>>|2>|&&|\|\||>>|[|;<>&])/.exec(src.slice(i));
    if (m) { if (m[0] === '&') throw 'les tâches en arrière-plan (&) ne sont pas gérées ici'; T.push({ op: m[0] }); i += m[0].length; continue; }
    if ((c === '{' || c === '}') && /^[{}](\s|;|$)/.test(src.slice(i))) { T.push({ op: c }); i++; continue; }
    if (c === '(' || c === ')') throw "erreur de syntaxe près de « " + c + " » (as-tu oublié des apostrophes autour du motif ?)";
    var W = [];
    while (i < src.length && !/[\s|;<>&()]/.test(src[i])) {
      c = src[i];
      if (c === "'") { var j = src.indexOf("'", i + 1); if (j < 0) throw "apostrophe ' non fermée"; W.push({ t: 'lit', v: src.slice(i + 1, j), q: true }); i = j + 1; }
      else if (c === '"') {
        i++; W.push({ t: 'lit', v: '', q: true }); var b = '';
        while (true) {
          if (i >= src.length) throw 'guillemet " non fermé';
          if (src[i] === '"') { i++; break; }
          if (src[i] === '\\' && /["\\$`]/.test(src[i + 1] || '')) { b += src[i + 1]; i += 2; }
          else if (src[i] === '$') { W.push({ t: 'lit', v: b, q: true }); b = ''; W.push(dollar(true)); }
          else b += src[i++];
        }
        W.push({ t: 'lit', v: b, q: true });
      }
      else if (c === '\\') { W.push({ t: 'lit', v: src[i + 1] || '', q: true }); i += 2; }
      else if (c === '$') W.push(dollar(false));
      else { W.push({ t: 'lit', v: c, q: false }); i++; }
    }
    T.push({ mot: W });
  }
  return T;
}
function analyser(src) {
  var T = lex(src), p = 0;
  function op(o) { return T[p] && T[p].op === o; }
  function liste(fin) {
    var L = [], lien = ';';
    while (p < T.length && !op(fin)) {
      if (op(';')) { p++; lien = ';'; continue; }
      L.push({ lien: lien, tube: tube() }); lien = ';';
      if (op('&&') || op('||')) { lien = T[p++].op; if (p >= T.length) throw 'commande attendue après ' + lien; }
      else if (p < T.length && !op(';') && !op(fin)) throw 'erreur de syntaxe près de « ' + (T[p].op || '?') + ' »';
    }
    return L;
  }
  function tube() { var r = [simple()]; while (op('|')) { p++; r.push(simple()); } return r; }
  function simple() {
    var c = { mots: [], red: [] };
    if (op('{')) { p++; c.groupe = liste('}'); if (!op('}')) throw 'accolade } manquante'; p++; }
    while (p < T.length) {
      if (T[p].mot) { if (c.groupe) throw 'erreur de syntaxe après }'; c.mots.push(T[p++].mot); }
      else if (/^(2?>>?|<|2>&1)$/.test(T[p].op)) { var o = T[p++].op; if (o === '2>&1') { c.red.push({ o: o }); continue; } if (!T[p] || !T[p].mot) throw 'il manque le nom du fichier après ' + o; c.red.push({ o: o, f: T[p++].mot }); }
      else break;
    }
    if (!c.mots.length && !c.red.length && !c.groupe) throw 'erreur de syntaxe près de « ' + (T[p] ? T[p].op : 'la fin de la ligne') + ' »';
    return c;
  }
  return liste('fin');
}

/* ------------------------------------------------ outils texte */
function lignes(s) { if (s === '') return []; var l = s.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; }
function joindre(l) { return l.length ? l.join('\n') + '\n' : ''; }
function cmpC(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
function nombre(s) { var m = /^\s*-?\d*\.?\d+/.exec(s) || /^\s*-?\d+/.exec(s); return m ? parseFloat(m[0]) : 0; }
function octets(s) { return new TextEncoder().encode(s).length; }
/* options : opts('dfs', args) avec valeurs pour les lettres suivies de : */
function options(spec, args, nom) {
  var o = {}, r = [], i;
  for (i = 0; i < args.length; i++) {
    var a = args[i];
    if (a === '--') { r = r.concat(args.slice(i + 1)); break; }
    if (a[0] !== '-' || a === '-') { r.push(a); continue; }
    if (/^-\d+$/.test(a) && spec.indexOf('n:') >= 0) { o.n = a.slice(1); continue; }
    for (var j = 1; j < a.length; j++) {
      var k = spec.indexOf(a[j]);
      if (k < 0 || a[j] === ':') throw 'option invalide -- « ' + a[j] + ' »';
      if (spec[k + 1] === ':') { var v = a.slice(j + 1) || args[++i]; if (v === undefined) throw 'l\'option -' + a[j] + ' attend une valeur'; if (a[j] === 'k' || a[j] === 'e') (o[a[j]] = o[a[j]] || []).push(v); else o[a[j]] = v; break; }
      o[a[j]] = true;
    }
  }
  o._ = r; return o;
}
function plages(s) {
  return s.split(',').map(function (x) { var m = /^(\d*)(-?)(\d*)$/.exec(x); if (!m || (!m[1] && !m[3]) || m[1] === '0') throw 'liste de champs invalide : ' + s; return [+(m[1] || 1), m[2] ? +(m[3] || 1e9) : +m[1]]; });
}
function dans(P, n) { return P.some(function (p) { return n >= p[0] && n <= p[1]; }); }

/* ------------------------------------------------ mini-awk */
function awk(prog, fs, vars, entrees) {
  var T = [], i = 0, p = 0, out = '';
  while (i < prog.length) {
    var r = prog.slice(i), m, av = T[T.length - 1];
    if ((m = /^([ \t\r]+|#[^\n]*|\\\n)/.exec(r))) { i += m[0].length; if (av) av.esp = true; continue; }
    if (r[0] === '\n') { T.push({ k: 'nl', v: ';' }); i++; continue; }
    if (r[0] === '"') { m = /^"((?:\\.|[^"\\])*)"/.exec(r); if (!m) throw 'chaîne non fermée'; T.push({ k: 's', v: m[1].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\(.)/g, '$1') }); i += m[0].length; continue; }
    if (r[0] === '/' && !(av && (av.k === 'n' || av.k === 'id' || av.v === ')' || av.v === ']'))) { m = /^\/((?:\\.|[^\/\\])*)\//.exec(r); if (!m) throw 'expression régulière non fermée'; T.push({ k: 're', v: m[1].replace(/\\\//g, '/') }); i += m[0].length; continue; }
    if ((m = /^(\d+\.?\d*|\.\d+)/.exec(r))) { T.push({ k: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_]\w*/.exec(r))) { T.push({ k: 'id', v: m[0], ap: prog[i + m[0].length] === '(' }); i += m[0].length; continue; }
    if ((m = /^(\+\+|--|[-+*\/%]=|==|!=|<=|>=|&&|\|\||!~|[-+*\/%<>=!~?:,;(){}\[\]$])/.exec(r))) { T.push({ k: 'o', v: m[0] }); i += m[0].length; continue; }
    throw 'erreur de syntaxe près de « ' + r.slice(0, 8) + ' »';
  }
  function C(v) { return T[p] && T[p].v === v && (T[p].k === 'o' || T[p].k === 'nl' || T[p].k === 'id'); }
  function P(v) { if (C(v)) { p++; return true; } return false; }
  function V(v) { if (!P(v)) throw 'erreur de syntaxe : « ' + v + ' » attendu' + (T[p] ? ' près de « ' + T[p].v + ' »' : ' à la fin'); }
  function nl() { while (T[p] && (T[p].k === 'nl' || C(';'))) p++; }
  function nl1() { while (T[p] && T[p].k === 'nl') p++; }
  var sansSup = 0, sansIn = 0;
  function E() {
    var g = tern();
    if (T[p] && T[p].k === 'o' && /^([-+*\/%]?=)$/.test(T[p].v)) { if (['v', 'f', 'a'].indexOf(g.k) < 0) throw 'affectation impossible ici'; var o = T[p++].v; return { k: '=', o: o[0], g: g, d: E(), s: o.length === 1 }; }
    return g;
  }
  function tern() { var c = ou(); if (P('?')) { var a = E(); V(':'); return { k: '?', c: c, a: a, b: E() }; } return c; }
  function ou() { var g = et_(); while (P('||')) { nl1(); g = { k: '||', g: g, d: et_() }; } return g; }
  function et_() { var g = in_(); while (P('&&')) { nl1(); g = { k: '&&', g: g, d: in_() }; } return g; }
  function in_() { var g = mt(); while (!sansIn && P('in')) g = { k: 'in', c: g, t: T[p++].v }; return g; }
  function mt() { var g = cp(); while (C('~') || C('!~')) g = { k: '~', n: T[p++].v === '!~', g: g, d: cp() }; return g; }
  function cp() { var g = cat(); if (T[p] && T[p].k === 'o' && /^(<|<=|==|!=|>=|>)$/.test(T[p].v) && !(sansSup && T[p].v === '>')) g = { k: 'c', o: T[p++].v, g: g, d: cat() }; return g; }
  function cat() { var g = ad(); while (T[p] && (T[p].k === 'n' || T[p].k === 's' || T[p].k === 'id' && T[p].v !== 'in' || T[p].k === 'o' && /^(\$|\(|!|\+\+|--)$/.test(T[p].v))) g = { k: 'cat', g: g, d: ad() }; return g; }
  function ad() { var g = mu(); while (C('+') || C('-')) g = { k: 'm', o: T[p++].v, g: g, d: mu() }; return g; }
  function mu() { var g = un(); while (C('*') || C('/') || C('%')) g = { k: 'm', o: T[p++].v, g: g, d: un() }; return g; }
  function un() { if (P('!')) return { k: '!', e: un() }; if (P('-')) return { k: 'm', o: '-', g: { k: 'n', v: 0 }, d: un() }; if (P('+')) return un(); return po(); }
  function po() { if (C('++') || C('--')) { var o = T[p++].v; return { k: 'pre', o: o[0], g: pr() }; } var g = pr(); if (['v', 'f', 'a'].indexOf(g.k) >= 0 && (C('++') || C('--'))) return { k: 'post', o: T[p++].v[0], g: g }; return g; }
  function pr() {
    var t = T[p++]; if (!t) throw 'expression incomplète';
    if (t.k === 'n') return { k: 'n', v: t.v }; if (t.k === 's') return { k: 's', v: t.v }; if (t.k === 're') return { k: 're', v: t.v };
    if (t.v === '$' && t.k === 'o') return { k: 'f', i: (C('++') || C('--')) ? po() : pr() };
    if (t.v === '(') { var a = sansSup, b = sansIn; sansSup = 0; sansIn = 0; var e = E(); V(')'); sansSup = a; sansIn = b; return { k: 'p', e: e }; }
    if (t.k === 'id') {
      if (C('(') && (t.ap || t.v === 'length')) { p++; var L = [], s1 = sansSup; sansSup = 0; if (!C(')')) do L.push(E()); while (P(',')); V(')'); sansSup = s1; return { k: 'fn', n: t.v, a: L }; }
      if (t.v === 'length') return { k: 'fn', n: 'length', a: [] };
      if (P('[')) { var I = [E()]; while (P(',')) I.push(E()); V(']'); return { k: 'a', n: t.v, i: I }; }
      return { k: 'v', n: t.v };
    }
    throw 'erreur de syntaxe près de « ' + t.v + ' »';
  }
  function bloc() { V('{'); var L = []; nl(); while (!C('}')) { if (!T[p]) throw 'accolade } manquante'; L.push(S()); nl(); } p++; return { k: 'bl', L: L }; }
  function simpleS() {
    if (C('print') || C('printf')) { var f = T[p++].v, L = [], par = false; sansSup = 1; if (T[p] && !C(';') && !C('}') && T[p].k !== 'nl') do L.push(E()); while (P(',')); sansSup = 0; if (C('>')) throw 'la redirection dans awk n\'est pas gérée ici : redirige la commande entière'; return { k: f, L: L }; }
    return { k: 'e', e: E() };
  }
  function S() {
    if (C('{')) return bloc();
    if (P('if')) { V('('); var c = E(); V(')'); nl1(); var a = S(), q = p; nl(); if (P('else')) { nl1(); return { k: 'if', c: c, a: a, b: S() }; } p = q; return { k: 'if', c: c, a: a }; }
    if (P('while')) { V('('); var w = E(); V(')'); nl1(); return { k: 'wh', c: w, b: S() }; }
    if (P('for')) {
      V('('); if (T[p + 1] && T[p + 1].v === 'in' && T[p + 1].k === 'id') { var v = T[p].v, t = T[p + 2].v; p += 3; V(')'); nl1(); return { k: 'fi', v: v, t: t, b: S() }; }
      var x = C(';') ? null : simpleS(); V(';'); var y = C(';') ? null : E(); V(';'); var z = C(')') ? null : simpleS(); V(')'); nl1(); return { k: 'fo', a: x, c: y, z: z, b: S() };
    }
    if (P('next')) return { k: 'next' };
    return simpleS();
  }
  var R = []; nl();
  while (p < T.length) { var g = {}; if (P('BEGIN')) g.t = 'B'; else if (P('END')) g.t = 'E'; else if (!C('{')) g.c = E(); if (C('{')) g.a = bloc(); else if (g.t) throw g.t === 'B' ? 'BEGIN attend { … }' : 'END attend { … }'; R.push(g); nl(); }

  var X = { NR: 0, NF: 0, FS: fs === undefined ? ' ' : fs, OFS: ' ', ORS: '\n' }, A = {}, F = [''], pas = 0;
  Object.keys(vars).forEach(function (k) { X[k] = SN(vars[k]); });
  function SN(s) { return typeof s === 'string' && /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(s) ? { sn: s } : s; }   // « chaîne numérique »
  function st(v) { if (v === undefined) return ''; if (typeof v === 'object') return v.sn; if (typeof v === 'number') return Number.isInteger(v) ? String(v) : g6(v); return v; }
  function g6(v) { var s = v.toPrecision(6); if (/e/.test(s)) { return s.replace(/\.?0+e/, 'e').replace(/e([-+])(\d)$/, 'e$10$2'); } return s.replace(/\.?0+$/, ''); }
  function nb(v) { if (v === undefined) return 0; if (typeof v === 'number') return v; var m = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(st(v)); return m ? parseFloat(m[0]) : 0; }
  function vr(v) { return v === undefined ? false : typeof v === 'string' ? v !== '' : nb(v) !== 0; }
  function couper(s, f) { if (s === '') return []; if (f === ' ') { s = s.trim(); return s ? s.split(/\s+/) : []; } return s.split(f.length === 1 && f !== ' ' ? f : regex(f, true)); }
  function ligne(s) { F = [s].concat(couper(s, st(X.FS))); X.NF = F.length - 1; }
  function re(e) { return regex(e.k === 're' ? e.v : st(ev(e)), true); }
  function cle(e) { return e.i.map(function (x) { return st(ev(x)); }).join('\x1c'); }
  function get(e) { if (e.k === 'v') return X[e.n]; if (e.k === 'f') { var n = nb(ev(e.i)); return n === 0 ? F[0] : n <= X.NF ? SN(F[n]) : undefined; } return (A[e.n] = A[e.n] || {})[cle(e)]; }
  function set(e, v) {
    if (e.k === 'v') X[e.n] = v; else if (e.k === 'a') (A[e.n] = A[e.n] || {})[cle(e)] = v;
    else { var n = nb(ev(e.i)); if (n === 0) ligne(st(v)); else { while (F.length <= n) F.push(''); F[n] = st(v); X.NF = F.length - 1; F[0] = F.slice(1).join(st(X.OFS)); } }
    return v;
  }
  function ev(e) {
    var a, b;
    switch (e.k) {
      case 'n': case 's': return e.v; case 're': return regex(e.v, true).test(F[0]) ? 1 : 0; case 'p': return ev(e.e);
      case 'v': case 'f': case 'a': return get(e);
      case '=': b = ev(e.d); return set(e.g, e.s ? b : ar(e.o, nb(get(e.g)), nb(b)));
      case '?': return vr(ev(e.c)) ? ev(e.a) : ev(e.b); case '||': return vr(ev(e.g)) || vr(ev(e.d)) ? 1 : 0; case '&&': return vr(ev(e.g)) && vr(ev(e.d)) ? 1 : 0; case '!': return vr(ev(e.e)) ? 0 : 1;
      case 'in': return A[e.t] && Object.prototype.hasOwnProperty.call(A[e.t], st(ev(e.c))) ? 1 : 0;
      case '~': return re(e.d).test(st(ev(e.g))) !== e.n ? 1 : 0;
      case 'c': a = ev(e.g); b = ev(e.d); var N = typeof a !== 'string' && typeof b !== 'string', c = N ? nb(a) - nb(b) : cmpC(st(a), st(b));
        return { '<': c < 0, '<=': c <= 0, '==': c === 0, '!=': c !== 0, '>': c > 0, '>=': c >= 0 }[e.o] ? 1 : 0;
      case 'cat': a = st(ev(e.g)); return a + st(ev(e.d)); case 'm': a = nb(ev(e.g)); return ar(e.o, a, nb(ev(e.d)));
      case 'pre': return set(e.g, nb(get(e.g)) + (e.o === '+' ? 1 : -1)); case 'post': a = nb(get(e.g)); set(e.g, a + (e.o === '+' ? 1 : -1)); return a;
      case 'fn':
        if (e.n === 'length') return e.a.length ? st(ev(e.a[0])).length : F[0].length;
        if (e.n === 'split') { a = couper(st(ev(e.a[0])), e.a[2] ? st(ev(e.a[2])) : st(X.FS)); A[e.a[1].n] = {}; a.forEach(function (x, i) { A[e.a[1].n][i + 1] = SN(x); }); return a.length; }
        if (e.n === 'sub' || e.n === 'gsub') { var r = regex(e.a[0].k === 're' ? e.a[0].v : st(ev(e.a[0])), true, 'g'), n = 0, w = e.a[2] || { k: 'f', i: { k: 'n', v: 0 } }, R1 = st(ev(e.a[1])); a = st(get(w)).replace(r, function (x) { if (n && e.n === 'sub') return x; n++; return R1.replace(/&/g, function () { return x; }); }); if (n) set(w, a); return n; }
        var g = e.a.map(ev);
        switch (e.n) { case 'substr': a = Math.round(nb(g[1])); b = g.length > 2 ? a + Math.round(nb(g[2])) : 1e9; return st(g[0]).slice(Math.max(a, 1) - 1, Math.max(b - 1, 0)); case 'toupper': return st(g[0]).toUpperCase(); case 'tolower': return st(g[0]).toLowerCase(); case 'int': return Math.trunc(nb(g[0])); case 'index': return st(g[0]).indexOf(st(g[1])) + 1; case 'sqrt': return Math.sqrt(nb(g[0])); case 'sprintf': return printf(st(g[0]), g.slice(1).map(st)); }
        throw 'fonction inconnue : ' + e.n;
    }
  }
  function ar(o, a, b) { if ((o === '/' || o === '%') && b === 0) throw 'division par zéro'; return o === '+' ? a + b : o === '-' ? a - b : o === '*' ? a * b : o === '/' ? a / b : a % b; }
  var NEXT = {};
  function ex(s) {
    if (++pas > 200000) throw 'boucle infinie ?';
    switch (s.k) {
      case 'bl': s.L.forEach(ex); break; case 'e': ev(s.e); break; case 'next': throw NEXT;
      case 'print': out += (s.L.length ? s.L.map(function (e) { return st(ev(e)); }).join(st(X.OFS)) : F[0]) + st(X.ORS); break;
      case 'printf': var a = s.L.map(ev); out += printf(st(a[0]), a.slice(1).map(st)); break;
      case 'if': if (vr(ev(s.c))) ex(s.a); else if (s.b) ex(s.b); break; case 'wh': while (vr(ev(s.c))) ex(s.b); break;
      case 'fo': if (s.a) ex(s.a); while (!s.c || vr(ev(s.c))) { ex(s.b); if (s.z) ex(s.z); } break;
      case 'fi': Object.keys(A[s.t] || {}).forEach(function (k) { X[s.v] = SN(k); ex(s.b); }); break;
    }
  }
  R.forEach(function (r) { if (r.t === 'B') ex(r.a); });
  if (R.some(function (r) { return r.t !== 'B'; })) {
    entrees().forEach(function (l) { X.NR++; ligne(l); try { R.forEach(function (r) { if (r.t || (r.c && !vr(ev(r.c)))) return; if (r.a) ex(r.a); else out += F[0] + '\n'; }); } catch (e) { if (e !== NEXT) throw e; } });
    R.forEach(function (r) { if (r.t === 'E') ex(r.a); });
  }
  return out;
}
function printf(f, a) {
  var i = 0, r = '';
  f = f.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  function tour() { return f.replace(/%(-?)(0?)(\d*)(?:\.(\d+))?([sdif%c])/g, function (_, g, z, w, d, c) { if (c === '%') return '%'; var v = a[i++]; if (v === undefined) v = ''; if (c === 'd' || c === 'i') v = String(Math.trunc(nombre(v))); if (c === 'f') v = nombre(v).toFixed(d === undefined ? 6 : +d); if (c === 's' && d !== undefined) v = v.slice(0, +d); return g ? v.padEnd(+w) : v.padStart(+w, z ? '0' : ' '); }); }
  do { var av = i; r += tour(); } while (i < a.length && i > av);
  return r;
}

/* ------------------------------------------------ mini-sed */
function sed(scripts, ere, L, muet) {
  var C = [];
  scripts.join('\n').split('').length; var s = scripts.join('\n'), i = 0;
  function adr() {
    var m = /^(\d+|\$)/.exec(s.slice(i)); if (m) { i += m[0].length; return m[0] === '$' ? { d: 1 } : { n: +m[0] }; }
    if (s[i] === '/') { var j = i + 1, r = ''; while (j < s.length && s[j] !== '/') { if (s[j] === '\\' && s[j + 1] === '/') { r += '/'; j += 2; } else if (s[j] === '\\') { r += s[j] + s[j + 1]; j += 2; } else r += s[j++]; } if (j >= s.length) throw 'motif / non fermé'; i = j + 1; return { re: regex(r, ere) }; }
    return null;
  }
  while (i < s.length) {
    if (/[\s;]/.test(s[i])) { i++; continue; }
    var c = { a: adr() }; if (c.a && s[i] === ',') { i++; c.b = adr(); if (!c.b) throw 'adresse attendue après la virgule'; }
    while (s[i] === ' ') i++; if (s[i] === '!') { c.neg = true; i++; }
    c.c = s[i++];
    if (c.c === 's') {
      var d = s[i++], part = ['', '']; if (d === undefined) throw 'commande « s » incomplète';
      for (var k = 0; k < 2; k++) { while (i < s.length && s[i] !== d) { if (s[i] === '\\' && i + 1 < s.length) { if (s[i + 1] === d) { part[k] += k === 0 && /[|+?(){}.*^$\[\]]/.test(d) ? '\\' + d : d; } else part[k] += s[i] + s[i + 1]; i += 2; } else part[k] += s[i++]; } if (i >= s.length) throw 'commande « s » inachevée : il manque un séparateur ' + d; i++; }
      var f = /^[gpiI0-9]*/.exec(s.slice(i))[0]; i += f.length; if (i < s.length && !/[\s;}]/.test(s[i])) throw 'option inconnue pour « s » : ' + s[i];
      c.re = regex(part[0], ere, 'g' + (/i/i.test(f) ? 'i' : '')); c.par = part[1]; c.g = f.indexOf('g') >= 0; c.p = f.indexOf('p') >= 0; c.no = +(/\d+/.exec(f) || [1])[0];
    } else if (c.c === 'y') { var q = s[i++], z = s.slice(i).split(q); if (z.length < 3 || z[0].length !== z[1].length) throw 'commande « y » invalide'; c.de = z[0]; c.vers = z[1]; i += z[0].length + z[1].length + 2; }
    else if (['p', 'd', 'q'].indexOf(c.c) < 0) throw 'commande inconnue : « ' + (c.c || 'rien') + ' »';
    C.push(c);
  }
  var out = [];
  function ok(a, n, l) { return a.n ? a.n === n : a.d ? n === L.length : a.re.test(l); }
  for (var n = 1; n <= L.length; n++) {
    var l = L[n - 1], sup = false, stop = false;
    for (var x = 0; x < C.length; x++) {
      var K = C[x], sel = true;
      if (K.a && !K.b) sel = ok(K.a, n, l);
      else if (K.b) { if (K.on) { if (K.b.n ? n >= K.b.n : ok(K.b, n, l)) K.on = false; } else if (ok(K.a, n, l)) K.on = !(K.b.n && K.b.n <= n); else sel = false; if (K.b.n && sel && K.a.n !== n && n > K.b.n) sel = false; }
      if (sel === !!K.neg) continue;
      if (K.c === 'd') { sup = true; break; }
      if (K.c === 'p') out.push(l);
      if (K.c === 'q') { stop = true; break; }
      if (K.c === 'y') l = l.split('').map(function (h) { var o = K.de.indexOf(h); return o < 0 ? h : K.vers[o]; }).join('');
      if (K.c === 's') { var nb = 0, fait = false; l = l.replace(K.re, function () { var g = arguments; nb++; if (K.g ? nb < K.no : nb !== K.no) return g[0]; fait = true; return K.par.replace(/\\([0-9nt&\\\/])|\\(.)|&/g, function (e, y, w) { return e === '&' ? g[0] : w ? w : y === 'n' ? '\n' : y === 't' ? '\t' : /\d/.test(y) ? g[+y] || '' : y; }); }); if (fait && K.p) out.push(l); }
    }
    if (!sup && !muet) out.push(l);
    if (stop) break;
  }
  return out;
}

/* ------------------------------------------------ le terminal */
function creer(cfg) {
  cfg = cfg || {};
  var home = cfg.home || '/home/alice', env = { HOME: home, USER: 'alice', PATH: '/usr/bin:/bin' };
  var fs = {}, cwd = cfg.cwd || home, code = 0, prof = 0;
  function rep(p) { if (!fs[p]) fs[p] = { d: 1, m: 493 }; }
  function parents(p) { var a = p.split('/').slice(1, -1), c = ''; rep('/'); a.forEach(function (x) { c += '/' + x; rep(c); }); }
  ['/home/alice/x', '/tmp/x', cwd + '/x'].concat((cfg.reps || []).map(function (r) { return r + '/x'; })).forEach(parents);
  Object.keys(cfg.fichiers || {}).forEach(function (f) { var v = cfg.fichiers[f]; parents(f); fs[f] = typeof v === 'string' ? { t: v, m: 420 } : { t: v.t, m: v.m }; });

  function abs(p) { if (p === '~') p = home; else if (p.startsWith('~/')) p = home + p.slice(1); var r = []; (p[0] === '/' ? p : cwd + '/' + p).split('/').forEach(function (x) { if (x === '..') r.pop(); else if (x && x !== '.') r.push(x); }); return '/' + r.join('/'); }
  function resoudre(p) { // vérifie que chaque répertoire traversé existe
    var q = p[0] === '/' ? '/' : cwd, L = p.split('/').filter(Boolean);
    for (var i = 0; i < L.length; i++) { if (!fs[q] || !fs[q].d) return null; q = L[i] === '..' ? par(q) : L[i] === '.' ? q : (q === '/' ? '' : q) + '/' + L[i]; }
    return q;
  }
  function par(p) { return p.replace(/\/[^\/]*$/, '') || '/'; }
  function nom(p) { return p.replace(/\/+$/, '').replace(/^.*\//, '') || '/'; }
  function noeud(p) { if (p === '') return undefined; var q = resoudre(p); return q === null ? undefined : fs[q] && (/\/$/.test(p) && !fs[q].d ? undefined : fs[q]); }
  function enfants(d) { var pre = d === '/' ? '/' : d + '/'; return Object.keys(fs).filter(function (f) { return f !== '/' && f.startsWith(pre) && f.slice(pre.length).indexOf('/') < 0; }).map(nom).sort(cmpC); }
  function lire(p) { var n = noeud(p); if (!n) throw p + ': Aucun fichier ou dossier de ce nom'; if (n.d) throw p + ': est un dossier'; if (!(n.m & 256)) throw p + ': Permission non accordée'; return n.t; }
  function ecrire(p, t, ajout) {
    var q = resoudre(p), n = q && fs[q];
    if (!q || !fs[par(q)] || !fs[par(q)].d || /\/$/.test(p) && !n) throw p + ': Aucun fichier ou dossier de ce nom'; if (n && n.d) throw p + ': est un dossier'; if (n && !(n.m & 128)) throw p + ': Permission non accordée';
    if (n) n.t = ajout ? n.t + t : t; else fs[q] = { t: t, m: 420 };
  }
  function supprimer(q) { Object.keys(fs).forEach(function (f) { if (f === q || f.startsWith(q + '/')) delete fs[f]; }); }
  function copier(a, b) { Object.keys(fs).forEach(function (f) { if (f === a || f.startsWith(a + '/')) fs[b + f.slice(a.length)] = Object.assign({}, fs[f]); }); }

  /* développement : variables, $(…), découpage en mots, jokers */
  function valeur(m, P) { if (m.t === 'cmd') { var r = executer(m.v, P, ''); P.err += r.err; code = r.code; return r.out.replace(/\n+$/, ''); } if (m.v === '#') return String(P.args.length); if (m.v === '?') return String(code); if (m.v === '@' || m.v === '*') return P.args.join(' '); if (/^\d+$/.test(m.v)) return +m.v ? P.args[m.v - 1] || '' : P.nom; return env[m.v] === undefined ? '' : env[m.v]; }
  function developper(W, P, brut) {
    var mots = [], cour = null;       // cour : liste de {c, q}
    function aj(s, q) { cour = cour || []; s.split('').forEach(function (c) { cour.push({ c: c, q: q }); }); }
    W = W.slice(); if (W[0] && W[0].t === 'lit' && !W[0].q && W[0].v === '~' && (!W[1] || (W[1].t === 'lit' && W[1].v === '/'))) W[0] = { t: 'lit', v: home, q: true };
    W.forEach(function (m) {
      if (m.t === 'lit') { aj(m.v, m.q); return; }
      var v = valeur(m, P);
      if (m.q || brut) { aj(v, true); return; }
      v.split(/(\s+)/).forEach(function (x) { if (x === '') return; if (/^\s+$/.test(x)) { if (cour) mots.push(cour); cour = null; } else aj(x, false); });
    });
    if (cour) mots.push(cour);
    if (brut) return mots.length ? mots[0].map(function (x) { return x.c; }).join('') : '';
    var R = [];
    mots.forEach(function (w) {
      var s = w.map(function (x) { return x.c; }).join('');
      if (w.some(function (x) { return !x.q && /[*?\[]/.test(x.c); })) { var g = jokers(w); if (g.length) { R = R.concat(g); return; } }
      R.push(s);
    });
    return R;
  }
  function jokers(w) {
    var seg = [[]]; w.forEach(function (x) { if (x.c === '/') seg.push([]); else seg[seg.length - 1].push(x); });
    var C = [w[0].c === '/' ? '/' : '']; if (C[0] === '/') seg.shift();
    seg.forEach(function (sg, i) {
      var fin = i === seg.length - 1, N = [], lit = sg.map(function (x) { return x.c; }).join('');
      if (!sg.some(function (x) { return !x.q && /[*?\[]/.test(x.c); })) { C.forEach(function (b) { var p = b + lit; if (lit === '' && fin) { if (noeud(b) && noeud(b).d) N.push(b); } else if (noeud(p)) N.push(p + (fin ? '' : '/')); }); C = N; return; }
      var r = '^', k = 0;
      while (k < sg.length) {
        var x = sg[k];
        if (!x.q && x.c === '*') r += '[^/]*'; else if (!x.q && x.c === '?') r += '[^/]';
        else if (!x.q && x.c === '[') { var j = k + 1, s = ''; if (sg[j] && /[!^]/.test(sg[j].c)) { s = '^'; j++; } var d0 = j; while (j < sg.length && (sg[j].c !== ']' || j === d0)) { s += /[\\\]\[]/.test(sg[j].c) ? '\\' + sg[j].c : sg[j].c; j++; } if (j >= sg.length) r += '\\['; else { r += '[' + s + ']'; k = j; } }
        else r += x.c.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); k++;
      }
      r = new RegExp(r + '$'); C.forEach(function (b) { var d = b === '' ? cwd : resoudre(b); if (!d || !fs[d] || !fs[d].d) return; enfants(d).forEach(function (n) { if (n[0] === '.' && lit[0] !== '.') return; if (r.test(n) && (fin || fs[(d === '/' ? '' : d) + '/' + n].d)) N.push(b + n + (fin ? '' : '/')); }); });
      C = N;
    });
    return C.sort(cmpC);
  }

  /* exécution */
  function executer(src, P, entree) {
    if (++prof > 30) { prof--; throw 'trop de scripts imbriqués'; }
    try { return listeCmd(analyser(src), P, entree); } finally { prof--; }
  }
  function listeCmd(L, P, entree) {
    var out = '', err = ''; code = 0;
    L.forEach(function (x) {
      if (x.lien === '&&' && code !== 0 || x.lien === '||' && code === 0) return;
      var flux = entree; x.tube.forEach(function (c, i) { var sauve = x.tube.length > 1 ? [cwd, Object.assign({}, env)] : null, r = commande(c, P, flux); if (sauve) { cwd = sauve[0]; env = sauve[1]; } flux = r.out; err += r.err; code = r.code; });
      out += flux;
    });
    return { out: out, err: err, code: code };
  }
  function commande(c, P, entree) {
    var r, args = [], aff = []; P.err = '';
    try {
      var red = c.red.map(function (x) { return { o: x.o, f: x.f && developper(x.f, P)[0] }; });
      if (!c.groupe) c.mots.forEach(function (W) {
        if (!args.length) { var s = '', k = 0; while (k < W.length && W[k].t === 'lit' && !W[k].q && W[k].v !== '=') s += W[k++].v; if (k < W.length && W[k].t === 'lit' && !W[k].q && W[k].v === '=' && /^[A-Za-z_]\w*$/.test(s)) { aff.push([s, W.slice(k + 1)]); return; } }
        args = args.concat(developper(W, P));
      });
      red.forEach(function (x) { if (x.o === '<') entree = lire(x.f); else if (x.o === '>' || x.o === '2>') ecrire(x.f, ''); else if (x.f) ecrire(x.f, '', true); });   // > vide le fichier AVANT de lancer la commande
      if (c.groupe) r = listeCmd(c.groupe, P, entree);
      else if (!args.length) { aff.forEach(function (a) { var v = developper(a[1], P, true); env[a[0]] = v; }); r = { out: '', err: P.err, code: 0 }; P.err = ''; }
      else r = lancer(args, P, entree);
    } catch (e) { if (typeof e !== 'string') throw e; return { out: '', err: P.err + 'bash: ' + e + '\n', code: 1 }; }
    r.err = P.err + r.err; P.err = '';
    red = red || []; var fond = red.some(function (x) { return x.o === '2>&1'; });
    red.forEach(function (x) { if (x.o === '>' || x.o === '>>') { ecrire(x.f, r.out, true); r.out = ''; if (fond) { ecrire(x.f, r.err, true); r.err = ''; } } else if (x.o[0] === '2' && x.f) { ecrire(x.f, r.err, true); r.err = ''; } });
    if (fond) { r.out += r.err; r.err = ''; }
    return r;
  }
  function script(txt, nom0, args, entree) { return executer(txt.replace(/^#!.*/, ''), { args: args, nom: nom0, err: '' }, entree); }
  function lancer(a, P, entree) {
    var n = a[0], f = CMD[n], io = { out: '', err: '', code: 0, in: entree };
    if (n.indexOf('/') >= 0) {
      var x = noeud(n); if (!x) return { out: '', err: 'bash: ' + n + ': Aucun fichier ou dossier de ce nom\n', code: 127 }; if (x.d) return { out: '', err: 'bash: ' + n + ': est un dossier\n', code: 126 };
      if (!(x.m & 64)) return { out: '', err: 'bash: ' + n + ': Permission non accordée\n', code: 126 };
      var s = env; env = Object.assign({}, env); try { return script(x.t, n, a.slice(1), entree); } finally { env = s; }
    }
    if (!Object.prototype.hasOwnProperty.call(CMD, n)) return { out: '', err: 'bash: ' + n + ': commande introuvable\n', code: 127 };
    try { f(a.slice(1), io); } catch (e) { if (typeof e !== 'string') throw e; io.err += n + ': ' + e + '\n'; io.code = n === 'grep' || n === 'ls' || n === 'awk' || n === 'sort' ? 2 : 1; }
    return io;
  }
  function chaque(L, io, nomC, fn) { L.forEach(function (x) { try { fn(x); } catch (e) { if (typeof e !== 'string') throw e; io.err += nomC + ': ' + e + '\n'; io.code = 1; } }); }
  function flux(L, io, nomC) { if (!L.length) return io.in; var t = ''; chaque(L, io, nomC, function (p) { t += p === '-' ? io.in : lire(p); }); return t; }
  function droits(m, d) { return (d ? 'd' : '-') + 'rwxrwxrwx'.split('').map(function (c, i) { return m & (256 >> i) ? c : '-'; }).join(''); }
  function cible(src, dest) { var d = noeud(dest); return d && d.d ? (abs(dest) === '/' ? '' : abs(dest)) + '/' + nom(abs(src)) : resoudre(dest); }

  var CMD = {
    pwd: function (a, io) { io.out = cwd + '\n'; },
    cd: function (a) { var p = a.length ? a[0] : home, n = noeud(p); if (a.length > 1) throw 'trop d\'arguments'; if (!n) throw p + ': Aucun fichier ou dossier de ce nom'; if (!n.d) throw p + ': N\'est pas un dossier'; cwd = resoudre(p); },
    ls: function (a, io) {
      var o = options('laR1hd', a), L = o._.length ? o._ : ['.'], F = [], D = [];
      function un(n, x) { return o.l ? droits(x.m, x.d) + ' 1 alice etudiants ' + String(x.d ? 4096 : octets(x.t)).padStart(5) + ' ' + n : n; }
      chaque(L, io, 'ls', function (p) { var x = noeud(p); if (!x) throw 'impossible d\'accéder à \'' + p + '\': Aucun fichier ou dossier de ce nom'; if (x.d && !o.d) D.push(p); else F.push([p, un(p, x)]); });
      if (io.code) io.code = 2;
      F = F.sort(function (x, y) { return cmpC(x[0], y[0]); }).map(function (x) { return x[1]; }); D.sort(cmpC);
      var B = []; if (F.length) B.push(joindre(F));
      D.forEach(function (p) { var q = resoudre(p), E = enfants(q); E = o.a ? ['.', '..'].concat(E) : E.filter(function (e) { return e[0] !== '.'; }); B.push((L.length > 1 ? p + ':\n' : '') + joindre(E.map(function (e) { return un(e, e === '.' ? fs[q] : e === '..' ? fs[par(q)] : fs[(q === '/' ? '' : q) + '/' + e]); }))); });
      io.out = B.join('\n');
    },
    cat: function (a, io) { var o = options('n', a), t = flux(o._, io, 'cat'); io.out = o.n ? joindre(lignes(t).map(function (l, i) { return String(i + 1).padStart(6) + '\t' + l; })) : t; },
    less: function (a, io) { io.out = flux(a, io, 'less'); },
    echo: function (a, io) { var n = false, e = false; while (a[0] && /^-[neE]+$/.test(a[0])) { if (a[0].indexOf('n') > 0) n = true; if (a[0].indexOf('e') > 0) e = true; a = a.slice(1); } var s = a.join(' '); if (e) s = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t'); io.out = s + (n ? '' : '\n'); },
    printf: function (a, io) { io.out = printf(a[0] || '', a.slice(1)); },
    mkdir: function (a, io) { var o = options('p', a); if (!o._.length) throw 'opérande manquant'; chaque(o._, io, 'mkdir', function (p) { var q = o.p ? abs(p) : resoudre(p); if (q && fs[q]) { if (o.p) return; throw 'impossible de créer le répertoire «' + p + '»: Le fichier existe'; } if (o.p) { parents(q + '/x'); return; } if (!q || !fs[par(q)]) throw 'impossible de créer le répertoire «' + p + '»: Aucun fichier ou dossier de ce nom'; rep(q); }); },
    touch: function (a, io) { if (!a.length) throw 'opérande de fichier manquant'; chaque(a, io, 'touch', function (p) { if (!noeud(p)) ecrire(p, ''); }); },
    cp: function (a, io) {
      var o = options('rRi', a), L = o._.slice(0, -1), d = o._[o._.length - 1]; if (!L.length) throw 'opérande de fichier manquant'; if (L.length > 1 && !(noeud(d) && noeud(d).d)) throw 'la cible \'' + d + '\' n\'est pas un répertoire';
      chaque(L, io, 'cp', function (s) { var x = noeud(s), c = cible(s, d), S = resoudre(s); if (!x) throw 'impossible d\'évaluer \'' + s + '\': Aucun fichier ou dossier de ce nom'; if (!c || !fs[par(c)] || (/\/$/.test(d) && !noeud(d) && !x.d)) throw 'impossible de créer \'' + d + '\': Aucun fichier ou dossier de ce nom'; if (c === S) throw '\'' + s + '\' et \'' + d + '\' identifient le même fichier'; if (x.d) { if (!o.r && !o.R) throw '-r non spécifié ; omission du répertoire \'' + s + '\''; copier(S, c); } else if (fs[c]) fs[c].t = x.t; else fs[c] = { t: x.t, m: x.m }; });
    },
    mv: function (a, io) {
      var o = options('if', a), L = o._.slice(0, -1), d = o._[o._.length - 1]; if (!L.length) throw 'opérande de fichier manquant'; if (L.length > 1 && !(noeud(d) && noeud(d).d)) throw 'la cible \'' + d + '\' n\'est pas un répertoire';
      chaque(L, io, 'mv', function (s) { var x = noeud(s), c = cible(s, d), S = resoudre(s); if (!x) throw 'impossible d\'évaluer \'' + s + '\': Aucun fichier ou dossier de ce nom'; if (!c || !fs[par(c)] || (/\/$/.test(d) && !noeud(d) && !x.d)) throw 'impossible de déplacer \'' + s + '\' vers \'' + d + '\': Aucun fichier ou dossier de ce nom'; if (c === S) throw '\'' + s + '\' et \'' + d + '\' identifient le même fichier'; if ((c + '/').startsWith(S + '/')) throw 'impossible de déplacer \'' + s + '\' vers un de ses sous-répertoires'; supprimer(c); copier(S, c); supprimer(S); });
    },
    rm: function (a, io) { var o = options('rRfi', a); if (!o._.length && !o.f) throw 'opérande manquant'; chaque(o._, io, 'rm', function (p) { var x = noeud(p), q = resoudre(p); if (!x) { if (o.f) return; throw 'impossible de supprimer \'' + p + '\': Aucun fichier ou dossier de ce nom'; } if (x.d && !o.r && !o.R) throw 'impossible de supprimer \'' + p + '\': est un dossier'; if ((cwd + '/').startsWith(q + '/')) throw 'refus de supprimer le répertoire courant'; supprimer(q); }); },
    rmdir: function (a, io) { if (!a.length) throw 'opérande manquant'; chaque(a, io, 'rmdir', function (p) { var x = noeud(p), q = resoudre(p); if (!x) throw 'échec de suppression de \'' + p + '\': Aucun fichier ou dossier de ce nom'; if (!x.d) throw 'échec de suppression de \'' + p + '\': N\'est pas un dossier'; if (enfants(q).length) throw 'échec de suppression de \'' + p + '\': Le dossier n\'est pas vide'; supprimer(q); }); },
    head: function (a, io) { var o = options('n:', a), n = parseInt(o.n === undefined ? 10 : o.n, 10); if (isNaN(n)) throw 'nombre de lignes incorrect'; plusieurs(o._, io, 'head', function (L) { return n < 0 ? L.slice(0, n) : L.slice(0, n); }); },
    tail: function (a, io) { var o = options('n:', a), v = o.n === undefined ? '10' : o.n, n = Math.abs(parseInt(v, 10)); if (isNaN(n)) throw 'nombre de lignes incorrect'; plusieurs(o._, io, 'tail', function (L) { return v[0] === '+' ? L.slice(Math.max(n, 1) - 1) : n ? L.slice(-n) : []; }); },
    wc: function (a, io) {
      var o = options('lwcm', a), tout = !(o.l || o.w || o.c || o.m), R = [], tot = [0, 0, 0];
      function un(t, nomF) { var v = [(t.match(/\n/g) || []).length, (t.match(/\S+/g) || []).length, octets(t)]; tot = tot.map(function (x, i) { return x + v[i]; }); R.push([v, nomF]); }
      if (!o._.length) un(io.in, ''); else chaque(o._, io, 'wc', function (p) { un(lire(p), p); }); if (o._.length > 1) R.push([tot, 'total']);
      var nb = tout ? 3 : (o.l ? 1 : 0) + (o.w ? 1 : 0) + (o.c || o.m ? 1 : 0), larg = nb === 1 && o._.length < 2 ? 1 : o._.length ? String(tot[2]).length : 7;
      io.out = joindre(R.map(function (r) { return r[0].filter(function (_, i) { return tout || (i === 0 && o.l) || (i === 1 && o.w) || (i === 2 && (o.c || o.m)); }).map(function (x) { return String(x).padStart(larg); }).join(' ') + (r[1] ? ' ' + r[1] : ''); }));
    },
    cut: function (a, io) {
      var o = options('d:f:c:s', a); if (!o.f && !o.c) throw 'il faut indiquer une liste de champs (-f) ou de caractères (-c)'; var P = plages(o.f || o.c), d = o.d === undefined ? '\t' : o.d; if (d.length !== 1) throw 'le délimiteur doit être un seul caractère';
      io.out = joindre(lignes(flux(o._, io, 'cut')).map(function (l) { if (o.c) return l.split('').filter(function (_, i) { return dans(P, i + 1); }).join(''); if (l.indexOf(d) < 0) return o.s ? null : l; return l.split(d).filter(function (_, i) { return dans(P, i + 1); }).join(d); }).filter(function (l) { return l !== null; }));
    },
    paste: function (a, io) { var o = options('d:s', a), d = o.d === undefined ? '\t' : o.d, L = o._.map(function (p) { return lignes(p === '-' ? io.in : lire(p)); }), n = Math.max.apply(null, L.map(function (x) { return x.length; })), R = []; if (!L.length) throw 'il manque les fichiers'; if (o.s) { io.out = joindre(L.map(function (x) { return x.join(d[0]); })); return; } for (var i = 0; i < n; i++) R.push(L.map(function (x) { return x[i] || ''; }).join(d[0])); io.out = joindre(R); },
    sort: function (a, io) {
      var o = options('nrut:k:o:f', a), d = o.t; if (d !== undefined && d.length !== 1) throw 'le séparateur -t doit être un seul caractère';
      var K = (o.k || []).map(function (k) { var m = /^(\d+)(?:\.\d+)?([nrf]*)(?:,(\d+)(?:\.\d+)?([nrf]*))?$/.exec(k); if (!m) throw 'clé -k invalide : ' + k; var g = m[2] + (m[4] || ''); return { a: +m[1], b: m[3] ? +m[3] : 1e9, n: g ? g.indexOf('n') >= 0 : o.n, r: g ? g.indexOf('r') >= 0 : o.r, f: o.f }; });
      function val(l, k) { var c = d !== undefined ? l.split(d) : (l.match(/\s*\S+/g) || []); return c.slice(k.a - 1, k.b).join(d || ''); }
      function cmp(x, y, k) { var c = k.n ? nombre(x) - nombre(y) : k.f ? cmpC(x.toUpperCase(), y.toUpperCase()) : cmpC(x, y); return k.r ? -c : c; }
      function cle(x, y) { if (!K.length) return cmp(x, y, o); for (var i = 0; i < K.length; i++) { var c = cmp(val(x, K[i]), val(y, K[i]), K[i]); if (c) return c; } return 0; }
      var L = lignes(flux(o._, io, 'sort')).sort(function (x, y) { return cle(x, y) || (o.u ? 0 : (o.r ? -1 : 1) * cmpC(x, y)); });
      if (o.u) L = L.filter(function (l, i) { return i === 0 || cle(L[i - 1], l) !== 0; });
      if (o.o) ecrire(o.o, joindre(L)); else io.out = joindre(L);
    },
    uniq: function (a, io) { var o = options('cdui', a), G = []; lignes(flux(o._.slice(0, 1), io, 'uniq')).forEach(function (l) { var g = G[G.length - 1]; if (g && (o.i ? g.l.toLowerCase() === l.toLowerCase() : g.l === l)) g.n++; else G.push({ l: l, n: 1 }); }); io.out = joindre(G.filter(function (g) { return (!o.d || g.n > 1) && (!o.u || g.n === 1); }).map(function (g) { return o.c ? String(g.n).padStart(7) + ' ' + g.l : g.l; })); },
    tr: function (a, io) {
      var o = options('dsc', a);
      function ens(s) { s = s.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\[:upper:\]/g, 'A-Z').replace(/\[:lower:\]/g, 'a-z').replace(/\[:digit:\]/g, '0-9').replace(/\[:alpha:\]/g, 'A-Za-z').replace(/\[:alnum:\]/g, '0-9A-Za-z').replace(/\[:space:\]/g, ' \t\n').replace(/\[:punct:\]/g, '!"#$%&\'()*+,./:;<=>?@[]^_`{|}~'); var r = []; for (var i = 0; i < s.length; i++) if (s[i + 1] === '-' && s[i + 2] && s[i + 2] > s[i]) { for (var c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) r.push(String.fromCharCode(c)); i += 2; } else r.push(s[i]); return r; }
      if (!o._.length) throw 'opérande manquant'; if (o._.length < 2 && !o.d && !o.s) throw 'opérande manquant après « ' + o._[0] + ' »'; if (o._.length > 2) throw 'opérande supplémentaire « ' + o._[2] + ' » (tr lit son entrée : utilise < fichier ou un tube)';
      var A = ens(o._[0]), B = o._[1] !== undefined ? ens(o._[1]) : null, inA = function (c) { return (A.indexOf(c) >= 0) !== !!o.c; }, r = '', S = o.s ? (B && !o.d ? B : B || A) : null;
      io.in.split('').forEach(function (c) { if (inA(c)) { if (o.d) return; if (B) c = o.c ? B[B.length - 1] : B[Math.min(A.indexOf(c), B.length - 1)]; } if (S && S.indexOf(c) >= 0 && r[r.length - 1] === c) return; r += c; }); io.out = r;
    },
    tee: function (a, io) { var o = options('a', a); io.out = io.in; chaque(o._, io, 'tee', function (p) { ecrire(p, io.in, o.a); }); },
    grep: function (a, io) {
      var o = options('ivncwlrEFoqxe:H h', a), L = o._.slice(), M = o.e ? o.e : [L.shift()], T = 0; if (M[0] === undefined) throw 'il manque le motif';
      var R = M.map(function (m) { var r = o.F ? m.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&') : regex(m, o.E).source; if (o.w) r = '(?<![\\wÀ-ÿ])(?:' + r + ')(?![\\wÀ-ÿ])'; if (o.x) r = '^(?:' + r + ')$'; return new RegExp(r, 'g' + (o.i ? 'i' : '')); });
      if (o.r) { var Z = []; (L.length ? L : ['.']).forEach(function (p) { var x = noeud(p); if (x && x.d) { var q = resoudre(p); Object.keys(fs).sort(cmpC).forEach(function (f) { if (!fs[f].d && f.startsWith((q === '/' ? '' : q) + '/')) Z.push(p.replace(/\/$/, '') + f.slice(q === '/' ? 0 : q.length)); }); } else Z.push(p); }); L = Z; }
      var multi = (L.length > 1 || o.r) && !o.h, out = [];
      function un(t, f) { var n = 0; lignes(t).forEach(function (l, i) { var ok = R.some(function (r) { r.lastIndex = 0; return r.test(l); }) !== !!o.v; if (!ok) return; n++; if (o.c || o.l || o.q) return; var pre = (multi ? f + ':' : '') + (o.n ? (i + 1) + ':' : ''); if (o.o) R.forEach(function (r) { (l.match(r) || []).forEach(function (x) { if (x) out.push(pre + x); }); }); else out.push(pre + l); }); if (n) T++; if (o.l && n) out.push(f); if (o.c) out.push((multi ? f + ':' : '') + n); }
      if (!L.length) un(io.in, '(entrée standard)'); else chaque(L, io, 'grep', function (p) { un(lire(p), p); });
      io.code = io.code ? 2 : T ? 0 : 1; io.out = o.q ? '' : joindre(out);
    },
    sed: function (a, io) {
      var suf = null, S = [], n = false, E = false, L = [], x;
      for (var i = 0; i < a.length; i++) { x = a[i]; if (x === '-n') n = true; else if (x === '-E' || x === '-r') E = true; else if (x === '-nE' || x === '-En') n = E = true; else if (x === '-e') S.push(a[++i]); else if (/^-i/.test(x)) suf = x.slice(2); else if (/^-./.test(x)) throw 'option invalide ' + x; else L.push(x); }
      if (!S.length) S = [L.shift()]; if (S[0] === undefined) throw 'il manque le script';
      if (suf !== null) { if (!L.length) throw 'aucun fichier d\'entrée'; chaque(L, io, 'sed', function (p) { var t = lire(p), r = joindre(sed(S, E, lignes(t), n)); if (suf) ecrire(p + suf, t); ecrire(p, r); }); return; }
      io.out = joindre(sed(S, E, lignes(flux(L, io, 'sed')), n));
    },
    awk: function (a, io) { var F, v = {}, L = []; for (var i = 0; i < a.length; i++) { if (a[i] === '-F') F = a[++i]; else if (/^-F/.test(a[i])) F = a[i].slice(2); else if (a[i] === '-v') { var m = a[++i].split('='); v[m[0]] = m.slice(1).join('='); } else L.push(a[i]); } var p = L.shift(); if (p === undefined) throw 'il manque le programme entre apostrophes'; io.out = awk(p, F, v, function () { return lignes(flux(L, io, 'awk')); }); },
    chmod: function (a, io) {
      if (a.length < 2) throw 'opérande manquant'; var mode = a[0];
      chaque(a.slice(1), io, 'chmod', function (p) {
        var x = noeud(p); if (!x) throw 'impossible d\'accéder à \'' + p + '\': Aucun fichier ou dossier de ce nom'; if (/^[0-7]{3,4}$/.test(mode)) { x.m = parseInt(mode, 8) & 511; return; }
        mode.split(',').forEach(function (k) { var m = /^([ugoa]*)([-+=])([rwx]*)$/.exec(k); if (!m) throw 'mode invalide : « ' + mode + ' »'; var q = !m[1] || /a/.test(m[1]) ? 'ugo' : m[1]; q.split('').forEach(function (w) { var d = { u: 6, g: 3, o: 0 }[w], b = 0; m[3].split('').forEach(function (c) { b |= { r: 4, w: 2, x: 1 }[c] << d; }); x.m = m[2] === '+' ? x.m | b : m[2] === '-' ? x.m & ~b : x.m & ~(7 << d) | b; }); });
      });
    },
    file: function (a, io) { chaque(a, io, 'file', function (p) { var x = noeud(p); io.out += p + ': ' + (!x ? 'impossible d\'ouvrir (Aucun fichier ou dossier de ce nom)' : x.d ? 'directory' : !x.t ? 'empty' : /^#!.*bash/.test(x.t) ? 'Bourne-Again shell script, UTF-8 text executable' : 'UTF-8 text') + '\n'; }); },
    bash: function (a, io) { if (!a.length) throw 'donne le nom du script : bash script.sh'; var t; try { t = lire(a[0]); } catch (e) { io.err = 'bash: ' + e + '\n'; io.code = 127; return; } var s = env, c = cwd; env = Object.assign({}, env); try { var r = script(t, a[0], a.slice(1), io.in); io.out = r.out; io.err = r.err; io.code = r.code; } finally { env = s; cwd = c; } },
    whoami: function (a, io) { io.out = 'alice\n'; }, true: function () {}, false: function (a, io) { io.code = 1; }, export: function (a) { a.forEach(function (x) { var i = x.indexOf('='); if (i > 0) env[x.slice(0, i)] = x.slice(i + 1); }); },
    basename: function (a, io) { io.out = nom(a[0] || '') + '\n'; },
    help: function (a, io) { io.out = 'Commandes disponibles : ' + Object.keys(CMD).filter(function (c) { return ['true', 'false', 'help'].indexOf(c) < 0; }).sort().join(' ') + '\nEt aussi : | > >> < 2> && || ; * ? [ ] $var "…" \'…\' $(…) ./script.sh\n'; }
  };
  CMD.tree = function (a, io) { var r = a[0] ? resoudre(a[0]) : cwd; if (!r || !fs[r]) throw a[0] + ': Aucun fichier ou dossier de ce nom'; var o = [a[0] || '.']; (function f(d, pre) { var E = enfants(d).filter(function (e) { return e[0] !== '.'; }); E.forEach(function (e, i) { var z = i === E.length - 1, q = (d === '/' ? '' : d) + '/' + e; o.push(pre + (z ? '└── ' : '├── ') + e); if (fs[q].d) f(q, pre + (z ? '    ' : '│   ')); }); })(r, ''); io.out = joindre(o); };
  CMD.man = function () { throw 'le manuel n\'est pas embarqué ici : regarde la fiche du cours, ou tape help'; };
  CMD.nano = function () { throw 'pas d\'éditeur ici : utilise echo … > fichier'; };
  function plusieurs(L, io, n, fn) { if (L.length < 2) { io.out = joindre(fn(lignes(flux(L, io, n)))); return; } var B = []; chaque(L, io, n, function (p) { B.push('==> ' + p + ' <==\n' + joindre(fn(lignes(lire(p))))); }); io.out = B.join('\n'); }

  return {
    exec: function (l) { try { return executer(l, { args: [], nom: 'bash', err: '' }, ''); } catch (e) { if (typeof e !== 'string') throw e; code = 2; return { out: '', err: 'bash: ' + e + '\n', code: 2 }; } },
    cwd: function () { return cwd; },
    invite: function () { return 'alice@l1:' + (cwd === home ? '~' : cwd.startsWith(home + '/') ? '~' + cwd.slice(home.length) : cwd) + '$ '; },
    etat: function () { var r = {}; Object.keys(fs).sort().forEach(function (f) { r[f] = fs[f].d ? 'REP' : fs[f].m.toString(8) + ':' + fs[f].t; }); return r; }
  };
}
G.Shell = { creer: creer, regex: regex };
})(typeof window !== 'undefined' ? window : globalThis);
