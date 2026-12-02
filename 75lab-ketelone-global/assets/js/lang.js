/* Ketel One · 75LAB — seletor de língua. Abre em inglês (a leitora é a CEO global);
   o botão EN/PT troca e a escolha fica guardada no navegador. */
(function () {
  var CHAVE = 'ketelone-75lab-lang';
  var raiz = document.documentElement;
  var rotulos = {
    en: { html: 'en', ant: 'Previous screen', prox: 'Next screen', sum: 'Open contents (key M)', fechar: 'Close contents', lang: 'Switch to Portuguese', titulo: 'Contents' },
    pt: { html: 'pt-BR', ant: 'Tela anterior', prox: 'Próxima tela', sum: 'Abrir sumário (tecla M)', fechar: 'Fechar sumário', lang: 'Mudar para inglês', titulo: 'Sumário' }
  };

  function aplicar(l, guardar) {
    var r = rotulos[l] || rotulos.en;
    raiz.dataset.lang = l;
    raiz.setAttribute('lang', r.html);
    var set = function (id, rot) { var e = document.getElementById(id); if (e) e.setAttribute('aria-label', rot); };
    set('ant', r.ant); set('prox', r.prox); set('abrir', r.sum); set('fechar', r.fechar); set('lang', r.lang);
    var b = document.getElementById('lang');
    if (b) b.innerHTML = l === 'en' ? '<b>EN</b> <span>PT</span>' : '<span>EN</span> <b>PT</b>';
    if (typeof window.deckSumario === 'function') window.deckSumario();
    if (guardar) { try { localStorage.setItem(CHAVE, l); } catch (e) {} }
  }

  var inicial = 'en';
  try { var g = localStorage.getItem(CHAVE); if (g === 'pt' || g === 'en') inicial = g; } catch (e) {}
  aplicar(inicial, false);

  document.addEventListener('DOMContentLoaded', function () {
    aplicar(raiz.dataset.lang, false);
    var b = document.getElementById('lang');
    if (b) b.addEventListener('click', function () { aplicar(raiz.dataset.lang === 'pt' ? 'en' : 'pt', true); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'l' || e.key === 'L') aplicar(raiz.dataset.lang === 'pt' ? 'en' : 'pt', true);
  });
})();
