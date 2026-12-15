(function () {
  if (window.__scout) return; window.__scout = 1;
  var A = ['VEL','ACE','AGI','POT','FÔL','PRE','DRI','MAR'];
  var NOMES = ['VELOCIDADE','ACELERACAO','AGILIDADE','POTENCIA','FOLEGO','PRECISAO','DRIBLE','MARCACAO'];
  var RAR = ['CRAQUE','ÍDOLO','GÊNIO','FENÔMENO'];
  var NUC = { GOL:[0,1,2,3,5], ZAG:[7,3,0,1,2], MEI:[5,6,2,0,4], ATA:[5,6,0,1,2] };
  var TOP = {
    GOL:{n:'Quique Munoz',r:'FENÔMENO',b:[29.6,29.6,20.9,20,0,29.6,7.9,26.5],i:[14,18,22,4,28,21,8,23]},
    ZAG:{n:'Enzo Peixoto',r:'GÊNIO',b:[30.6,30.6,28.6,28,26,26.8,26.5,30.6],i:[20,27,23,12,21,9,18,25]},
    MEI:{n:'Emir Vlašić',r:'GÊNIO',b:[26,26,27.9,22.9,22.4,24.2,29.6,14.6],i:[31,30,22,25,31,28,24,15]}
  };
  function pegar(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var mult = Object.assign({'CRAQUE':2.05,'ÍDOLO':2.05,'GÊNIO':2.05,'FENÔMENO':2.05}, pegar('scoutMult'));
  var salvos = pegar('scoutSalvos');
  var s = { n:'', b:[0,0,0,0,0,0,0,0], i:[0,0,0,0,0,0,0,0], pos:'GOL', r:'GÊNIO', vs:'', mb:0, mi:0, lido:false };
  var cache = {}, buscando = {};
  function num(v) { return parseFloat(String(v).replace(',', '.')) || 0; }
  function fmt(v) { return v.toFixed(1).replace('.', ','); }
  function sinal(v) { return (v >= 0 ? '+' : '') + fmt(v); }

  function textosDoc() {
    var t = document.body.innerText;
    document.querySelectorAll('iframe').forEach(function (f) {
      if (f.getAttribute('data-scout')) return;
      try { t += '\n' + f.contentDocument.body.innerText; } catch (e) {}
    });
    return t;
  }
  function achaLink(cru) {
    var m = cru.match(/crownleague\.online\/atleta\/[A-Za-z0-9_-]+/);
    return m ? 'https://' + m[0] : '';
  }
  function nomeDe(cru) {
    var L = cru.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var PROIBIDO = /COMPARTILHAR|ATRIBUTOS|MELHOR|FICHA|HABILIDADES|TITULAR|DISPENSA|SITUA|CLUBE|MARCA|PERFIL|EQUIPAMENTO|NOTA POR/i;
    for (var k = 1; k < L.length; k++) {
      if (/^(GOL|ZAG|MEI|ATA)$/i.test(L[k]) && !/^(GOL|ZAG|MEI|ATA)$/i.test(L[k - 1]) &&
          L[k - 1].length < 40 && /[A-Za-zÀ-ÿ]{3}/.test(L[k - 1]) && !PROIBIDO.test(L[k - 1])) return L[k - 1];
    }
    return '';
  }
  function parse(cru) {
    var t = cru.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    var r = { q:0, b:[], i:[] };
    NOMES.forEach(function (nome, k) {
      for (var p = t.indexOf(nome); p >= 0; p = t.indexOf(nome, p + 1)) {
        var seg = t.slice(p + nome.length, p + nome.length + 100);
        var fim = seg.search(new RegExp(NOMES.join('|')));
        if (fim >= 0) seg = seg.slice(0, fim);
        var m = seg.match(/BASE\s*(\d+,\d)[\s\S]*?\bIV\s*(\d+)/) || seg.match(/(\d+,\d)\s+\d+,\d\s*DE\s*\d+,\d\s+(\d+)/);
        if (m) { r.b[k] = num(m[1]); r.i[k] = num(m[2]); r.q++; break; }
      }
    });
    var h = t.match(/\b(GOL|ZAG|MEI|ATA)\s+(CRAQUE|IDOLO|GENIO|FENOMENO)/);
    if (h) { r.pos = h[1]; r.r = RAR[['CRAQUE','IDOLO','GENIO','FENOMENO'].indexOf(h[2])]; }
    r.n = nomeDe(cru);
    return r;
  }
  function aplicar(r) {
    if (r.pos) s.pos = r.pos;
    if (r.r) s.r = r.r;
    if (r.b.join() + r.i.join() !== s.b.join() + s.i.join()) s.n = r.n || '';
    s.b = r.b.slice(); s.i = r.i.slice(); s.lido = true;
  }
  function carregar(url) {
    if (buscando[url]) return;
    buscando[url] = 1;
    var f = document.createElement('iframe');
    f.setAttribute('data-scout', '1');
    f.style.cssText = 'position:fixed;left:0;top:0;width:420px;height:900px;border:0;opacity:0;pointer-events:none;z-index:-1';
    f.src = url; document.body.appendChild(f);
    var tent = 0;
    var iv = setInterval(function () {
      tent++;
      var r = null;
      try { r = parse(f.contentDocument.body.innerText); } catch (e) {}
      if ((r && r.q === 8) || tent > 14) {
        clearInterval(iv); f.remove(); delete buscando[url];
        if (r && r.q === 8) cache[url] = r;
      }
    }, 700);
  }
  function atual() {
    var cru = textosDoc(), r = parse(cru);
    if (r.q === 8) return r;
    var u = achaLink(cru);
    if (u) { if (cache[u]) return cache[u]; carregar(u); }
    return r;
  }
  function diag() {
    var cru = textosDoc();
    return 'Diagnóstico: texto lido ' + cru.length + ' caracteres · tem BASE: ' + (/BASE/i.test(cru) ? 'sim' : 'não') +
      ' · link do atleta: ' + (achaLink(cru) ? 'sim' : 'não') + ' · iframes: ' + document.querySelectorAll('iframe').length +
      ' · canvas: ' + document.querySelectorAll('canvas').length;
  }

  function proj(j, mb, mi) { return j.b.map(function (x, k) { return Math.round((x + mb + 18.5 + j.i[k] + mi) * mult[j.r] * 10) / 10; }); }
  function soma(v, ids) { return ids.reduce(function (t, k) { return t + v[k]; }, 0); }
  function el(tag, css, txt, pai) {
    var e = document.createElement(tag); e.style.cssText = css;
    if (txt != null) e.textContent = txt; if (pai) pai.appendChild(e); return e;
  }
  var CAMPO = 'background:#fff;color:#111;border:0;border-radius:6px;padding:8px;font-size:14px;width:100%;box-sizing:border-box';
  var botao = el('button', 'position:fixed;right:12px;bottom:80px;z-index:2147483647;background:#ffd23f;color:#10231c;border:0;border-radius:24px;padding:12px 18px;font-weight:bold', '👑 Calcular', document.body);
  var painel = el('div', 'position:fixed;inset:0;z-index:2147483647;background:#10231c;color:#eef5ee;overflow:auto;padding:14px;font:14px sans-serif;display:none', null, document.body);
  var barra = el('div', 'position:fixed;left:8px;right:8px;bottom:130px;z-index:2147483646;background:#10231c;color:#eef5ee;border:2px solid #ffd23f;border-radius:14px;padding:10px;font:14px sans-serif;display:none', null, document.body);

  function btn(txt, fn, pai) {
    el('button', 'margin:3px;padding:10px 14px;border:0;border-radius:18px;font-size:13px;font-weight:bold;background:#ffd23f;color:#10231c', txt, pai).onclick = fn;
  }
  function fixar() {
    var nome = s.n || 'Jogador ' + (Object.keys(salvos).length + 1);
    salvos[nome] = { n:nome, r:s.r, b:s.b.slice(), i:s.i.slice() };
    gravar('scoutSalvos', salvos); s.vs = nome;
  }
  function mostrarBarra() {
    barra.textContent = '';
    var v = proj(s, 0, 0), ids = NUC[s.pos], ref = s.vs ? salvos[s.vs] : null;
    var txt = (s.n || 'Atleta') + ' · ' + s.pos + ' · núcleo ' + fmt(soma(v, ids));
    if (ref) txt += ' (' + sinal(soma(v, ids) - soma(proj(ref, 0, 0), ids)) + ' vs ' + ref.n + ')';
    el('div', 'font-weight:bold;margin-bottom:6px', txt, barra);
    btn('Calcular', function () { barra.style.display = 'none'; abrir(''); }, barra);
    btn('Fixar p/ comparar', function () { fixar(); mostrarBarra(); }, barra);
    btn('✕', function () { barra.style.display = 'none'; }, barra);
    barra.style.display = 'block';
  }

  function chip(txt, ativo, fn, pai) {
    el('button', 'margin:3px;padding:9px 12px;border:0;border-radius:18px;font-size:13px;background:' + (ativo ? '#ffd23f;color:#10231c' : '#28493b;color:#fff'), txt, pai)
      .onclick = function () { fn(); desenhar(''); };
  }
  function grupo(titulo) { el('div', 'margin:12px 0 4px;font-weight:bold', titulo, painel); return el('div', '', null, painel); }
  function entrada(valor, fn, pai) {
    var c = el('input', CAMPO, null, pai); c.value = valor; c.onchange = function () { fn(c.value); desenhar(''); };
  }
  function grade(cols) { return el('div', 'display:grid;gap:5px;margin:4px 0;align-items:center;grid-template-columns:' + cols, null, painel); }
  function desenhar(aviso) {
    var rolagem = painel.scrollTop; painel.textContent = '';
    chip('✕ Voltar ao jogo', false, function () { painel.style.display = 'none'; }, painel);
    if (aviso) el('p', 'color:#ffd23f', aviso, painel);
    var ref = s.vs ? salvos[s.vs] : TOP[s.pos];
    var v = proj(s, s.mb, s.mi), rv = ref && proj(ref, 0, 0), ids = NUC[s.pos];
    var card = el('div', 'background:#1d3d31;border-radius:12px;padding:14px;margin:8px 0', null, painel);
    el('div', 'font-size:22px;font-weight:bold', (s.n || 'Atleta') + ' · ' + s.pos + ' ' + fmt(soma(v, ids)), card);
    el('div', '', ref ? sinal(soma(v, ids) - soma(rv, ids)) + ' contra ' + ref.n : 'Sem Top 1 nesta posição. Fixe um jogador para comparar.', card);
    el('div', 'opacity:.7', 'Soma dos 8: ' + fmt(soma(v, [0,1,2,3,4,5,6,7])), card);
    var g = grupo('Comparar com');
    chip('Top 1', !s.vs, function () { s.vs = ''; }, g);
    Object.keys(salvos).forEach(function (x) { chip(x, s.vs === x, function () { s.vs = x; }, g); });
    g = grupo('Posição');
    Object.keys(NUC).forEach(function (x) { chip(x, s.pos === x, function () { s.pos = x; }, g); });
    g = grupo('Raridade');
    RAR.forEach(function (x) { chip(x, s.r === x, function () { s.r = x; }, g); });
    var cols = '40px 1fr 1fr 1fr 1fr';
    var h = grade(cols); ['','BASE','IV','Teto','Dif.'].forEach(function (x) { el('b', '', x, h); });
    A.forEach(function (a, k) {
      var l = grade(cols), d = rv ? v[k] - rv[k] : 0;
      el('b', '', a, l);
      entrada(s.b[k], function (x) { s.b[k] = num(x); }, l);
      entrada(s.i[k], function (x) { s.i[k] = num(x); }, l);
      el('span', '', fmt(v[k]), l);
      el('span', 'color:' + (d >= 0 ? '#6ee7a0' : '#ff8a80'), rv ? sinal(d) : '-', l);
    });
    grupo('Nome (para salvar)');
    entrada(s.n, function (x) { s.n = x.trim(); }, painel);
    chip('Salvar este jogador', false, function () { if (s.n) fixar(); }, painel);
    if (s.vs) chip('Apagar ' + s.vs, false, function () { delete salvos[s.vs]; s.vs = ''; gravar('scoutSalvos', salvos); }, painel);
    grupo('Ajustes: multiplicador, + BASE, + IV');
    var aj = grade('1fr 1fr 1fr');
    entrada(mult[s.r], function (x) { mult[s.r] = num(x); gravar('scoutMult', mult); }, aj);
    entrada(s.mb, function (x) { s.mb = num(x); }, aj);
    entrada(s.mi, function (x) { s.mi = num(x); }, aj);
    el('p', 'opacity:.7', 'Só o ×2,05 do GÊNIO é conhecido. O núcleo de GOL é uma suposição.', painel);
    painel.scrollTop = rolagem;
  }
  function abrir(aviso) {
    painel.style.display = 'block'; painel.scrollTop = 0;
    desenhar(aviso);
  }
  botao.onclick = function () {
    barra.style.display = 'none';
    var r = atual();
    if (r.q === 8) { aplicar(r); abrir(''); return; }
    abrir('Lendo a ficha...');
    var tent = 0, iv = setInterval(function () {
      tent++;
      var x = atual();
      if (x.q === 8) { clearInterval(iv); aplicar(x); desenhar(''); }
      else if (tent > 14) {
        clearInterval(iv);
        desenhar((s.lido ? 'Não achei uma ficha nova. Mostrando o último jogador lido. ' : 'Não achei BASE e IV. No jogo, abra o atleta, toque em COMPARTILHAR e depois em Calcular. ') + diag());
      }
    }, 700);
  };

  var ultimo = '';
  setInterval(function () {
    if (painel.style.display === 'block') return;
    var r = atual();
    if (r.q !== 8) { ultimo = ''; barra.style.display = 'none'; return; }
    var chave = r.b.join() + r.i.join();
    if (chave !== ultimo) { ultimo = chave; aplicar(r); mostrarBarra(); }
  }, 1500);
})();
