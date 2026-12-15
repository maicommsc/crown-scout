(function () {
  if (window.__scout) return; window.__scout = 1;
  var A = ['VEL','ACE','AGI','POT','FÔL','PRE','DRI','MAR'];
  var NOMES = ['VELOCIDADE','ACELERACAO','AGILIDADE','POTENCIA','FOLEGO','PRECISAO','DRIBLE','MARCACAO'];
  var RAR = ['CRAQUE','ÍDOLO','GÊNIO','FENÔMENO'];
  var RAR_N = ['CRAQUE','IDOLO','GENIO','FENOMENO'];
  var NUC = { GOL:[0,1,2,3,5], ZAG:[7,3,0,1,2], MEI:[5,6,2,0,4], ATA:[5,6,0,1,2] };
  var TOP = {
    GOL:{n:'Quique Muñoz',r:'FENÔMENO',b:[29.6,29.6,20.9,20,0,29.6,7.9,26.5],i:[14,18,22,4,28,21,8,23]},
    ZAG:{n:'Enzo Peixoto',r:'GÊNIO',b:[30.6,30.6,28.6,28,26,26.8,26.5,30.6],i:[20,27,23,12,21,9,18,25]},
    MEI:{n:'Emir Vlašić',r:'GÊNIO',b:[26,26,27.9,22.9,22.4,24.2,29.6,14.6],i:[31,30,22,25,31,28,24,15]}
  };
  function pegar(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var mult = Object.assign({'CRAQUE':2.05,'ÍDOLO':2.05,'GÊNIO':2.05,'FENÔMENO':2.05}, pegar('scoutMult'));
  var salvos = pegar('scoutSalvos');
  var s = { n:'', b:[0,0,0,0,0,0,0,0], i:[0,0,0,0,0,0,0,0], pos:'GOL', r:'GÊNIO', vs:'', mb:0, mi:0, lido:false };
  var esperando = false, guardado = null, cache = {}, emCurso = {}, tentou = {}, info = {}, amostra = {}, sonda = {};
  var CANV = [], nChamadas = 0;
  function num(v) { return parseFloat(String(v).replace(',', '.')) || 0; }
  function fmt(v) { return v.toFixed(1).replace('.', ','); }
  function sinal(v) { return (v >= 0 ? '+' : '') + fmt(v); }
  function norm(t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim(); }

  /* Captura os textos que o jogo desenha nos canvas (o cartão de Compartilhar) */
  function reg(ctx, t, x, y) {
    var c = ctx.canvas;
    if (!c || !String(t).trim()) return;
    var X = x, Y = y;
    try { var m = ctx.getTransform(); X = m.a * x + m.c * y + m.e; Y = m.b * x + m.d * y + m.f; } catch (e) {}
    if (!c.__scM) c.__scM = {};
    if (Object.keys(c.__scM).length > 900) c.__scM = {};
    c.__scT = Date.now();
    c.__scM[Math.round(X / 3) + '|' + Math.round(Y / 3)] = { t:String(t), x:X, y:Y };
    if (CANV.indexOf(c) < 0) { CANV.push(c); if (CANV.length > 12) CANV.shift(); }
    nChamadas++;
  }
  function gancho(P) {
    if (!P || !P.fillText || P.__scG) return;
    P.__scG = 1;
    var orig = P.fillText;
    P.fillText = function (t, x, y) {
      try { reg(this, t, x, y); } catch (e) {}
      return orig.apply(this, arguments);
    };
  }
  gancho(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype);
  gancho(window.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype);

  /* Uma linha de atributo: ... BASE  TREINO de MAX  IV  HAB ... */
  function linha(str) {
    var t = norm(str), d = [], m, re = /\d+[.,]\d/g;
    while ((m = re.exec(t))) d.push({ v:m[0], e:m.index + m[0].length });
    if (d.length < 2) return null;
    var rest;
    if (d.length >= 3) rest = t.slice(d[2].e);
    else rest = t.slice(d[1].e).replace(/^\s*DE\s*\d+/, '');
    var mi = rest.match(/(?:^|[^+\d.,])(\d{1,2})(?![\d.,])/);
    if (!mi) return null;
    return { b:num(d[0].v), i:num(mi[1]) };
  }
  function dosCanvas(c) {
    var M = c.__scM;
    if (!M) return null;
    var a = Object.keys(M).map(function (k) { return M[k]; });
    var r = { q:0, b:[], i:[], n:'', rows:[] }, nomes = [], j;
    NOMES.forEach(function (nm, k) {
      nomes[k] = a.filter(function (e) { return norm(e.t) === nm; }).sort(function (p, q) { return p.y - q.y; })[0] || null;
    });
    var ys = nomes.filter(Boolean).map(function (e) { return e.y; }).sort(function (p, q) { return p - q; });
    var gap = 1e9;
    for (j = 1; j < ys.length; j++) if (ys[j] - ys[j - 1] > 1 && ys[j] - ys[j - 1] < gap) gap = ys[j] - ys[j - 1];
    if (gap === 1e9) return r;
    var tol = gap * 0.45;
    NOMES.forEach(function (nm, k) {
      var ne = nomes[k]; if (!ne) return;
      var row = a.filter(function (e) { return e !== ne && Math.abs(e.y - ne.y) <= tol && e.x > ne.x; })
        .sort(function (p, q) { return p.x - q.x; });
      var str = row.map(function (e) { return e.t; }).join(' ');
      r.rows.push(A[k] + ': ' + str);
      var x = linha(str);
      if (x) { r.b[k] = x.b; r.i[k] = x.i; r.q++; }
    });
    var ra = a.filter(function (e) { return RAR_N.indexOf(norm(e.t)) >= 0; });
    ra.some(function (e) {
      var ps = a.filter(function (p) { return /^(GOL|ZAG|MEI|ATA)$/.test(norm(p.t)) && Math.abs(p.y - e.y) <= tol && p.x < e.x; })
        .sort(function (p, q) { return q.x - p.x; });
      if (ps.length) { r.pos = norm(ps[0].t); r.r = RAR[RAR_N.indexOf(norm(e.t))]; return true; }
    });
    if (!r.r && ra.length) r.r = RAR[RAR_N.indexOf(norm(ra[0].t))];
    var nc = a.filter(function (e) {
      var t = e.t.trim();
      return t.length >= 3 && t.length <= 32 && /[a-zà-ÿ]/.test(t) && !/\d/.test(t) && !/[\/:]/.test(t);
    }).sort(function (p, q) { return p.y - q.y; });
    if (nc.length) r.n = nc[0].t.trim();
    return r;
  }

  /* Leitura por texto da tela (plano B) */
  function nomeDe(cru) {
    var L = cru.split('\n').map(function (x) { return x.trim(); }).filter(Boolean), k, ate = L.length;
    for (k = 0; k < L.length; k++) if (/^ATRIBUTOS$/i.test(L[k])) { ate = k; break; }
    var par = -1, aft = 0, RP = /^(CRAQUE|ÍDOLO|IDOLO|GÊNIO|GENIO|FENÔMENO|FENOMENO)$/i;
    for (k = 0; k < ate; k++) {
      if (/^(GOL|ZAG|MEI|ATA)\s+(CRAQUE|ÍDOLO|IDOLO|GÊNIO|GENIO|FENÔMENO|FENOMENO)\b/i.test(L[k])) { par = k; aft = 1; }
      else if (k < ate - 1 && /^(GOL|ZAG|MEI|ATA)$/i.test(L[k]) && RP.test(L[k + 1])) { par = k; aft = 2; }
    }
    if (par < 0) return '';
    var PROIB = /^(OVR|OVERALL|FICHA|HABILIDADES|COMPARTILHAR|COMPARTILHAR ATLETA|TREINO.*|SITUA.*|DISPENSA|TITULAR|EM ASCENS.*|NV\s*\d+|\d+\s*ANOS?|ONDE ELE.*|ATRIBUTOS|CLUBE|MARCA)$/i;
    var PALAVRAS = /^(GOL|ZAG|MEI|ATA|CRAQUE|ÍDOLO|IDOLO|GÊNIO|GENIO|FENÔMENO|FENOMENO)$/i;
    function limpa(x) { return (x || '').replace(/\s*(CR\W*WN|CROWN|LEAGUE)\b.*$/i, '').trim(); }
    function bom(x) {
      return x && x.length < 40 && x.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 3 && !/\d/.test(x) && !PROIB.test(x) && !PALAVRAS.test(x);
    }
    var nome = '', c;
    for (k = par - 1; k >= Math.max(0, par - 5) && !nome; k--) { c = limpa(L[k]); if (bom(c)) nome = c; }
    for (k = par + aft; k < Math.min(L.length, par + aft + 6) && !nome; k++) { c = limpa(L[k]); if (bom(c)) nome = c; }
    if (nome && nome === nome.toUpperCase())
      nome = nome.toLowerCase().replace(/(^|\s)([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); });
    return nome;
  }
  function parse(cru) {
    var t = cru.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    var r = { q:0, b:[], i:[], n:nomeDe(cru) };
    var b = [], iv = [], m, re = /\bBASE\b([\s\S]{0,400}?)\bTREINO\b/g;
    while ((m = re.exec(t))) (m[1].match(/\d+,\d/g) || []).forEach(function (x) { b.push(num(x)); });
    re = /\bIV\b([\s\S]{0,200}?)\bHAB\b/g;
    while ((m = re.exec(t))) (m[1].match(/\d+/g) || []).forEach(function (x) { iv.push(num(x)); });
    if (b.length >= 8 && iv.length >= 8) { r.b = b.slice(-8); r.i = iv.slice(-8); r.q = 8; }
    else {
      NOMES.forEach(function (nome, k) {
        for (var p = t.indexOf(nome); p >= 0; p = t.indexOf(nome, p + 1)) {
          var seg = t.slice(p + nome.length, p + nome.length + 200);
          var fim = seg.search(new RegExp(NOMES.join('|')));
          if (fim >= 0) seg = seg.slice(0, fim);
          var x = linha(seg);
          if (x) { r.b[k] = x.b; r.i[k] = x.i; r.q++; break; }
        }
      });
    }
    var h, rh = /\b(GOL|ZAG|MEI|ATA)\s+(CRAQUE|IDOLO|GENIO|FENOMENO)/g;
    while ((h = rh.exec(t))) { r.pos = h[1]; r.r = RAR[RAR_N.indexOf(h[2])]; }
    return r;
  }
  function achaLink(cru) {
    var m = cru.match(/crownleague\.online\/atleta\/[A-Za-z0-9_-]+/);
    return m ? 'https://' + m[0] : '';
  }
  function buscar(url, forcar) {
    if (emCurso[url]) return;
    if (tentou[url] && !forcar) return;
    tentou[url] = 1; emCurso[url] = 1; info[url] = 'buscando';
    fetch(url, { credentials: 'include' }).then(function (resp) {
      info[url] = 'HTTP ' + resp.status;
      return resp.text();
    }).then(function (h) {
      var txt = h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
      var r = parse(txt);
      info[url] += ' · ' + h.length + ' bytes · lidos ' + r.q + '/8';
      var k = h.search(/"(iv|ivs|base|bases)\w*"\s*:/i);
      sonda[url] = k >= 0 ? h.slice(Math.max(0, k - 60), k + 220) : 'sem chaves iv/base';
      amostra[url] = txt.replace(/\s+/g, ' ').trim().slice(0, 200);
      if (r.q === 8) cache[url] = r;
      delete emCurso[url];
    }).catch(function (e) {
      info[url] = 'erro: ' + e; delete emCurso[url];
    });
  }
  function lerTexto() {
    var els = [painel, barra, botao], old = els.map(function (e) { return e.style.display; });
    els.forEach(function (e) { e.style.display = 'none'; });
    var t = document.body.innerText;
    els.forEach(function (e, k) { e.style.display = old[k]; });
    return t;
  }
  function atual(livre) {
    var cru = lerTexto(), best = null;
    CANV.slice().sort(function (p, q) { return (q.__scT || 0) - (p.__scT || 0); }).some(function (c) {
      var r = dosCanvas(c);
      if (r && r.q === 8) { best = r; return true; }
    });
    if (best && (livre || /COMPARTILHAR ATLETA/i.test(cru))) return best;
    var r2 = parse(cru);
    if (r2.q === 8) return r2;
    var u = achaLink(cru);
    if (u) { if (cache[u]) return cache[u]; buscar(u, false); }
    return r2;
  }
  function diag() {
    var cru = lerTexto(), u = achaLink(cru), up = cru.toUpperCase().indexOf('VELOCIDADE');
    var linhas = [], achou = false, amostraC = '';
    CANV.slice().sort(function (p, q) { return (q.__scT || 0) - (p.__scT || 0); }).some(function (c) {
      var r = dosCanvas(c);
      if (r && r.rows.length) { achou = true; linhas = r.rows; return true; }
    });
    if (!achou) {
      var maior = null;
      CANV.forEach(function (c) {
        var n = Object.keys(c.__scM || {}).length;
        if (n && (!maior || n > maior.n)) maior = { n:n, c:c };
      });
      if (maior) {
        var M = maior.c.__scM;
        amostraC = Object.keys(M).map(function (k) { return M[k]; }).sort(function (p, q) { return p.y - q.y; })
          .slice(0, 30).map(function (e) { return e.t + '@' + Math.round(e.x) + ',' + Math.round(e.y); }).join(' | ');
      }
    }
    return 'Diagnóstico: o jogo desenhou ' + nChamadas + ' textos em ' + CANV.length + ' canvas; ' +
      (achou ? 'tabela achada, linhas: ' + linhas.join(' || ') :
        'tabela de atributos NÃO achada nos textos desenhados' + (amostraC ? ' (amostra: ' + amostraC + ')' : '')) +
      '. Tela: ' + cru.length + ' caracteres; VELOCIDADE na tela: ' +
      (up >= 0 ? 'sim, trecho: ' + cru.slice(up, up + 200).replace(/\n/g, ' ¶ ') : 'não') +
      '; link: ' + (u ? 'sim; página: ' + (info[u] || 'não buscada') + '; dados no HTML: ' + (sonda[u] || '-') : 'não');
  }
  function refOf() {
    if (!s.vs) return TOP[s.pos];
    if (s.vs.indexOf('TOP:') === 0) return TOP[s.vs.slice(4)];
    return salvos[s.vs];
  }
  function aplicar(r) {
    if (r.pos) s.pos = r.pos;
    if (r.r) s.r = r.r;
    if (r.b.join() + r.i.join() !== s.b.join() + s.i.join()) s.n = r.n || '';
    s.b = r.b.slice(); s.i = r.i.slice(); s.lido = true;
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
    var v = proj(s, 0, 0), ids = NUC[s.pos], ref = refOf();
    var txt = (s.n || 'Atleta') + ' · ' + s.pos + ' · núcleo ' + fmt(soma(v, ids));
    if (ref) txt += ' (' + sinal(soma(v, ids) - soma(proj(ref, 0, 0), ids)) + ' vs ' + ref.n + ')';
    el('div', 'font-weight:bold;margin-bottom:6px', txt, barra);
    btn('Calcular', function () { barra.style.display = 'none'; abrir(''); }, barra);
    btn('Fixar p/ comparar', function () { fixar(); mostrarBarra(); }, barra);
    btn('✕', function () { barra.style.display = 'none'; }, barra);
    barra.style.display = 'block';
  }
  function mostrarEspera() {
    barra.textContent = '';
    el('div', 'font-weight:bold;margin-bottom:6px', 'Abra a ficha de quem você quer comparar (toque em COMPARTILHAR).', barra);
    btn('Cancelar', function () { esperando = false; guardado = null; barra.style.display = 'none'; }, barra);
    barra.style.display = 'block';
  }
  function escolherRef(r) {
    var nome = r.n || 'Jogador ' + (Object.keys(salvos).length + 1);
    salvos[nome] = { n:nome, r:r.r || 'GÊNIO', b:r.b.slice(), i:r.i.slice() };
    gravar('scoutSalvos', salvos);
    Object.assign(s, guardado); s.vs = nome;
    esperando = false; guardado = null; barra.style.display = 'none';
    abrir('Comparando com ' + nome + '.');
  }
  function outroJogador(r) {
    return esperando && guardado && r.q === 8 && r.b.join() + r.i.join() !== guardado.b.join() + guardado.i.join();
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
    var ref = refOf();
    var v = proj(s, s.mb, s.mi), rv = ref && proj(ref, 0, 0), ids = NUC[s.pos];
    var card = el('div', 'background:#1d3d31;border-radius:12px;padding:14px;margin:8px 0', null, painel);
    el('div', 'font-size:22px;font-weight:bold', (s.n || 'Atleta') + ' · ' + s.pos + ' ' + fmt(soma(v, ids)), card);
    el('div', '', ref ? sinal(soma(v, ids) - soma(rv, ids)) + ' contra ' + ref.n + ' (' + fmt(soma(rv, ids)) + ')' : 'Escolha com quem comparar.', card);
    el('div', 'opacity:.7', 'Soma dos 8: ' + fmt(soma(v, [0,1,2,3,4,5,6,7])), card);
    var g = grupo('Comparar com');
    ['GOL','ZAG','MEI'].forEach(function (p) {
      chip('Top 1 ' + p, s.vs === 'TOP:' + p || (!s.vs && s.pos === p), function () { s.vs = 'TOP:' + p; }, g);
    });
    Object.keys(salvos).forEach(function (x) { chip(x, s.vs === x, function () { s.vs = x; }, g); });
    btn('➕ Escolher outro jogador', function () {
      guardado = { n:s.n, r:s.r, pos:s.pos, b:s.b.slice(), i:s.i.slice(), mb:s.mb, mi:s.mi };
      esperando = true; painel.style.display = 'none'; mostrarEspera();
    }, g);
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
    if (s.vs && s.vs.indexOf('TOP:') !== 0) chip('Apagar ' + s.vs, false, function () { delete salvos[s.vs]; s.vs = ''; gravar('scoutSalvos', salvos); }, painel);
    grupo('Ajustes: multiplicador, + BASE, + IV');
    var aj = grade('1fr 1fr 1fr');
    entrada(mult[s.r], function (x) { mult[s.r] = num(x); gravar('scoutMult', mult); }, aj);
    entrada(s.mb, function (x) { s.mb = num(x); }, aj);
    entrada(s.mi, function (x) { s.mi = num(x); }, aj);
    el('p', 'opacity:.7', 'Só o ×2,05 do GÊNIO é conhecido. O núcleo de GOL é uma suposição.', painel);
    painel.scrollTop = rolagem;
  }
  function abrir(aviso) { painel.style.display = 'block'; painel.scrollTop = 0; desenhar(aviso); }
  function tratar(r) {
    if (outroJogador(r)) { escolherRef(r); return true; }
    if (r.q === 8) { aplicar(r); abrir(''); return true; }
    return false;
  }

  botao.onclick = function () {
    barra.style.display = 'none';
    if (tratar(atual(true))) return;
    abrir('Lendo a ficha...');
    var tent = 0, iv = setInterval(function () {
      tent++;
      var r = atual(true);
      if (r.q === 8) { clearInterval(iv); tratar(r); }
      else if (tent > 8) {
        clearInterval(iv);
        desenhar(s.lido ? 'Não achei uma ficha nova. Mostrando o último jogador lido. ' + diag() :
          'Não achei BASE e IV. Abra o atleta e toque em COMPARTILHAR. ' + diag());
      }
    }, 700);
  };

  var ultimo = '';
  setInterval(function () {
    if (painel.style.display === 'block') return;
    var r = atual(false);
    if (r.q !== 8) { ultimo = ''; if (!esperando) barra.style.display = 'none'; return; }
    var chave = r.b.join() + r.i.join();
    if (chave === ultimo) return;
    ultimo = chave;
    if (outroJogador(r)) { escolherRef(r); return; }
    aplicar(r); mostrarBarra();
  }, 1500);
})();
