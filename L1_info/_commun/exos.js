/* Moteur des exercices interactifs. Une page appelle Exos.page('id', [ { titre, intro, exos: [ … ] } ]).
   Types : qcm, trou, trace, ordre, code, shell, regex, gen, outil. Voir L1_info/README.md pour le format. */
(function () {
'use strict';
function h(tag, att, enf) {
  var e = document.createElement(tag);
  Object.keys(att || {}).forEach(function (k) { if (k === 'html') e.innerHTML = att[k]; else if (k === 'txt') e.textContent = att[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), att[k]); else if (att[k] === true) e.setAttribute(k, ''); else if (att[k] !== false && att[k] != null) e.setAttribute(k, att[k]); });
  (enf || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
  return e;
}
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function btn(t, f, c) { return h('button', { type: 'button', class: 'xb ' + (c || ''), onclick: f, txt: t }); }
function melange(n) { var a = [], i, j, t; for (i = 0; i < n; i++) a.push(i); for (i = n - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function lireLS(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
function ecrireLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

var NOMS = { qcm: 'QCM', trou: 'À trous', trace: 'Trace', ordre: 'À remettre en ordre', code: 'Code', shell: 'Terminal', regex: 'Regex', gen: 'Entraînement', outil: 'À manipuler' };

function page(id, sections) {
  var app = document.getElementById('exos'), cle = 'exo:' + id, ok = lireLS(cle, {}).ok || {}, tous = [], n = 0;
  var toutes = lireLS('exoCorr', false), majCorr = [], bT = btn('', function () { toutes = !toutes; ecrireLS('exoCorr', toutes); nomT(); majCorr.forEach(function (f) { f(toutes); }); }, 'xb-2');
  function nomT() { bT.textContent = toutes ? '🙈 Cacher les corrections' : '📖 Toutes les corrections'; }
  nomT();
  var jauge = h('div', { class: 'xj' }), txt = h('strong'), barre = h('span');
  jauge.append(txt, h('div', { class: 'xj-b' }, [barre]), bT, btn('↺ Remettre à zéro', function () { if (confirm('Effacer ta progression sur cette page ?')) { ecrireLS(cle, { ok: {}, n: n }); location.reload(); } }, 'xb-lien'));
  app.append(jauge);
  function maj() { var k = Object.keys(ok).filter(function (i) { return tous.indexOf(+i) >= 0; }).length; txt.textContent = k + ' / ' + n + ' réussis'; barre.style.width = (n ? 100 * k / n : 0) + '%'; ecrireLS(cle, { ok: ok, n: n }); }
  var num = 0, prets = [];
  sections.forEach(function (s, si) {
    app.append(h('h2', { id: 'p' + (si + 1), txt: s.titre })); if (s.intro) app.append(h('p', { html: s.intro }));
    s.exos.forEach(function (x) {
      num++; var i = num, compte = x.t !== 'outil' && !x.libre;
      if (compte) { n++; tous.push(i); }
      var corps = h('div'), cor = h('div', { class: 'xcorr', hidden: true }), res = h('div', { class: 'xr', 'aria-live': 'polite' }), et = h('span', { class: 'xe', txt: ok[i] ? '✅' : '' });
      var bloc = h('section', { class: 'exo' + (ok[i] ? ' fait' : ''), id: 'e' + i }, [
        h('div', { class: 'xt' }, [h('span', { class: 'xn', txt: String(i) }), h('span', { class: 'xk k-' + x.t, txt: x.libre ? 'Libre' : NOMS[x.t] }), x.titre ? h('strong', { txt: x.titre }) : null, et]),
        x.q ? h('div', { class: 'xq', html: x.q }) : null, corps, res, cor]);
      app.append(bloc);
      var api = {
        cle: cle + ':' + i, res: res,
        dire: function (type, html) { res.className = 'xr ' + type; res.innerHTML = html; },
        gagne: function (html) { api.dire('bon', '<strong>✅ Bravo !</strong> ' + (html || '') + (x.e ? '<div class="xex">' + x.e + '</div>' : '')); if (compte) { ok[i] = 1; et.textContent = '✅'; bloc.classList.add('fait'); maj(); } },
        rate: function (html) { api.dire('faux', '<strong>❌ Pas encore.</strong> ' + (html || '')); },
        // correction affichée sous l'exercice : la réponse de l'élève n'est pas effacée, il peut comparer
        corr: function (f) {
          var b = btn('Correction', function () { voir(cor.hidden); }, 'xb-2');
          function voir(o) { cor.hidden = !o; cor.innerHTML = o ? '<strong class="xcorr-t">✅ Correction</strong>' + f() : ''; if (o && window.lisible) window.lisible(cor); b.textContent = o ? 'Cacher la correction' : 'Correction'; }
          api.neuve = function () { voir(toutes); }; majCorr.push(voir); if (toutes) prets.push(voir); return b;
        },
        indice: function () { return x.i ? btn('💡 Indice', function () { api.dire('info', '💡 ' + x.i); }, 'xb-2') : null; }
      };
      TYPES[x.t](x, corps, api);
    });
  });
  maj(); prets.forEach(function (f) { f(true); });
  if (location.hash) { var c = document.getElementById(location.hash.slice(1)); if (c) c.scrollIntoView(); }
}

var TYPES = {};
function expl(x) { return x.e ? '<div class="xex">' + x.e + '</div>' : ''; }
/* une ligne d'algorithme par élément : renvoie le nombre de décalages de chaque ligne */
function decalages(L) {
  var d = 0, decl = false;
  return L.map(function (s) {
    if (decl && /^(début|variables|constantes|fonction|procédure)/i.test(s)) { d--; decl = false; }
    if (/^(fin|sinon)/i.test(s)) d = Math.max(0, d - 1);
    var ici = d; if (/^(variables|constantes)$/i.test(s)) { d++; decl = true; } else if (/^(début|sinon)$|(alors|faire)$/i.test(s)) d++; return ici;
  });
}
/* ------------------------------------------------------------ QCM : c = choix, r = bon indice (ou liste d'indices) */
TYPES.qcm = function (x, z, api) {
  var multi = Array.isArray(x.r), R = multi ? x.r : [x.r], nom = 'q' + Math.random().toString(36).slice(2), I = [], o = x.fixe ? x.c.map(function (_, i) { return i; }) : melange(x.c.length);
  if (multi) z.append(h('p', { class: 'xs', txt: 'Plusieurs réponses possibles.' }));
  var L = h('div', { class: 'xc' }); o.forEach(function (k) { var i = h('input', { type: multi ? 'checkbox' : 'radio', name: nom, value: k }); I.push(i); L.append(h('label', {}, [i, h('span', { html: x.c[k] })])); });
  function marque() { I.forEach(function (i) { i.parentNode.className = i.checked ? (R.indexOf(+i.value) >= 0 ? 'juste' : 'mal') : ''; }); }
  z.append(L, h('div', { class: 'xa' }, [btn('Vérifier', function () {
    var C = I.filter(function (i) { return i.checked; }).map(function (i) { return +i.value; }); if (!C.length) return api.dire('info', 'Choisis une réponse.');
    marque();
    if (C.length === R.length && C.every(function (c) { return R.indexOf(c) >= 0; })) api.gagne(); else api.rate(multi && C.every(function (c) { return R.indexOf(c) >= 0; }) ? 'Ce que tu as coché est juste, mais il en manque.' : 'Réfléchis encore, ou regarde la correction.');
  }), api.indice(), api.corr(function () { return '<ul>' + R.map(function (r) { return '<li>' + x.c[r] + '</li>'; }).join('') + '</ul>' + expl(x); })]));
  L.addEventListener('change', function () { I.forEach(function (i) { i.parentNode.className = ''; }); });
};

/* ------------------------------------------------------------ texte à trous : {{réponse||autre réponse}} */
function normTrou(s, l) {
  s = String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\u00a0/g, ' ').trim();
  if (l === 'algo') return Algo.deburr(s.replace(/<-/g, '←').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=|<>/g, '≠').replace(/[;\s]+$/, '')).replace(/\s*([^\wÀ-ÿ\s])\s*/g, '$1').replace(/\s+/g, ' ');
  if (l === 'c') return s.replace(/;$/, '').replace(/\s+/g, '');
  if (l === 'texte') return s.toLowerCase().replace(/\s+/g, ' ').replace(/−/g, '-');
  return s.replace(/\s+/g, ' ');
}
TYPES.trou = function (x, z, api) {
  var pre = h(x.para ? 'div' : 'pre', { class: 'xp' + (x.para ? ' para' : '') }), I = [], essais = 0;
  x.code.split(/(\{\{[\s\S]*?\}\}(?!\}))/).forEach(function (m) {
    if (!/^\{\{/.test(m)) { if (x.para) pre.append(h('span', { html: m })); else pre.append(m); return; }
    var A = m.slice(2, -2).split('||'), i = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'trou ' + (I.length + 1), size: Math.max(3, Math.min(34, Math.max.apply(null, A.map(function (a) { return a.length; })) + 1)) });
    i.rep = A; I.push(i); pre.append(i);
    i.addEventListener('input', function () { i.className = ''; }); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') verif(); });
  });
  function verif() {
    var bon = 0, vide = 0; essais++;
    I.forEach(function (i) { var v = normTrou(i.value, x.l), k = i.value.trim() !== '' && i.rep.some(function (r) { return normTrou(r, x.l) === v; }); if (!i.value.trim()) vide++; i.className = i.value.trim() ? (k ? 'juste' : 'mal') : ''; if (k) bon++; });
    if (bon === I.length) api.gagne(); else api.rate(bon + ' / ' + I.length + ' trous justes.' + (vide ? ' Il en reste ' + vide + ' à remplir.' : ''));
  }
  z.append(pre);
  if (x.banque) z.append(h('p', { class: 'xs', html: 'Mots à utiliser : ' + x.banque.slice().sort().map(function (b) { return '<code>' + esc(b) + '</code>'; }).join(' ') }));
  if (x.l === 'algo') z.append(symboles(function () { return I.indexOf(document.activeElement) >= 0 ? document.activeElement : z.dernier; }));
  I.forEach(function (i) { i.addEventListener('focus', function () { z.dernier = i; }); });
  z.append(h('div', { class: 'xa' }, [btn('Vérifier', verif), api.indice(), api.corr(function () { var t = x.para ? 'div' : 'pre'; return '<' + t + '>' + x.code.split(/(\{\{[\s\S]*?\}\}(?!\}))/).map(function (m) { return /^\{\{/.test(m) ? '<mark>' + esc(m.slice(2, -2).split('||')[0]) + '</mark>' : x.para ? m : esc(m); }).join('') + '</' + t + '>' + expl(x); })]));
};
function inserer(t, s) { if (!t) return; var a = t.selectionStart, b = t.selectionEnd; t.value = t.value.slice(0, a) + s + t.value.slice(b); t.focus(); t.selectionStart = t.selectionEnd = a + s.length; t.dispatchEvent(new Event('input')); }
function symboles(cible, plus) {
  var d = h('div', { class: 'xsy' }); ['←', '≤', '≥', '≠'].concat(plus || []).forEach(function (s) { var t = Array.isArray(s) ? s : [s, s], b = btn(t[0], function () { inserer(cible(), typeof t[1] === 'function' ? t[1](cible()) : t[1]); }, 'xb-s'); b.addEventListener('mousedown', function (e) { e.preventDefault(); }); d.append(b); }); return d;
}

/* ------------------------------------------------------------ trace : le tableau est calculé par l'interpréteur, l'élève remplit les cases */
TYPES.trace = function (x, z, api) {
  var r = Algo.lancer(x.code, { entrees: x.entrees }), V = [], aT = false, aS = false, I = [];
  r.trace.forEach(function (t) { Object.keys(t.set).forEach(function (v) { if (V.indexOf(v) < 0) V.push(v); }); if (t.test !== undefined) aT = true; if (t.out !== undefined) aS = true; });
  z.append(numerote(x.code)); if (x.entrees && x.entrees.length) z.append(h('p', { class: 'xs', html: 'Au clavier, on tape : <code>' + x.entrees.join('</code> puis <code>') + '</code>' }));
  function champ(v) { var i = h('input', { type: 'text', size: Math.max(4, Math.min(16, v.length + 1)), autocomplete: 'off', autocapitalize: 'off', 'aria-label': 'case à remplir' }); i.rep = v; I.push(i); i.addEventListener('input', function () { i.className = ''; }); return h('td', {}, [i]); }
  var tb = h('tbody'); r.trace.forEach(function (t) { tb.append(h('tr', {}, [h('th', { txt: String(t.l) })].concat(V.map(function (v) { return t.set[v] !== undefined ? champ(t.set[v]) : h('td', { class: 'rien', txt: '' }); }), aT ? [t.test !== undefined ? champ(t.test ? 'vrai' : 'faux') : h('td')] : [], aS ? [t.out !== undefined ? champ(t.out) : h('td')] : []))); });
  z.append(h('div', { class: 'xw' }, [h('table', { class: 'xtr' }, [h('thead', {}, [h('tr', {}, ['ligne'].concat(V, aT ? ['test'] : [], aS ? ['affichage'] : []).map(function (c) { return h('th', { txt: c }); }))]), tb])]));
  function pareil(a, b) { a = Algo.deburr(a.trim()).replace(',', '.').replace(/^["']|["']$/g, ''); b = Algo.deburr(b.trim()); if (b === 'vrai' || b === 'faux') return a === b || a === b[0]; return a === b || (a !== '' && !isNaN(a) && !isNaN(b) && b !== '' && +a === +b); }
  z.append(h('div', { class: 'xa' }, [btn('Vérifier', function () { var b = 0; I.forEach(function (i) { var k = i.value.trim() !== '' && pareil(i.value, i.rep); i.className = i.value.trim() ? (k ? 'juste' : 'mal') : ''; if (k) b++; }); if (b === I.length) api.gagne(); else { api.rate(b + ' / ' + I.length + ' cases justes. Corrige la première case rouge : souvent, les suivantes en dépendent.'); } }), api.indice(), api.corr(function () { return tableau(r.trace) + expl(x); })]));
};
function tableau(T) {
  var V = []; T.forEach(function (t) { Object.keys(t.set).forEach(function (v) { if (V.indexOf(v) < 0) V.push(v); }); });
  return '<div class="xw"><table class="xtr"><thead><tr><th>ligne</th>' + V.map(function (v) { return '<th>' + esc(v) + '</th>'; }).join('') + '<th>test</th><th>affichage</th></tr></thead><tbody>' + T.map(function (t) { return '<tr><th>' + t.l + '</th>' + V.map(function (v) { return '<td>' + (t.set[v] === undefined ? '' : esc(t.set[v])) + '</td>'; }).join('') + '<td>' + (t.test === undefined ? '' : t.test ? 'vrai' : 'faux') + '</td><td>' + (t.out !== undefined ? esc(t.out) : t.ret !== undefined ? 'retourne ' + esc(t.ret) : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
}
function numerote(code) { return h('pre', { class: 'xnum' }, code.split('\n').map(function (l) { return h('span', { txt: l + '\n' }); })); }

/* ------------------------------------------------------------ lignes à remettre dans l'ordre */
TYPES.ordre = function (x, z, api) {
  var L = x.lignes.map(function (s) { return s.trim(); }), O, ul = h('ol', { class: 'xo' }), prise = null;
  do O = melange(L.length); while (L.length > 1 && O.map(function (i) { return L[i]; }).join('\n') === L.join('\n'));
  function dessine(f) {
    ul.textContent = ''; var D = x.l === 'algo' ? decalages(O.map(function (k) { return L[k]; })) : null;
    O.forEach(function (k, p) {
      var s = L[k], d = D ? D[p] : 0;
      var li = h('li', { draggable: 'true' }, [h('code', { txt: s, style: 'margin-left:' + (d * 1.6) + 'em' }), h('span', {}, [fl('▲', p, -1), fl('▼', p, 1)])]);
      li.addEventListener('dragstart', function (e) { prise = p; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); }); li.addEventListener('dragover', function (e) { e.preventDefault(); }); li.addEventListener('drop', function (e) { e.preventDefault(); if (prise === null) return; var m = O.splice(prise, 1)[0]; O.splice(p, 0, m); prise = null; dessine(); });
      ul.append(li);
    });
    if (f) { var b = ul.children[f[0]].querySelectorAll('button')[f[1]]; if (b.disabled) b = ul.children[f[0]].querySelectorAll('button')[1 - f[1]]; b.focus(); }
  }
  function fl(t, p, s) { var b = btn(t, function () { var m = O[p]; O[p] = O[p + s]; O[p + s] = m; dessine([p + s, s < 0 ? 0 : 1]); }, 'xb-s'); b.disabled = p + s < 0 || p + s >= O.length; b.setAttribute('aria-label', (s < 0 ? 'Monter' : 'Descendre') + ' la ligne ' + (p + 1)); return b; }
  dessine(); z.append(ul, h('div', { class: 'xa' }, [btn('Vérifier', function () {
    var M = O.map(function (i) { return L[i]; });
    if (M.join('\n') === L.join('\n')) return api.gagne();
    if (x.tests) { var T = x.tests.map(function (t) { return Algo.tester(M.join('\n'), t); }), m = T.filter(function (t) { return !t.ok; }); if (!m.length) return api.gagne('Ton ordre est différent du mien, mais il marche aussi.'); return api.rate(m[0].msg ? esc(m[0].msg) : 'Test « ' + esc(m[0].nom) + ' » : attendu ' + esc(m[0].attendu) + ', obtenu ' + esc(m[0].obtenu)); }
    var k = 0; while (M[k] === L[k]) k++; api.rate(k ? 'Les ' + k + ' premières lignes sont bien placées.' : 'La première ligne n\'est pas la bonne.');
  }), api.indice(), api.corr(function () { var D = x.l === 'algo' ? decalages(L) : null; return '<pre>' + esc(L.map(function (l, i) { return D ? '    '.repeat(D[i]) + l : x.lignes[i]; }).join('\n')) + '</pre>' + expl(x); })]));
};

/* ------------------------------------------------------------ écrire et lancer un algorithme */
TYPES.code = function (x, z, api) {
  var dep = x.depart || '', ta = h('textarea', { class: 'xed', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Éditeur d\'algorithme', wrap: 'off' }), nl = h('div', { class: 'xln', 'aria-hidden': 'true' });
  ta.value = lireLS(api.cle, null) || dep;
  function lignes() { var n = ta.value.split('\n').length, s = ''; for (var i = 1; i <= n; i++) s += i + '\n'; nl.textContent = s; ta.rows = Math.max(6, Math.min(32, n + 1)); }
  ta.addEventListener('input', function () {
    var p = ta.selectionStart, a = ta.value.slice(0, p), b = a.replace(/<-$/, '←').replace(/<=$/, '≤').replace(/>=$/, '≥').replace(/(!=|<>)$/, '≠');
    if (a !== b) { ta.value = b + ta.value.slice(p); ta.selectionStart = ta.selectionEnd = b.length; }
    ecrireLS(api.cle, ta.value); lignes();
  });
  ta.addEventListener('scroll', function () { nl.scrollTop = ta.scrollTop; });
  var echap = false;
  ta.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { echap = true; return; }
    if (e.key === 'Tab' && !echap && !e.shiftKey) { e.preventDefault(); inserer(ta, '    '); }
    if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); var l = ta.value.slice(0, ta.selectionStart).split('\n').pop(), i = /^\s*/.exec(l)[0]; if (/(alors|faire|sinon|début|debut|variables|constantes)\s*$/i.test(l)) i += '    '; inserer(ta, '\n' + i); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); lance(); }
    if (e.key !== 'Shift') echap = false;
  });
  ta.addEventListener('blur', function () { echap = false; });
  function ind(t) { return /^\s*/.exec(t.value.slice(0, t.selectionStart).split('\n').pop())[0]; }
  function mod(a, b) { return function (t) { var i = ind(t); return a + '\n' + i + '    \n' + i + b + '\n'; }; }
  z.append(symboles(function () { return ta; }, [['si', mod('si () alors', 'finsi')], ['pour', mod('pour (i allant de 1 à n pas 1) faire', 'finpour')], ['tantque', mod('tantque () faire', 'fintantque')]]), h('div', { class: 'xcode' }, [nl, ta]));
  var cl = h('input', { type: 'text', class: 'xcl', value: x.appel || (x.entrees || []).join(' '), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  z.append(h('label', { class: 'xs' }, [x.appel ? 'Appel à essayer : ' : '⌨️ Clavier (valeurs séparées par des espaces) : ', cl]));
  var cl2 = x.appel && x.entrees ? h('input', { type: 'text', class: 'xcl', value: x.entrees.join(' '), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }) : null; if (cl2) z.append(h('label', { class: 'xs' }, ['⌨️ Clavier : ', cl2]));
  function run() { if (x.appel) return Algo.lancer(ta.value, { entrees: cl2 ? cl2.value.match(/\S+/g) || [] : [], principal: 'variables\n entier zz ;\ndébut\n écrire ' + cl.value + ' ;\nfin' }); return Algo.lancer(ta.value, { entrees: (cl.value.match(/"[^"]*"|[^\s;]+/g) || []) }); }
  function err(r) { return '<strong>⚠️ ' + (r.ligne ? 'Ligne ' + r.ligne + ' : ' : '') + '</strong>' + esc(r.erreur); }
  function sel(l) { if (!l) return; var L = ta.value.split('\n'), a = L.slice(0, l - 1).join('\n').length + (l > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(a, a + (L[l - 1] || '').length); }
  function mal(r) { return r.mal && r.mal.length ? '<p class="xmal">📐 Indentation à revoir ligne(s) ' + r.mal.slice(0, 6).join(', ') + '. À l\'examen, c\'est obligatoire : une instruction par ligne, 4 espaces de plus dans <code>variables</code>, <code>début</code>, <code>si</code>, <code>sinon</code>, <code>pour</code> et <code>tantque</code>, et le mot de fin aligné avec son début.</p>' : ''; }
  function sortie(r) { return '<pre class="xsortie">' + (esc(r.texte) || '(rien ne s\'affiche)') + '</pre>'; }
  function lance() { var r = run(); if (r.ok) api.dire('info', '<strong>Affichage :</strong>' + sortie(r) + mal(r)); else { api.dire('faux', (r.texte ? sortie(r) : '') + err(r)); sel(r.ligne); } }
  function trace() {
    var r = run(); if (r.syntaxe) { api.dire('faux', err(r)); return sel(r.ligne); }
    var T = r.trace.slice(0, 150);
    api.dire('info', tableau(T) + (r.trace.length > 150 ? '<p>(150 premières lignes)</p>' : '') + (r.erreur ? '<p>' + err(r) + '</p>' : ''));
  }
  function verif() {
    var T = x.tests.map(function (t) { return Algo.tester(ta.value, t); }), s = T.filter(function (t) { return t.r.syntaxe; })[0]; if (s) { api.rate(esc(s.msg)); return sel(s.r.ligne); }
    var tab = '<ul class="xtests">' + T.map(function (t) { return '<li>' + (t.ok ? '✅ ' : '❌ ') + '<code>' + esc(t.nom) + '</code>' + (t.ok ? '' : t.msg ? ' ' + esc(t.msg) : ' attendu <code>' + esc(t.attendu) + '</code>, obtenu <code>' + esc(t.obtenu) + '</code>') + '</li>'; }).join('') + '</ul>';
    if (T.every(function (t) { return t.ok; })) { if (T[0].r.mal && T[0].r.mal.length) api.rate('Le calcul est juste, mais l\'indentation non.' + mal(T[0].r)); else api.gagne('Indentation correcte.' + tab); } else api.rate(T.filter(function (t) { return t.ok; }).length + ' / ' + T.length + ' tests passés.' + tab);
  }
  z.append(h('div', { class: 'xa' }, [x.libre ? null : btn('🧪 Vérifier', verif), btn('▶ Lancer', lance, x.libre ? '' : 'xb-2'), btn('🔍 Voir la trace', trace, 'xb-2'), api.indice(), x.sol ? api.corr(function () { return '<pre>' + esc(x.sol) + '</pre>' + expl(x); }) : null, btn('↺ Code de départ', function () { if (ta.value === dep || confirm('Remettre le code de départ ? Ton code sera perdu.')) { ta.value = dep; ecrireLS(api.cle, null); lignes(); } }, 'xb-lien')]));
  lignes();
};

/* ------------------------------------------------------------ terminal */
TYPES.shell = function (x, z, api) {
  var M = window.MONDES || {}, cfg = x.monde ? M[x.monde] : x, hist = [], ph = 0, S, sorties = '';
  function neuf() { var s = Shell.creer({ fichiers: cfg.fichiers, reps: cfg.reps, cwd: x.cwd || cfg.cwd }); (x.avant || []).forEach(function (c) { s.exec(c); }); return s; }
  function net(s) { return s.split('\n').map(function (l) { return l.trim().replace(/\s+/g, ' '); }).join('\n').trim(); }
  var ecran = h('div', { class: 'xterm', role: 'log', 'aria-live': 'polite' }), ps = h('span', { class: 'xps' }), inp = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Ligne de commande' });
  var boite = h('div', { class: 'xshell' }, [ecran, h('div', { class: 'xli' }, [ps, inp])]); boite.addEventListener('click', function () { if (!String(getSelection())) inp.focus(); });
  function init() { S = neuf(); ecran.textContent = ''; sorties = ''; ps.textContent = S.invite(); }
  function attendu() { var s = neuf(), o = ''; x.sol.split('\n').forEach(function (l) { o = s.exec(l).out; }); return { out: o, etat: JSON.stringify(s.etat()), cwd: s.cwd() }; }
  function exe(l) {
    ecran.append(h('div', {}, [h('span', { class: 'xps', txt: S.invite() }), l]));
    if (l.trim()) { hist.push(l); if (l.trim() === 'clear') ecran.textContent = ''; else { var r = S.exec(l); if (r.out) ecran.append(h('div', { txt: r.out.replace(/\n$/, '') })); if (r.err) ecran.append(h('div', { class: 'xerr', txt: r.err.replace(/\n$/, '') })); if (!x.libre) controle(r, l); } }
    ph = hist.length; ps.textContent = S.invite(); ecran.scrollTop = ecran.scrollHeight;
  }
  function controle(r, l) {
    var a = attendu(), v = x.verif || 'sortie', ok = true;
    // un echo ne compte que si la solution en est un, et avec une variable si la solution en utilise une (pas de réponse recopiée en dur)
    if (v !== 'etat') { var fin = x.sol.split('\n').pop(), E = /^\s*(echo|printf)\b/; ok = net(r.out) === net(a.out) && net(a.out) !== '' && (!E.test(l) || (E.test(fin) && (fin.indexOf('$') < 0 || l.indexOf('$') >= 0))); }
    if (v !== 'sortie') ok = ok && JSON.stringify(S.etat()) === a.etat && (!x.lieu || S.cwd() === a.cwd);
    if (ok) api.gagne(l.trim() !== x.sol.trim() ? 'Une autre façon de faire : <pre>' + esc(x.sol) + '</pre>' : ''); else if (api.res.className !== 'xr bon') api.dire('', '');
  }
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var l = inp.value; inp.value = ''; exe(l); }
    else if (e.key === 'ArrowUp' && ph > 0) { e.preventDefault(); inp.value = hist[--ph]; } else if (e.key === 'ArrowDown') { ph = Math.min(hist.length, ph + 1); inp.value = hist[ph] || ''; }
    else if (e.key === 'Tab' && !e.shiftKey && inp.value.slice(0, inp.selectionStart).match(/\S$/)) {
      e.preventDefault(); var d = /(\S*)$/.exec(inp.value)[1], i = d.lastIndexOf('/') + 1, ls = neufLs(d.slice(0, i)).filter(function (f) { return f.startsWith(d.slice(i)); });
      if (ls.length) { var c = ls[0]; ls.forEach(function (f) { while (!f.startsWith(c)) c = c.slice(0, -1); }); inp.value = inp.value.slice(0, inp.value.length - d.length + i) + c; }
    }
  });
  function neufLs(d) { var e = S.etat(), b = (d[0] === '/' ? d : d[0] === '~' ? '/home/alice' + d.slice(1) : S.cwd() + '/' + d).replace(/\/+$/, ''), p = []; b.split('/').forEach(function (s) { if (s === '..') p.pop(); else if (s && s !== '.') p.push(s); }); b = '/' + p.join('/') + (p.length ? '/' : ''); return Object.keys(e).filter(function (f) { return f.startsWith(b) && f.length > b.length && f.slice(b.length).indexOf('/') < 0; }).map(function (f) { return f.slice(b.length) + (e[f] === 'REP' ? '/' : ''); }); }
  var F = Object.keys(cfg.fichiers || {}).filter(function (f) { return !x.montre || x.montre.some(function (m) { return f.endsWith(m); }); });
  if (F.length) z.append(h('details', { class: 'xf' }, [h('summary', { txt: '📄 Voir les fichiers de l\'exercice' })].concat(F.map(function (f) { var v = cfg.fichiers[f]; return h('div', {}, [h('code', { txt: f }), h('pre', { txt: (typeof v === 'string' ? v : v.t) || '(vide)' })]); }))));
  z.append(boite, h('div', { class: 'xa' }, [btn('Exécuter', function () { var l = inp.value; inp.value = ''; exe(l); inp.focus(); }), api.indice(), x.sol ? api.corr(function () { return '<pre>' + esc(x.sol) + '</pre>' + expl(x); }) : null, btn('↺ Terminal neuf', function () { init(); api.dire('', ''); }, 'xb-lien')]));
  init();
};

/* ------------------------------------------------------------ regex : reconnaître les bonnes lignes et seulement elles */
TYPES.regex = function (x, z, api) {
  var inp = h('input', { type: 'text', class: 'xcl', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Expression régulière', placeholder: '^…$' }), ul = h('ul', { class: 'xre' }), T = x.oui.map(function (s) { return [s, true]; }).concat(x.non.map(function (s) { return [s, false]; })), o = melange(T.length), gagne = false;
  function maj() {
    var r = null, err = null, bon = 0; if (inp.value) try { r = Shell.regex(inp.value, true); } catch (e) { err = String(e); }
    ul.textContent = ''; o.forEach(function (k) { var s = T[k][0], m = r && r.exec(s), juste = !!m === T[k][1]; if (juste) bon++; var li = h('li', { class: r ? (juste ? 'juste' : 'mal') : '' }, [h('span', { class: 'xvoulu', txt: T[k][1] ? 'à garder' : 'à rejeter' })]); if (m) li.append(h('code', { html: esc(s.slice(0, m.index)) + '<mark>' + esc(m[0]) + '</mark>' + esc(s.slice(m.index + m[0].length)) })); else li.append(h('code', { txt: s })); ul.append(li); });
    if (err) api.dire('faux', esc(err)); else if (r && bon === T.length) { if (!gagne) api.gagne(inp.value !== x.sol ? 'Autre réponse possible : <code>' + esc(x.sol) + '</code>' : ''); gagne = true; } else { gagne = false; api.dire('', r ? bon + ' / ' + T.length + ' lignes bien classées.' : ''); }
  }
  inp.addEventListener('input', maj); z.append(h('label', { class: 'xs' }, ['grep -E \'', inp, '\'']), ul, h('div', { class: 'xa' }, [api.indice(), api.corr(function () { return '<pre>' + esc(x.sol) + '</pre>' + expl(x); })])); maj();
};

/* ------------------------------------------------------------ questions tirées au hasard, sans fin */
TYPES.gen = function (x, z, api) {
  var but = x.but || 3, serie = 0, vu, Q, C, k = -1, cpt = h('p', { class: 'xs' }), z2 = h('div'); z.append(cpt, z2);
  var bC = api.corr(function () { vu = true; return '<p><strong>Réponse : </strong>' + C.map(function (c) { return (c.n ? c.n + ' : ' : '') + c.r[0]; }).join(' ; ') + '</p><div class="xex">' + Q.e + '</div>'; });
  function compteur() { cpt.textContent = serie >= but ? 'Objectif atteint : ' + serie + ' bonnes réponses. Tu peux continuer.' : 'Objectif : ' + but + ' bonnes réponses (' + serie + ' / ' + but + '). Une correction ouverte avant de répondre ne compte pas.'; }
  function neuve() {
    k = (k + 1) % x.g.length; Q = Repr.gen[x.g[k]](); vu = false; C = Q.champs || [{ r: Q.r, t: Q.t }]; z2.textContent = ''; api.dire('', ''); api.neuve();
    var F = C.map(function (c) { if (c.choix) { var s = h('select', { 'aria-label': c.n }, [h('option', { value: '', txt: '…' })].concat(c.choix.map(function (o) { return h('option', { txt: o }); }))); c.i = s; return h('label', {}, [c.n + ' ', s]); } c.i = h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', size: Math.max(8, Math.min(26, String(c.r[0]).length + 4)), 'aria-label': c.n || 'Réponse' }); c.i.addEventListener('keydown', function (e) { if (e.key === 'Enter') verif(); }); return h('label', {}, [(c.n || 'Réponse') + ' ', c.i]); });
    z2.append(h('div', { class: 'xgq', html: Q.q }), h('div', { class: 'xgr' }, F), h('div', { class: 'xa' }, [btn('Vérifier', verif), bC, btn('Autre question →', neuve, 'xb-2')])); compteur();
  }
  function montre(t, s) { api.dire(t, s + '<div class="xex">' + Q.e + '</div>'); }
  function verif() {
    if (C.some(function (c) { return !c.i.value.trim(); })) return api.dire('info', 'Remplis la réponse d\'abord.');
    var F = C.filter(function (c) { var b = Repr.juste(c.i.value, c); c.i.className = b ? 'juste' : 'mal'; return !b; });
    if (F.length) return api.rate(C.length > 1 ? 'À revoir : ' + F.map(function (c) { return c.n; }).join(', ') + '.' : 'Refais le calcul, ou ouvre la correction pas à pas.' + (C[0].t === 'fixe' ? ' Il faut donner tous les bits ou chiffres, zéros compris.' : ''));
    if (!vu) { serie++; vu = true; compteur(); } if (serie === but) { api.gagne('Objectif atteint. <div class="xex">' + Q.e + '</div>'); } else montre('bon', '<strong>✅ Juste !</strong>');
  }
  neuve();
};

/* ------------------------------------------------------------ outils à manipuler */
var OUTILS = {
  octet: function (z) {
    var b = '00101101', T = h('div', { class: 'xbits' }), R = h('div', { class: 'xw' });
    function maj() {
      T.textContent = ''; b.split('').forEach(function (c, i) { T.append(h('button', { type: 'button', class: 'bit' + (c === '1' ? ' un' : ''), 'aria-pressed': c === '1' ? 'true' : 'false', 'aria-label': 'bit ' + (7 - i), onclick: function () { b = b.slice(0, i) + (c === '1' ? '0' : '1') + b.slice(i + 1); maj(); T.children[i].focus(); } }, [h('b', { txt: c }), h('small', { txt: String(1 << (7 - i)) })])); });
      var n = parseInt(b, 2), s = Repr.dec2(b), va = parseInt(b.slice(1), 2), L = [['Non signé', n], ['Signe + valeur absolue', (b[0] === '1' ? '−' : '+') + va], ['Complément à 1', b[0] === '1' ? '−' + (255 - n) : n], ['<strong>Complément à 2</strong>', String(s).replace('-', '−')], ['Hexadécimal', Repr.hx(n, 2)], ['Virgule fixe [5,3] non signé', Repr.fr(n / 8)], ['Virgule fixe [5,3] signé', Repr.fr(s / 8)], ['Flottant [S,3,4]', b.slice(1, 4) === '000' ? 'réservé (exposant 000)' : Repr.fr(Repr.decF(b, 3, 4))], ['Caractère ASCII', n > 32 && n < 127 ? '« ' + esc(String.fromCharCode(n)) + ' »' : n < 33 || n === 127 ? 'code de contrôle ou espace' : 'hors ASCII (plus de 127)']];
      R.innerHTML = '<table><tr><th>On lit cet octet comme…</th><th>Valeur</th></tr>' + L.map(function (l) { return '<tr><td>' + l[0] + '</td><td>' + l[1] + '</td></tr>'; }).join('') + '</table>';
    }
    z.append(T, R); maj();
  },
  float: function (z) {
    var i = h('input', { type: 'text', value: '-9.5', size: 12, 'aria-label': 'Nombre décimal' }), T = h('div', { class: 'xf32' }), R = h('div');
    function voir(s) { T.textContent = ''; s.split('').forEach(function (c, k) { T.append(h('button', { type: 'button', class: k === 0 ? 'fs' : k < 9 ? 'fe' : 'fm', 'aria-label': 'bit ' + k, txt: c, onclick: function () { var n = s.slice(0, k) + (c === '1' ? '0' : '1') + s.slice(k + 1); i.value = String(Repr.deF32(n)); voir(n); T.children[k].focus(); } })); }); var E = parseInt(s.slice(1, 9), 2), v = Repr.deF32(s); R.innerHTML = '<p>Hexa : <code>' + Repr.hx(parseInt(s, 2), 8) + '</code> · valeur réellement stockée : <strong>' + Repr.fr(v) + '</strong></p>' + (E > 0 && E < 255 ? Repr.expliqDecF(s, 8, 23).replace(/[\d,]{12,}(e[-+]\d+)?/g, function (m) { return m.length > 20 ? m : m; }) : '<p>Exposant ' + (E ? '11111111' : '00000000') + ' : cas réservé (zéro, infini…).</p>'); }
    function maj() { var v = parseFloat(i.value.replace(',', '.')); if (!isNaN(v)) voir(Repr.f32(v)); } i.addEventListener('input', maj);
    z.append(h('label', { class: 'xs' }, ['Tape un nombre : ', i]), h('p', { class: 'xs', html: '<span class="lg fs">signe</span> <span class="lg fe">exposant (8 bits)</span> <span class="lg fm">mantisse (23 bits)</span> Clique sur un bit pour le changer.' }), T, R); maj();
  },
  hamming: function (z) {
    var d = '1010', w, T = h('div', { class: 'xbits' }), R = h('div'), i = h('input', { type: 'text', value: d, size: 5, maxlength: 4, 'aria-label': 'Message de 4 bits' });
    var N = ['D3', 'D2', 'D1', 'C2', 'D0', 'C1', 'C0'];
    function maj() { T.textContent = ''; var s = Repr.syndrome(w), p = Repr.pos(s); w.split('').forEach(function (c, k) { T.append(h('button', { type: 'button', class: 'bit' + (c === '1' ? ' un' : '') + (7 - k === p ? ' erreur' : ''), 'aria-label': N[k], onclick: function () { w = w.slice(0, k) + (c === '1' ? '0' : '1') + w.slice(k + 1); maj(); T.children[k].focus(); } }, [h('b', { txt: c }), h('small', { txt: N[k] + ' · ' + (7 - k) })])); }); R.innerHTML = Repr.expliqHam(w); }
    i.addEventListener('input', function () { if (/^[01]{4}$/.test(i.value)) { w = Repr.hamming(i.value); maj(); } });
    z.append(h('label', { class: 'xs' }, ['Message (4 bits) : ', i]), h('p', { class: 'xs', txt: 'Clique sur un bit pour simuler une erreur de transmission, et regarde le calcul retrouver sa position. Essaie ensuite avec deux erreurs : la correction se trompe !' }), T, R); w = Repr.hamming(d); maj();
  },
  utf8: function (z) {
    var i = h('input', { type: 'text', value: 'é€L1', size: 16, 'aria-label': 'Texte' }), R = h('div');
    function maj() { var A = Array.from(i.value).slice(0, 12); R.innerHTML = '<div class="xw"><table><tr><th>Caractère</th><th>Unicode</th><th>Octets (binaire)</th><th>Hexa</th></tr>' + A.map(function (c) { var cp = c.codePointAt(0), o = Repr.utf8(cp); return '<tr><td>' + esc(c) + '</td><td>U+' + Repr.hx(cp, 4) + '</td><td class="mono">' + o.map(function (x, k) { var b = Repr.b2(x, 8), n = o.length === 1 ? 1 : k ? 2 : o.length + 1; return '<span class="ent">' + b.slice(0, n) + '</span>' + b.slice(n); }).join(' ') + '</td><td class="mono">' + o.map(function (x) { return Repr.hx(x, 2); }).join(' ') + '</td></tr>'; }).join('') + '</table></div><p class="xs">En orange : les bits d\'en-tête (0, 110, 1110, 11110, et 10 pour les octets suivants). Le reste, collé bout à bout, donne le numéro Unicode.</p>'; }
    i.addEventListener('input', maj); z.append(h('label', { class: 'xs' }, ['Tape un texte : ', i]), R); maj();
  }
};
TYPES.outil = function (x, z) { OUTILS[x.o](z); };

/* progression affichée sur les pages d'accueil : <span data-exo="id-de-page"></span> */
function badges() { document.querySelectorAll('[data-exo]').forEach(function (e) { var d = lireLS('exo:' + e.getAttribute('data-exo'), null); if (d && d.n) { var k = Object.keys(d.ok || {}).length; e.textContent = k >= d.n ? '✅ tout réussi' : k + ' / ' + d.n + ' réussis'; } }); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', badges); else badges();
window.Exos = { page: page };
})();
