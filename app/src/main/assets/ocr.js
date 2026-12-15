(function () {
  if (window.__scoutOcr || !window.ScoutOCR) return; window.__scoutOcr = 1;
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:700px;white-space:pre-line;font-size:10px;opacity:0;pointer-events:none';
  document.body.appendChild(box);
  var feito = '';
  window.__scoutOcrOk = function (txt) { box.textContent = txt; };
  setInterval(function () {
    var aberto = /compartilhar atleta/i.test(document.body.innerText);
    var melhor = null;
    document.querySelectorAll('canvas').forEach(function (c) {
      if (c.width * c.height > (melhor ? melhor.width * melhor.height : 40000)) melhor = c;
    });
    if (!aberto || !melhor) { box.textContent = ''; feito = ''; return; }
    try {
      var url = melhor.toDataURL('image/png');
      var chave = url.length + url.slice(-200);
      if (chave === feito) return;
      feito = chave;
      window.ScoutOCR.ler(url.split(',')[1]);
    } catch (e) { window.ScoutOCR.erro(String(e)); }
  }, 2000);
})();
