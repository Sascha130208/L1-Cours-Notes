/* Bouton « Cacher / Afficher les corrections » des pages d'exercices corrigés. Les corrections sont ouvertes par défaut. */
(function () {
  var D = [].slice.call(document.querySelectorAll('details.corr')), t = document.querySelector('.page h2, h2'); if (!D.length || !t) return;
  var cache = false; try { cache = localStorage.getItem('corrCachees') === '1'; } catch (e) {}
  var b = document.createElement('button'); b.type = 'button';
  b.style.cssText = 'font:inherit;font-weight:700;padding:10px 18px;border:0;border-radius:10px;background:#4338ca;color:#fff;cursor:pointer;margin:0 0 1em';
  function maj() { D.forEach(function (d) { d.open = !cache; }); b.textContent = cache ? '✅ Afficher toutes les corrections' : '🙈 Cacher les corrections'; }
  b.addEventListener('click', function () { cache = !cache; try { localStorage.setItem('corrCachees', cache ? '1' : '0'); } catch (e) {} maj(); });
  t.parentNode.insertBefore(b, t); maj();
})();
