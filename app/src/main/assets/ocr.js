(function () {
  if (window.__scoutOcr || !window.ScoutOCR) return; window.__scoutOcr = 1;
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:700px;white-space:pre-line;font-size:10px;opacity:0;pointer-events:none';
  document.body.appendChild(box);
  var dbg = document.createElement('div');
  dbg.style.cssText = 'position:fixed;left:4px;top:30px;z-index:2147483646;max-width:75%;background:rgba(0,0,0,.75);color:#9f9;font:11px sans-serif;padding:3px 6px;border-radius:6px;pointer-events:none;display:none';
  document.body.appendChild(dbg);
  var feito = '', rodando = false;

  function mostra(t) { dbg.textContent = t; dbg.style.display = 'block'; }

  function candidatos() {
    var lista = [];
    document.querySelectorAll('canvas,img').forEach(function (e) {
      var r = e.getBoundingClientRect();
      var vis = r.width >= 150 && r.height >= 100 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      var pix = e.tagName === 'CANVAS' ? e.width * e.height : (e.naturalWidth || 0) * (e.naturalHeight || 0);
      if (vis || (e.tagName === 'CANVAS' && pix > 60000)) lista.push({ e: e, area: vis ? r.width * r.height : 0, pix: pix });
    });
    lista.sort(function (a, b) { return (b.area - a.area) || (b.pix - a.pix); });
    return lista.slice(0, 4).map(function (x) { return x.e; });
  }

  function ampliar(e) {
    var w = e.tagName === 'CANVAS' ? e.width : e.naturalWidth;
    var h = e.tagName === 'CANVAS' ? e.height : e.naturalHeight;
    if (!w || !h) return null;
    var f = Math.max(1, Math.min(3, 2400 / w));
    var c = document.createElement('canvas');
    c.width = Math.round(w * f); c.height = Math.round(h * f);
    var x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(e, 0, 0, c.width, c.height);
    return c;
  }

  function assinatura(e) {
    try {
      var c = document.createElement('canvas'); c.width = 48; c.height = 48;
      c.getContext('2d').drawImage(e, 0, 0, 48, 48);
      var u = c.toDataURL(), h = 0;
      for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) | 0;
      return e.tagName + h;
    } catch (x) { return 'x' + (e.src || '').length; }
  }

  function rodar(lista) {
    rodando = true;
    var textos = [], leram = 0, idx = 0, erros = 0, timer = null;
    function fim() {
      clearTimeout(timer);
      window.__scoutOcrOk = function () {};
      var tudo = textos.join('\n');
      box.textContent = tudo;
      rodando = false;
      mostra('OCR: ' + lista.length + ' imagens, ' + leram + ' lidas, ' + tudo.length + ' car.; vel.: ' +
        (/VELOCIDADE/i.test(tudo) ? 'sim' : 'nao') + (erros ? '; erros ' + erros : ''));
    }
    function prox() {
      clearTimeout(timer);
      if (idx >= lista.length) return fim();
      var e = lista[idx++], url = null;
      try { var c = ampliar(e); if (c) url = c.toDataURL('image/png'); } catch (x) { erros++; }
      if (!url) return prox();
      window.__scoutOcrOk = function (t) { leram++; textos.push(t); prox(); };
      timer = setTimeout(prox, 9000);
      try { window.ScoutOCR.ler(url.split(',')[1]); } catch (x) { erros++; prox(); }
    }
    mostra('OCR: lendo...');
    prox();
  }

  window.__scoutOcrOk = function () {};
  setInterval(function () {
    var aberto = /compartilhar atleta/i.test(document.body.innerText);
    if (!aberto) { box.textContent = ''; feito = ''; dbg.style.display = 'none'; return; }
    if (rodando) return;
    var lista = candidatos();
    if (!lista.length) { mostra('OCR: nenhuma imagem achada na tela'); return; }
    var sig = '';
    lista.forEach(function (e) { sig += assinatura(e) + '|'; });
    if (sig === feito) return;
    feito = sig;
    rodar(lista);
  }, 2000);
})();
