/* GRIDLINE FUGA — site de download (GitHub Pages) */
(function () {
  'use strict';

  /* ---------- lista dos 30 carros ---------- */
  var CARS = [
    'Mitsubishi Lancer Evo X','Nissan Skyline GT-R R34','Nissan GT-R R35','Toyota Supra MK4','Toyota Supra MK5',
    'Subaru Impreza WRX STI','Mazda RX-7','Mazda RX-8','Honda Civic Type R','Honda NSX','Chevrolet Camaro',
    'Chevrolet Corvette','Dodge Charger','Dodge Challenger','Ford Mustang','Ford GT','BMW M3','BMW M5',
    'Mercedes-Benz AMG GT','Audi R8','Porsche 911 Turbo','Porsche Cayman','Lamborghini Aventador',
    'Lamborghini Huracán','McLaren P1','McLaren 720S','Bugatti Veyron','Bugatti Chiron','Koenigsegg Agera',
    'Ferrari SF90 Stradale'
  ];
  var list = document.getElementById('car-list');
  if (list) {
    list.innerHTML = CARS.map(function (name, i) {
      var cls = i === 0 ? 'starter' : i === CARS.length - 1 ? 'top' : '';
      var tag = i === 0 ? ' · GRÁTIS' : i === CARS.length - 1 ? ' · O MAIS CARO' : '';
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      return '<li class="' + cls + '"><i>' + num + '</i>' + name + tag + '</li>';
    }).join('');
  }

  /* ---------- terminal com efeito de digitação ---------- */
  var LINES = [
    { text: '$ unzip gridline-fuga-3d.zip', cls: '' },
    { text: 'expandindo: 30 carros 3D + caminhões + polícia...', cls: 'dim' },
    { text: '$ npm install && npm run build', cls: '' },
    { text: '✓ build concluído em 3.8s — dist/ pronto', cls: 'ok' },
    { text: '$ npm run dev', cls: '' },
    { text: '➜ FUGA LIBERADA: http://localhost:5173', cls: 'hot' },
    { text: 'troque de faixa · nitro · NÃO deixe a polícia encostar!', cls: 'dim' }
  ];
  var term = document.getElementById('terminal-body');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function renderTerm(upto, partial) {
    if (!term) return;
    var html = LINES.slice(0, upto).map(function (l) {
      return '<span class="' + l.cls + '">' + l.text.replace(/</g, '&lt;') + '</span>';
    }).join('\n');
    if (partial != null && LINES[upto]) {
      html += (upto ? '\n' : '') + '<span class="' + LINES[upto].cls + '">' +
        LINES[upto].text.slice(0, partial).replace(/</g, '&lt;') + '</span>';
    }
    term.innerHTML = html + '<span class="hot">▋</span>';
  }
  if (term) {
    if (reduced) {
      renderTerm(LINES.length, null);
    } else {
      var li = 0, ci = 0;
      (function tick() {
        if (li >= LINES.length) { renderTerm(LINES.length, null); return; }
        ci += 1;
        renderTerm(li, ci);
        if (ci >= LINES[li].text.length) { li += 1; ci = 0; setTimeout(tick, 340); }
        else setTimeout(tick, 14);
      })();
    }
  }

  /* ---------- botão copiar comando ---------- */
  var copyBtn = document.getElementById('copy-cmd');
  var copyOk = document.getElementById('copy-ok');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var cmd = 'npm run dev';
      function done() {
        if (copyOk) { copyOk.hidden = false; setTimeout(function () { copyOk.hidden = true; }, 1800); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(cmd).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = cmd; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* sem permissão */ }
        ta.remove(); done();
      }
    });
  }

  /* ---------- barra de progresso do download ---------- */
  var dlBtn = document.getElementById('dl-btn');
  var wrap = document.getElementById('progress-wrap');
  var bar = document.getElementById('progress-bar');
  var pct = document.getElementById('progress-pct');
  if (dlBtn && wrap && bar && pct) {
    dlBtn.addEventListener('click', function () {
      wrap.hidden = false;
      var p = 0;
      (function step() {
        p = Math.min(100, p + Math.random() * 16 + 6);
        bar.style.width = p + '%';
        pct.textContent = Math.round(p) + '%';
        if (p < 100) setTimeout(step, 110);
        else pct.textContent = '100% · SALVO ✓';
      })();
    });
  }
})();
