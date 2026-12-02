/* Ketel One · 75LAB — ampliar renders (capítulo Criação): clique abre em tela cheia; setas trocam as vistas da peça; Esc fecha */
(function () {
  var ov = document.createElement('div');
  ov.id = 'zoom';
  ov.hidden = true;
  ov.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="z-ant" aria-label="Vista anterior">‹</button><button class="z-prox" aria-label="Próxima vista">›</button>' +
    '<button class="z-fechar" aria-label="Fechar (Esc)">Fechar ✕</button><p class="z-cont"></p>';
  document.body.appendChild(ov);
  var img = ov.querySelector('img'), cap = ov.querySelector('figcaption'), cont = ov.querySelector('.z-cont');
  var lista = [], i = 0;

  function mostrar() {
    var el = lista[i];
    img.src = el.dataset.zoom;
    img.alt = el.alt || '';
    cap.textContent = el.alt || '';
    cont.textContent = lista.length > 1 ? (i + 1) + ' / ' + lista.length : '';
    ov.querySelector('.z-ant').hidden = ov.querySelector('.z-prox').hidden = lista.length < 2;
  }
  function abrir(el) {
    var g = el.dataset.grupo;
    lista = g ? [].slice.call(document.querySelectorAll('img[data-zoom][data-grupo="' + g + '"]')) : [el];
    i = Math.max(0, lista.indexOf(el));
    mostrar(); ov.hidden = false; document.body.classList.add('zoom-on');
  }
  function fechar() { ov.hidden = true; document.body.classList.remove('zoom-on'); img.removeAttribute('src'); }
  function passo(d) { i = (i + d + lista.length) % lista.length; mostrar(); }

  // fase de captura: o clique na imagem não troca de tela
  window.addEventListener('click', function (e) {
    if (!ov.hidden) {
      e.stopPropagation(); e.preventDefault();
      if (e.target.closest('.z-prox')) passo(1);
      else if (e.target.closest('.z-ant')) passo(-1);
      else if (e.target.closest('.z-fechar') || e.target === ov || e.target.tagName === 'FIGURE') fechar();
      return;
    }
    var el = e.target.closest && e.target.closest('img[data-zoom]');
    if (el) { e.stopPropagation(); e.preventDefault(); abrir(el); }
  }, true);
  window.addEventListener('keydown', function (e) {
    if (ov.hidden) return;
    e.stopPropagation(); e.preventDefault();
    if (e.key === 'Escape') fechar();
    else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'ArrowDown') passo(1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') passo(-1);
  }, true);
  window.addEventListener('wheel', function (e) { if (!ov.hidden) e.stopImmediatePropagation(); }, true);
})();
