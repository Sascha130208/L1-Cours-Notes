/* Téléphone : code et tableaux lisibles sans rien couper à droite.
   - code trop large : les lignes vont à la ligne en gardant leur indentation ;
   - schémas, colonnes alignées et tableaux trop larges : défilement + petit rappel visible. */
(function () {
  /* un schéma à ne pas plier : traits de dessin, opérations posées en binaire, ou au moins 3 colonnes */
  function aligne(s) {
    return /[│└┬┘├┌┐]/.test(s) || s.split('\n').some(function (l) {
      if (/^\s*[01]+ {2,}(→|=)/.test(l)) return true;
      return (l.replace(/^\s*\d\d? +/, '').replace(/(\/\/|#|\/\*).*$/, '').match(/\S {3,}(?=\S)/g) || []).length > 1;
    });
  }
  function rappel(e) {
    var a = e.previousElementSibling;
    if (a && a.className === 'glisse') return;
    var p = document.createElement('p'); p.className = 'glisse'; p.textContent = '↔ Fais glisser avec le doigt pour voir la suite';
    e.parentNode.insertBefore(p, e);
  }
  function plier(pre) {
    var c = pre.querySelector('code') || pre;
    c.innerHTML = c.innerHTML.split('\n').map(function (l, i, T) {
      var n = l.match(/^ */)[0].length + 2;
      return '<span class="ligne" style="padding-left:' + n + 'ch;text-indent:-' + n + 'ch">' + l + (i < T.length - 1 ? '\n' : '') + '</span>';
    }).join('');
    pre.classList.add('plie');
  }
  function large(e) { return e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 2; }
  function lisible(zone) {
    [].forEach.call(zone.querySelectorAll('pre:not(.plie):not(.xp):not(.xsortie)'), function (pre) {
      if (!large(pre)) return;
      if (pre.classList.contains('tree') || aligne(pre.textContent)) rappel(pre); else plier(pre);
    });
    [].forEach.call(zone.querySelectorAll('table, .xw'), function (t) { if (large(t)) { rappel(t); t.classList.add('defile'); } });
  }
  window.lisible = lisible;
  function tout() { lisible(document); }
  tout();
  document.addEventListener('toggle', function (e) { if (e.target.open) lisible(e.target); }, true);
  window.addEventListener('resize', tout);
})();
