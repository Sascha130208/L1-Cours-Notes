/* Représentation de l'information : calculs exacts + générateurs d'exercices.
   Repr.gen.nom() → { q (énoncé html), r (liste de réponses acceptées) ou champs, e (correction pas à pas html) } */
(function (G) {
'use strict';
function al(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function un(t) { return t[al(0, t.length - 1)]; }
function b2(n, l) { return n.toString(2).padStart(l || 1, '0'); }
function hx(n, l) { return n.toString(16).toUpperCase().padStart(l || 1, '0'); }
function fr(x) { return String(x).replace('.', ','); }
function C(s) { return '<code>' + s + '</code>'; }
function P(s, b) { return '(' + s + ')<sub>' + b + '</sub>'; }
function quartets(s, n) { n = n || 4; while (s.length % n) s = '0' + s; return s.match(new RegExp('.{' + n + '}', 'g')); }

/* étapes */
function divisions(n, b) {
  var L = [], q = n, ch = '0123456789ABCDEF';
  if (!n) return '0 s\'écrit 0 dans toutes les bases.';
  while (q > 0) { L.push(q + ' / ' + b + ' = ' + Math.floor(q / b) + '  reste ' + (q % b) + (q % b > 9 ? ' = ' + ch[q % b] : '')); q = Math.floor(q / b); }
  return '<pre>' + L.join('\n') + '</pre>On lit les restes <strong>de bas en haut</strong> : ' + P(n.toString(b).toUpperCase(), b) + '.';
}
function somme(s, b) {
  var t = s.split('').map(function (c, i) { return { c: parseInt(c, 36), p: s.length - 1 - i }; }).filter(function (x) { return x.c; });
  return t.map(function (x) { return (b === 2 ? '' : x.c + '×') + Math.pow(b, x.p); }).join(' + ') + ' = <strong>' + parseInt(s, b) + '</strong>';
}
function fracBin(f, max) { var s = '', L = []; while (f > 0 && s.length < (max || 10)) { var d = f * 2; L.push(fr(f) + ' × 2 = ' + fr(d) + '  → ' + Math.floor(d)); s += Math.floor(d); f = d - Math.floor(d); } return { s: s || '0', L: L }; }
function c2(n, l) { return b2(n < 0 ? n + Math.pow(2, l) : n, l); }
function dec2(s) { var n = parseInt(s, 2); return s[0] === '1' ? n - Math.pow(2, s.length) : n; }
function expliqC2(n, l) {
  if (n >= 0) return 'Positif : on écrit ' + n + ' en binaire sur ' + l + ' bits → ' + C(b2(n, l)) + '.';
  var a = b2(-n, l), i = a.replace(/./g, function (c) { return c === '0' ? '1' : '0'; });
  return '<pre>' + String(-n).padEnd(9) + '= ' + a + '\ninverser = ' + i + '   (complément à 1)\n+ 1      = ' + c2(n, l) + '   (complément à 2)</pre>';
}
/* flottants : k bits d'exposant, m de mantisse */
function decF(s, k, m) { var E = parseInt(s.slice(1, 1 + k), 2), M = parseInt(s.slice(1 + k), 2); if (E === 0 && M === 0) return 0; return (s[0] === '1' ? -1 : 1) * (1 + M / Math.pow(2, m)) * Math.pow(2, E - (Math.pow(2, k - 1) - 1)); }
function f32(x) { var v = new DataView(new ArrayBuffer(4)); v.setFloat32(0, x); return b2(v.getUint32(0), 32); }
function deF32(s) { var v = new DataView(new ArrayBuffer(4)); v.setUint32(0, parseInt(s, 2)); return v.getFloat32(0); }
function expliqF(x, k, m) {
  var a = Math.abs(x), E = Math.floor(Math.log2(a)), biais = Math.pow(2, k - 1) - 1, ent = Math.floor(a), f = fracBin(a - ent, 30), man = '', r = a / Math.pow(2, E) - 1;
  for (var i = 0; i < m; i++) { r *= 2; man += Math.floor(r); r -= Math.floor(r); }
  var norm = man.replace(/0+$/, '') || '0';
  return '<ol><li>Signe : ' + (x < 0 ? 'négatif → S = 1' : 'positif → S = 0') + '</li><li>' + fr(a) + ' = ' + P(b2(ent) + (a > ent ? ',' + f.s : ''), 2) + '</li><li>On normalise : 1,' + norm + ' × 2<sup>' + E + '</sup></li><li>Exposant stocké : ' + E + ' + ' + biais + ' = ' + (E + biais) + ' = ' + C(b2(E + biais, k)) + '</li><li>Mantisse (sans le « 1, »), complétée à ' + m + ' bits : ' + C(man) + '</li></ol>';
}
function expliqDecF(s, k, m) {
  var b = Math.pow(2, k - 1) - 1, E = parseInt(s.slice(1, 1 + k), 2), M = s.slice(1 + k), n = M.replace(/0+$/, '') || '0', v = decF(s, k, m);
  return '<pre>' + s[0] + ' | ' + s.slice(1, 1 + k) + ' | ' + M + '</pre>Signe ' + (s[0] === '1' ? '1 → négatif' : '0 → positif') + ' ; exposant ' + E + ' − ' + b + ' = ' + (E - b) + ' ; mantisse ' + P('1,' + n, 2) + ' = ' + fr(1 + parseInt(M, 2) / Math.pow(2, m)) + '.<br>Résultat : ' + fr(1 + parseInt(M, 2) / Math.pow(2, m)) + ' × 2<sup>' + (E - b) + '</sup> = <strong>' + fr(v) + '</strong>';
}
/* UTF-8 */
function utf8(cp) { return Array.from(new TextEncoder().encode(String.fromCodePoint(cp))); }
function expliqUtf(cp) { var o = utf8(cp), n = o.length; if (n === 1) return 'U+' + hx(cp, 4) + ' &lt; 128 : un seul octet, comme en ASCII → ' + C(hx(o[0], 2)); var gab = { 2: '110xxxxx 10xxxxxx', 3: '1110xxxx 10xxxxxx 10xxxxxx', 4: '11110xxx 10xxxxxx 10xxxxxx 10xxxxxx' }[n], u = { 2: 11, 3: 16, 4: 21 }[n]; return '<pre>U+' + hx(cp, 4) + ' en binaire sur ' + u + ' bits : ' + b2(cp, u) + '\nmodèle  : ' + gab + '\nremplir : ' + o.map(function (x) { return b2(x, 8); }).join(' ') + '\nhexa    : ' + o.map(function (x) { return hx(x, 2); }).join(' ') + '</pre>'; }
/* erreurs */
function hamming(d) { // d = "D3D2D1D0" → mot positions 7..1
  var D3 = +d[0], D2 = +d[1], D1 = +d[2], D0 = +d[3]; return '' + D3 + D2 + D1 + (D3 ^ D2 ^ D1) + D0 + (D3 ^ D2 ^ D0) + (D3 ^ D1 ^ D0);
}
function syndrome(w) { var b = function (p) { return +w[7 - p]; }; return { c2: b(7) ^ b(6) ^ b(5) ^ b(4), c1: b(7) ^ b(6) ^ b(3) ^ b(2), c0: b(7) ^ b(5) ^ b(3) ^ b(1) }; }
function pos(s) { return s.c2 * 4 + s.c1 * 2 + s.c0; }
function inverse(w, p) { return w.split('').map(function (c, i) { return 7 - i === p ? (c === '1' ? '0' : '1') : c; }).join(''); }
function expliqHam(w) { var s = syndrome(w), b = function (p) { return w[7 - p]; }, L = function (n, ps, v) { return n + ' (positions ' + ps.join(',') + ') : ' + ps.map(b).join('+') + ' → ' + (v ? 'impair = 1' : 'pair   = 0'); }, p = pos(s); return '<pre>' + L('C2', [7, 6, 5, 4], s.c2) + '\n' + L('C1', [7, 6, 3, 2], s.c1) + '\n' + L('C0', [7, 5, 3, 1], s.c0) + '\nC2C1C0 = ' + s.c2 + s.c1 + s.c0 + ' = ' + p + '</pre>' + (p ? 'Le bit n°' + p + ' (compté à partir de la droite) est faux : ' + C(w) + ' → ' + C(inverse(w, p)) : 'Aucune erreur détectée.'); }
function crc(m, g) { var a = (m + '0'.repeat(g.length - 1)).split('').map(Number), L = [a.join('')]; for (var i = 0; i < m.length; i++) if (a[i]) { L.push(' '.repeat(i) + g); for (var j = 0; j < g.length; j++) a[i + j] ^= +g[j]; L.push(a.join('')); } return { r: a.slice(m.length).join(''), L: L }; }
function luhn(s) { var T = s.split('').reverse().map(function (c, i) { var v = +c * (i % 2 ? 2 : 1); return v > 9 ? v - 9 : v; }); return { T: T.reverse(), s: T.reduce(function (a, b) { return a + b; }, 0) }; }

var g = {};
g.bin_dec = function () { var s = b2(al(18, 255)); return { q: P(s, 2) + ' = ( ? )<sub>10</sub>', r: [String(parseInt(s, 2))], e: somme(s, 2) }; };
g.dec_bin = function () { var n = al(20, 510); return { q: P(n, 10) + ' = ( ? )<sub>2</sub>', r: [b2(n)], t: 'bin', e: divisions(n, 2) + '<br>Vérification : ' + somme(b2(n), 2) }; };
g.dec_hex = function () { var n = al(40, 4095); return { q: P(n, 10) + ' = ( ? )<sub>16</sub>', r: [hx(n)], t: 'bin', e: divisions(n, 16) }; };
g.hex_dec = function () { var s = hx(al(30, 4095)); return { q: P(s, 16) + ' = ( ? )<sub>10</sub>', r: [String(parseInt(s, 16))], e: somme(s, 16) }; };
g.hex_bin = function () { var n = al(160, 65535); return { q: P(hx(n), 16) + ' = ( ? )<sub>2</sub>', r: [b2(n)], t: 'bin', e: 'Un chiffre hexa = 4 bits : ' + hx(n).split('').map(function (c) { return c + ' = ' + C(b2(parseInt(c, 16), 4)); }).join(' ; ') + ' → <strong>' + b2(n) + '</strong>' }; };
g.bin_hex = function () { var s = b2(al(70, 65535)); return { q: P(s, 2) + ' = ( ? )<sub>16</sub>', r: [hx(parseInt(s, 2))], t: 'bin', e: 'On groupe par 4 <strong>depuis la droite</strong> : ' + quartets(s).map(function (x) { return C(x) + ' = ' + hx(parseInt(x, 2)); }).join(' ; ') }; };
g.bin_oct = function () { var s = b2(al(70, 4095)); return { q: P(s, 2) + ' = ( ? )<sub>8</sub>', r: [parseInt(s, 2).toString(8)], t: 'bin', e: 'On groupe par 3 <strong>depuis la droite</strong> : ' + quartets(s, 3).map(function (x) { return C(x) + ' = ' + parseInt(x, 2); }).join(' ; ') }; };
g.hex_oct = function () { var n = al(300, 65535), s = b2(n); return { q: P(hx(n), 16) + ' = ( ? )<sub>8</sub>', r: [n.toString(8)], t: 'bin', e: 'On passe par le binaire : ' + quartets(s).join(' ') + ', puis on regroupe par 3 : ' + quartets(s, 3).join(' ') + ' → <strong>' + n.toString(8) + '</strong>' }; };
g.base_dec = function () { var b = un([3, 5, 6, 7, 12]), n = al(b * b, b * b * b * 2), s = n.toString(b).toUpperCase(); return { q: P(s, b) + ' = ( ? )<sub>10</sub>', r: [String(n)], e: somme(s, b) }; };
g.frac_dec = function () { var d = al(2, 4), n = al(20, 200) | 1, s = b2(n, d + 1), a = s.slice(0, -d), f = s.slice(-d); return { q: P(a + ',' + f, 2) + ' = ( ? )<sub>10</sub>', r: [fr(n / Math.pow(2, d))], e: 'Avant la virgule : ' + parseInt(a, 2) + '. Après la virgule : ' + f.split('').map(function (c, i) { return c === '1' ? fr(Math.pow(2, -i - 1)) : 0; }).filter(Boolean).join(' + ') + '. Total : <strong>' + fr(n / Math.pow(2, d)) + '</strong>' }; };
g.dec_frac = function () { var d = al(2, 5), e = al(3, 70), f = (al(0, Math.pow(2, d) / 2 - 1) * 2 + 1) / Math.pow(2, d), F = fracBin(f); return { q: P(fr(e + f), 10) + ' = ( ? )<sub>2</sub>', r: [b2(e) + ',' + F.s], t: 'bin', e: 'Partie entière : ' + e + ' = ' + C(b2(e)) + '. Partie décimale : on multiplie par 2 et on lit <strong>de haut en bas</strong> :<pre>' + F.L.join('\n') + '</pre>→ ' + P(b2(e) + ',' + F.s, 2) }; };
function pose(a, b, o, r) { var l = Math.max(a.length, b.length, r.length) + 2; return '<pre>' + a.padStart(l) + '\n' + o + b.padStart(l - 1) + '\n' + '-'.repeat(l) + '\n' + r.padStart(l) + '</pre>'; }
g.add_bin = function () { var a = al(20, 250), b = al(10, 200); return { q: P(b2(a) + ' + ' + b2(b), 2) + ' = ( ? )<sub>2</sub>', r: [b2(a + b)], t: 'bin', e: pose(b2(a), b2(b), '+', b2(a + b)) + 'Rappel : 1+1 = 0 retenue 1 ; 1+1+1 = 1 retenue 1. Vérification : ' + a + ' + ' + b + ' = ' + (a + b) }; };
g.sub_bin = function () { var b = al(5, 100), a = b + al(10, 200); return { q: P(b2(a) + ' − ' + b2(b), 2) + ' = ( ? )<sub>2</sub>', r: [b2(a - b)], t: 'bin', e: pose(b2(a), b2(b), '-', b2(a - b)) + 'Rappel : 0−1 = 1 et on emprunte 1 au rang suivant. Vérification : ' + a + ' − ' + b + ' = ' + (a - b) }; };
g.mul_bin = function () { var a = al(9, 31), b = al(3, 15); return { q: P(b2(a) + ' × ' + b2(b), 2) + ' = ( ? )<sub>2</sub>', r: [b2(a * b)], t: 'bin', e: 'On additionne les décalages de ' + C(b2(a)) + ' : ' + b2(b).split('').reverse().map(function (c, i) { return c === '1' ? C(b2(a) + '0'.repeat(i)) : ''; }).filter(Boolean).join(' + ') + ' = <strong>' + b2(a * b) + '</strong>. Vérification : ' + a + ' × ' + b + ' = ' + a * b }; };
g.op_hex = function () { var a = al(600, 60000), b = al(100, a - 1), p = Math.random() < .5, r = p ? a + b : a - b; return { q: P(hx(a) + (p ? ' + ' : ' − ') + hx(b), 16) + ' = ( ? )<sub>16</sub>', r: [hx(r)], t: 'bin', e: pose(hx(a), hx(b), p ? '+' : '-', hx(r)) + (p ? 'Chiffre par chiffre : si le total est ≥ 16, on retire 16 et on retient 1.' : 'Si le chiffre du haut est trop petit, on lui ajoute 16 et on retient 1 au rang suivant.') + ' Vérification : ' + a + (p ? ' + ' : ' − ') + b + ' = ' + r }; };

g.dcb = function () { var n = al(12, 999); return { q: 'Code ' + n + ' en <strong>DCB</strong> (4 bits par chiffre décimal).', r: [String(n).split('').map(function (c) { return b2(+c, 4); }).join('')], t: 'fixe', e: String(n).split('').map(function (c) { return c + ' → ' + C(b2(+c, 4)); }).join(' ; ') + '. Attention, ce n\'est pas le binaire de ' + n + ' (' + b2(n) + ').' }; };
g.gray = function () { var n = al(2, 15), x = n ^ (n >> 1); return { q: 'Code de <strong>Gray</strong> de ' + n + ' sur 4 bits ?', r: [b2(x, 4)], t: 'fixe', e: '<pre>b       = ' + b2(n, 4) + '\nb décalé= ' + b2(n >> 1, 4) + '\nXOR     = ' + b2(x, 4) + '</pre>' }; };
g.nonsigne = function () { var n = al(20, 255); return Math.random() < .5 ? { q: 'Code ' + n + ' sur un octet <strong>non signé</strong>.', r: [b2(n, 8)], t: 'fixe', e: 'On complète à gauche avec des 0 : ' + C(b2(n, 8)) } : { q: 'Valeur <strong>non signée</strong> de l\'octet ' + C(b2(n, 8)) + ' ?', r: [String(n)], e: somme(b2(n, 8), 2) }; };
g.c2_code = function () { var n = -al(1, 128); return { q: 'Code ' + P(String(n).replace('-', '−'), 10) + ' en <strong>complément à 2</strong> sur un octet.', r: [c2(n, 8)], t: 'fixe', e: expliqC2(n, 8) }; };
g.c2_dec = function () { var n = Math.random() < .75 ? -al(1, 128) : al(1, 127), s = c2(n, 8); return { q: 'L\'octet ' + C(s) + ' est un entier <strong>signé</strong> (C2). Sa valeur ?', r: [String(n)], e: n > 0 ? 'Il commence par 0 : positif, on lit normalement. ' + somme(s, 2) : 'Il commence par 1 : négatif. On refait le complément à 2 : ' + C(s) + ' → inverser + 1 → ' + C(b2(-n, 8)) + ' = ' + (-n) + ', donc <strong>−' + (-n) + '</strong>. (Ou : ' + (n + 256) + ' − 256 = ' + n + '.)' }; };
g.c2_add = function () {
  var a = al(-128, 127), b = al(-128, 127); if (Math.random() < .5) { b = Math.sign(a || 1) * al(60, 127); a = Math.sign(a || 1) * al(40, 127); }
  var s = c2(((a + b) % 256 + 256) % 256 > 127 ? ((a + b) % 256 + 256) % 256 - 256 : ((a + b) % 256 + 256) % 256, 8), v = dec2(s), ok = v === a + b;
  return { q: 'Octets signés (C2) : ' + C(c2(a, 8)) + ' + ' + C(c2(b, 8)) + '. Donne l\'octet obtenu et dis si le résultat est valide.', champs: [{ n: 'Octet', r: [s], t: 'fixe' }, { n: 'Valide ?', choix: ['oui', 'non'], r: [ok ? 'oui' : 'non'] }], e: pose(c2(a, 8), c2(b, 8), '+', s) + 'En décimal : ' + a + ' + (' + b + ') = ' + (a + b) + '. L\'octet se lit ' + v + (ok ? ' : <strong>correct</strong>.' : ' : <strong>dépassement</strong>, car deux nombres de même signe donnent un résultat de signe opposé (il faut rester entre −128 et 127).') + ' On ignore la retenue qui sort.' };
};
g.fixe = function () {
  var sg = Math.random() < .5, n = sg ? al(-128, 127) : al(9, 255), s = c2(n, 8), v = n / 8;
  if (Math.random() < .5) return { q: 'Code ' + fr(v) + ' en virgule fixe <strong>[5,3] ' + (sg ? 'signé (C2)' : 'non signé') + '</strong>.', r: [s], t: 'fixe', e: 'On multiplie par 2³ = 8 : ' + fr(v) + ' × 8 = ' + n + ', puis on code cet entier sur 8 bits. ' + (n < 0 ? expliqC2(n, 8) : C(s)) + ' Soit ' + s.slice(0, 5) + ',' + s.slice(5) + '.' };
  return { q: 'L\'octet ' + C(s) + ' est en virgule fixe <strong>[5,3] ' + (sg ? 'signé (C2)' : 'non signé') + '</strong>. Valeur ?', r: [fr(v)], e: 'On lit l\'entier : ' + n + (n < 0 ? ' (car ' + (n + 256) + ' − 256)' : '') + ', puis on divise par 8 : <strong>' + fr(v) + '</strong>.' };
};
g.mini_code = function () { var s = '' + al(0, 1) + b2(al(1, 7), 3) + b2(al(0, 15), 4), v = decF(s, 3, 4); return { q: 'Code ' + fr(v) + ' au format <strong>[S,3,4]</strong> (biais 3).', r: [s], t: 'fixe', e: expliqF(v, 3, 4) + 'Octet : <strong>' + s + '</strong>' }; };
g.mini_dec = function () { var s = '' + al(0, 1) + b2(al(1, 7), 3) + b2(al(0, 15), 4), v = decF(s, 3, 4); return { q: 'L\'octet ' + C(s) + ' est au format <strong>[S,3,4]</strong> (biais 3). Valeur en base 10 ?', r: [fr(v)], e: expliqDecF(s, 3, 4) }; };
g.mini_inf = function () { var n = al(18, 127), s = b2(n, 8), t = b2(n - 1, 8); return { q: 'Quel est le nombre [S,3,4] <strong>immédiatement inférieur</strong> à ' + C(s) + ' (= ' + fr(decF(s, 3, 4)) + ') ? Question du partiel 2025.', champs: [{ n: 'Octet', r: [t], t: 'fixe' }, { n: 'Valeur', r: [fr(decF(t, 3, 4))] }], e: 'Pour un nombre positif, il suffit de retirer 1 à l\'octet : ' + C(s) + ' − 1 = ' + C(t) + '.<br>' + expliqDecF(t, 3, 4) }; };
function flottantAlea() { var d = Math.pow(2, al(0, 4)), v = (al(3, 2000) / d) * un([1, -1]); return v; }
g.ieee_code = function () { var v = flottantAlea(), s = f32(v), h = hx(parseInt(s, 2), 8); return { q: 'Code ' + fr(v) + ' en <strong>IEEE 754 simple précision</strong> (réponse en hexadécimal, 8 chiffres).', r: [h], t: 'fixe', e: expliqF(v, 8, 23) + '<pre>' + s[0] + ' | ' + s.slice(1, 9) + ' | ' + s.slice(9) + '</pre>Par paquets de 4 : ' + s.match(/.{4}/g).join(' ') + ' = <strong>' + h + '</strong>' }; };
g.ieee_dec = function () { var v = flottantAlea(), s = f32(v), h = hx(parseInt(s, 2), 8); return { q: 'Quel nombre décimal est codé par ' + C(h) + ' en <strong>IEEE 754 simple précision</strong> ?', r: [fr(v)], e: 'En binaire : ' + s.match(/.{4}/g).join(' ') + expliqDecF(s, 8, 23) }; };

g.ascii = function () { var c = String.fromCharCode(al(65, 90)), m = c.toLowerCase(), k = c.charCodeAt(0); return un([{ q: 'On sait que \'A\' = 65. Code ASCII (décimal) de \'' + c + '\' ?', r: [String(k)], e: '\'' + c + '\' est la lettre n°' + (k - 64) + ' : 65 + ' + (k - 65) + ' = <strong>' + k + '</strong>' }, { q: 'On sait que \'A\' = 65. Code ASCII (décimal) de \'' + m + '\' ?', r: [String(k + 32)], e: 'minuscule = majuscule + 32 : ' + k + ' + 32 = <strong>' + (k + 32) + '</strong>' }, (function (d) { return { q: 'Code ASCII (décimal) du caractère \'' + d + '\' ?', r: [String(48 + d)], e: '\'0\' = 48, donc \'' + d + '\' = 48 + ' + d + ' = <strong>' + (48 + d) + '</strong>. Le caractère \'' + d + '\' n\'est pas le nombre ' + d + '.' }; })(al(0, 9))]); };
var CAR = 'éèàçùêôîœ€’…ñßπΩ→≤あ日😀🎓';
g.utf8_code = function () { var c = un(Array.from(CAR)), cp = c.codePointAt(0), o = utf8(cp).map(function (x) { return hx(x, 2); }).join(' '); return { q: 'Le caractère « ' + c + ' » a le numéro Unicode <strong>U+' + hx(cp, 4) + '</strong>. Ses octets en UTF-8 (hexa) ?', r: [o], t: 'fixe', e: expliqUtf(cp) }; };
g.utf8_dec = function () { var c = un(Array.from(CAR)), cp = c.codePointAt(0), o = utf8(cp); return { q: 'Octets UTF-8 reçus : ' + C(o.map(function (x) { return hx(x, 2); }).join(' ')) + '. Numéro Unicode du caractère (hexa) ?', r: [hx(cp), hx(cp, 4), 'U+' + hx(cp, 4)], t: 'bin', e: '<pre>' + o.map(function (x) { return b2(x, 8); }).join(' ') + '\non enlève les en-têtes (' + (o.length === 2 ? '110' : o.length === 3 ? '1110' : '11110') + ' et 10) :\n' + o.map(function (x, i) { return b2(x, 8).slice(i ? 2 : o.length + 1); }).join(' ') + '</pre>= U+' + hx(cp, 4) + ' = « ' + c + ' »' }; };
g.utf8_nb = function () { var L = ['été', 'Noël', 'L1', 'garçon', '10 €', 'à bientôt', 'cœur', 'où ?', 'ça va 😀', 'π = 3'], s = un(L), n = new TextEncoder().encode(s).length; return { q: 'Combien d\'<strong>octets</strong> prend le texte « ' + s + ' » en UTF-8 ?', r: [String(n)], e: Array.from(s).map(function (c) { return (c === ' ' ? 'espace' : c) + ' : ' + utf8(c.codePointAt(0)).length; }).join(' ; ') + ' → <strong>' + n + ' octets</strong> pour ' + Array.from(s).length + ' caractères.' }; };

g.parite = function () { var s = b2(al(1, 127), 7), u = s.split('1').length - 1; return { q: 'Ajoute à droite de ' + C(s) + ' un bit de <strong>parité paire</strong>. Mot envoyé ?', r: [s + u % 2], t: 'fixe', e: 'Il y a ' + u + ' bit(s) à 1, donc le bit de parité est ' + u % 2 + ' pour que le total soit pair → <strong>' + s + u % 2 + '</strong>' }; };
g.parite2d = function () {
  var M = [], i, j; for (i = 0; i < 4; i++) { M.push([]); for (j = 0; j < 4; j++) M[i].push(al(0, 1)); M[i].push(M[i].reduce(function (a, b) { return a ^ b; })); } M.push(M[0].map(function (_, c) { return M.reduce(function (a, l) { return a ^ l[c]; }, 0); }));
  var l = al(0, 3), c = al(0, 3); M[l][c] ^= 1;
  return { q: 'Parité paire sur chaque ligne et chaque colonne (dernière ligne et dernière colonne = bits de parité). Un bit est faux : lequel ?<table class="bits"><tr><th></th>' + [1, 2, 3, 4, 'P'].map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr>' + M.map(function (L, k) { return '<tr><th>' + (k < 4 ? k + 1 : 'P') + '</th>' + L.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>', champs: [{ n: 'Ligne', r: [String(l + 1)] }, { n: 'Colonne', r: [String(c + 1)] }], e: 'On compte les 1 : seule la ligne ' + (l + 1) + ' et seule la colonne ' + (c + 1) + ' ont un nombre impair de 1. L\'erreur est à leur croisement.' };
};
g.distance = function () { var a = b2(al(0, 255), 8), n = al(1, 5), b = a.split(''); for (var i = 0; i < n; i++) { var k = al(0, 7); b[k] = b[k] === '1' ? '0' : '1'; } b = b.join(''); var x = b2(parseInt(a, 2) ^ parseInt(b, 2), 8), d = x.split('1').length - 1; return { q: 'Distance de Hamming entre ' + C(a) + ' et ' + C(b) + ' ?', r: [String(d)], e: '<pre>' + a + '\n' + b + '\n' + x.replace(/0/g, ' ').replace(/1/g, '^') + '</pre>' + d + ' position(s) différente(s).' }; };
g.luhn = function () {
  var s = ''; for (var i = 0; i < 7; i++) s += al(i ? 0 : 1, 9); var k = (10 - luhn(s + '0').s % 10) % 10;
  if (Math.random() < .5) return { q: 'Quel dernier chiffre X rend le code ' + C(s + 'X') + ' valide pour la formule de <strong>Luhn</strong> ?', r: [String(k)], e: 'Avec X = 0, les chiffres transformés sont ' + luhn(s + '0').T.join(' ') + ', somme ' + luhn(s + '0').s + '. Il manque ' + k + ' pour atteindre un multiple de 10 → <strong>X = ' + k + '</strong>' };
  var c = s + (Math.random() < .5 ? k : (k + al(1, 9)) % 10), L = luhn(c); return { q: 'Le code ' + C(c) + ' est-il valide pour la formule de <strong>Luhn</strong> ?', champs: [{ n: 'Somme', r: [String(L.s)] }, { n: 'Valide ?', choix: ['oui', 'non'], r: [L.s % 10 ? 'non' : 'oui'] }], e: 'De droite à gauche, poids 1, 2, 1, 2… (on retire 9 si le produit dépasse 9) : ' + L.T.join(' + ') + ' = ' + L.s + (L.s % 10 ? ' : pas un multiple de 10, <strong>non valide</strong>.' : ' : multiple de 10, <strong>valide</strong>.') };
};
g.crc = function () { var G1 = un(['1001', '1011', '1101', '111', '101']), m = b2(al(33, 127), 7).replace(/^0+/, ''), r = crc(m, G1); return { q: 'Message ' + C(m) + ', polynôme générateur G = ' + C(G1) + ' (degré ' + (G1.length - 1) + '). On ajoute <strong>' + (G1.length - 1) + ' zéros</strong> au message. Quel est le reste (' + (G1.length - 1) + ' bits) ?', r: [r.r], t: 'fixe', e: 'On aligne G sous le premier 1, on fait XOR, on recommence :<pre>' + r.L.join('\n') + '</pre>Reste : <strong>' + r.r + '</strong>. On transmet ' + C(m + r.r) + '.' }; };
g.ham_code = function () { var d = b2(al(0, 15), 4), w = hamming(d); return { q: 'Code le message ' + C(d) + ' (D3 D2 D1 D0) en <strong>Hamming 7-4</strong>. Ordre du mot : D3 D2 D1 C2 D0 C1 C0.', r: [w], t: 'fixe', e: '<pre>C2 = D3+D2+D1 = ' + d[0] + '+' + d[1] + '+' + d[2] + ' → ' + w[3] + '\nC1 = D3+D2+D0 = ' + d[0] + '+' + d[1] + '+' + d[3] + ' → ' + w[5] + '\nC0 = D3+D1+D0 = ' + d[0] + '+' + d[2] + '+' + d[3] + ' → ' + w[6] + '</pre>Mot : <strong>' + w + '</strong>' }; };
g.ham_corr = function () { var w = hamming(b2(al(0, 15), 4)), p = al(1, 7), f = inverse(w, p); return { q: 'On reçoit le mot de <strong>Hamming 7-4</strong> ' + C(f) + ' (au plus une erreur). Numéro du bit faux (1 = à droite, 7 = à gauche), et message D3 D2 D1 D0 corrigé ?', champs: [{ n: 'Bit faux', r: [String(p)] }, { n: 'Message', r: [w[0] + w[1] + w[2] + w[4]], t: 'fixe' }], e: expliqHam(f) + '. Message (positions 7, 6, 5, 3) : <strong>' + w[0] + w[1] + w[2] + w[4] + '</strong>' }; };

/* compare une réponse : t='bin' ignore espaces et zéros à gauche, 'fixe' garde la longueur, sinon nombre ou texte */
function juste(rep, champ) {
  var n = String(rep).trim().replace(/[−–]/g, '-').replace(/\./g, ',').toUpperCase().replace(/\s+/g, '');
  if (n === '') return false;
  return champ.r.some(function (r) {
    r = String(r).toUpperCase().replace(/\s+/g, ''); if (r === n) return true;
    if (champ.t === 'fixe') return n.replace(/^0X/, '') === r;
    var z = function (s) { s = s.replace(/^0X/, ''); if (s.indexOf(',') >= 0) s = s.replace(/0+$/, '').replace(/,$/, ''); return s.replace(/^(-?)0+(?=[0-9A-F])/, '$1').replace(/^\+/, ''); };
    return z(n) === z(r);
  });
}
G.Repr = { gen: g, juste: juste, b2: b2, hx: hx, fr: fr, c2: c2, dec2: dec2, decF: decF, f32: f32, deF32: deF32, utf8: utf8, expliqUtf: expliqUtf, hamming: hamming, syndrome: syndrome, pos: pos, expliqHam: expliqHam, expliqDecF: expliqDecF, crc: crc, luhn: luhn };
})(typeof window !== 'undefined' ? window : globalThis);
