/* =====================================================================
   Cobayas · comportamiento de la web (sin dependencias)
   - Menú móvil, cabecera con sombra, botón "volver arriba"
   - Aparición suave al hacer scroll
   - Imágenes de respaldo si falta alguna foto
   - Listas de tareas con progreso guardado en el navegador
   - Cuestionario y registro de peso
   ===================================================================== */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  /* ---------- Menú móvil ---------- */
  var toggle = $('.nav-toggle');
  var nav = $('#menu');
  if (toggle && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      var ic = $('.ico', toggle);
      if (ic) ic.className = 'ico ' + (open ? 'i-close' : 'i-menu');
    };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* ---------- Cabecera y botón de subir ---------- */
  var header = $('.site-header');
  var toTop = $('.to-top');
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-stuck', y > 8);
    if (toTop) toTop.classList.toggle('is-on', y > 700);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Aparición al hacer scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (n) { io.observe(n); });
  } else {
    reveals.forEach(function (n) { n.classList.add('is-in'); });
  }

  /* ---------- Imágenes de respaldo ---------- */
  $$('.ph img').forEach(function (img) {
    var fig = img.closest('.ph');
    var miss = function () { fig.classList.add('is-missing'); fig.setAttribute('data-alt', img.alt || ''); };
    if (img.complete && img.naturalWidth === 0) miss();
    else img.addEventListener('error', miss, { once: true });
  });

  /* ---------- Listas de tareas ---------- */
  $$('[data-checklist]').forEach(function (box) {
    var key = 'cobayas:lista:' + box.getAttribute('data-checklist');
    var inputs = $$('input[type="checkbox"]', box);
    var bar = $('.progress > i', box);
    var label = $('[data-progress-label]', box);
    var saved = store.get(key, []);
    inputs.forEach(function (inp, i) { inp.checked = !!saved[i]; });

    function update() {
      var done = inputs.filter(function (i) { return i.checked; }).length;
      var pct = inputs.length ? Math.round(done / inputs.length * 100) : 0;
      if (bar) bar.style.width = pct + '%';
      if (label) {
        label.textContent = done === inputs.length && inputs.length
          ? '¡Todo listo! ' + done + ' de ' + inputs.length
          : done + ' de ' + inputs.length + ' listos';
      }
      var prog = $('.progress', box);
      if (prog) { prog.setAttribute('role', 'progressbar'); prog.setAttribute('aria-valuenow', String(pct)); prog.setAttribute('aria-valuemin', '0'); prog.setAttribute('aria-valuemax', '100'); prog.setAttribute('aria-label', 'Progreso'); }
      store.set(key, inputs.map(function (i) { return i.checked; }));
    }
    inputs.forEach(function (i) { i.addEventListener('change', update); });
    var reset = $('[data-reset]', box);
    if (reset) reset.addEventListener('click', function () { inputs.forEach(function (i) { i.checked = false; }); update(); });
    update();
  });

  /* ---------- Cuestionario ---------- */
  var QUIZ = [
    { q: '¿Cuántas cobayas deberían vivir juntas, como mínimo?',
      o: ['Una sola, así no se pelean', 'Al menos dos', 'Cuantas más mejor, hasta diez'],
      a: 1, why: 'Son animales muy sociales: viven mejor con compañía de su especie (mejor si son compatibles).' },
    { q: '¿Qué debe ocupar la mayor parte de su dieta?',
      o: ['Heno', 'Pienso', 'Fruta'],
      a: 0, why: 'Alrededor del 80 %. El heno mueve el intestino y desgasta unos dientes que no dejan de crecer.' },
    { q: '¿Qué vitamina no pueden fabricar y necesitan tomar a diario?',
      o: ['Vitamina A', 'Vitamina C', 'Vitamina D'],
      a: 1, why: 'Como las personas, necesitan obtener la vitamina C de la comida: pimiento y verduras de hoja verde.' },
    { q: '¿Cuál es el rango de temperatura ideal en casa?',
      o: ['De 10 a 14 °C', 'De 18 a 24 °C', 'De 28 a 32 °C'],
      a: 1, why: 'No toleran bien el calor: a partir de unos 26 °C hay riesgo de golpe de calor.' },
    { q: 'Tu cobaya lleva más de 12 horas sin comer ni hacer caca. ¿Qué haces?',
      o: ['Espero a mañana por si se le pasa', 'Voy de urgencia a un veterinario de exóticos', 'Le doy más pienso'],
      a: 1, why: 'Es una urgencia: puede ser una parada del tránsito intestinal y empeora muy rápido.' },
    { q: '¿Qué significa que una cobaya dé saltitos en vertical, como palomitas?',
      o: ['Que está enferma', 'Que está contenta y juguetona', 'Que quiere pelear'],
      a: 1, why: 'Se llama "popcorning" y es una muestra de alegría, sobre todo en las cobayas jóvenes.' }
  ];

  var quizBox = $('[data-quiz]');
  if (quizBox) {
    var qi = 0, score = 0;
    var render = function () {
      quizBox.textContent = '';
      if (qi >= QUIZ.length) {
        var msg = score === QUIZ.length ? '¡Perfecto! Ya eres una experta o un experto en cobayas.'
          : score >= 4 ? 'Muy bien: tienes buena base. Repasa la guía para pulir los detalles.'
          : 'Un buen comienzo. Lee la guía de cuidados y vuelve a intentarlo.';
        quizBox.appendChild(el('div', { class: 'quiz__end card' }, [
          el('p', { class: 'tag tag--ok', text: 'Resultado' }),
          el('p', { class: 'quiz__score', text: score + ' / ' + QUIZ.length }),
          el('p', { text: msg }),
          el('button', { class: 'btn btn--primary', type: 'button', text: 'Repetir cuestionario' })
        ]));
        $('button', quizBox).addEventListener('click', function () { qi = 0; score = 0; render(); });
        return;
      }
      var item = QUIZ[qi];
      var card = el('div', { class: 'card' });
      card.appendChild(el('div', { class: 'quiz__top' }, [
        el('span', { text: 'Pregunta ' + (qi + 1) + ' de ' + QUIZ.length }),
        el('span', { text: 'Aciertos: ' + score })
      ]));
      var prog = el('div', { class: 'progress', 'aria-hidden': 'true' }, [el('i')]);
      $('i', prog).style.width = (qi / QUIZ.length * 100) + '%';
      card.appendChild(prog);
      card.appendChild(el('h3', { text: item.q }));
      var opts = el('div', { class: 'quiz__opts' });
      var fb = el('p', { class: 'quiz__fb', 'aria-live': 'polite' });
      var next = el('button', { class: 'btn btn--primary', type: 'button', text: qi === QUIZ.length - 1 ? 'Ver resultado' : 'Siguiente' });
      next.hidden = true;
      item.o.forEach(function (txt, idx) {
        var b = el('button', { class: 'quiz__opt', type: 'button', text: txt });
        b.addEventListener('click', function () {
          $$('.quiz__opt', opts).forEach(function (x, j) {
            x.disabled = true;
            if (j === item.a) x.classList.add('is-right');
          });
          if (idx === item.a) { score++; fb.textContent = ''; fb.appendChild(el('strong', { text: '¡Correcto! ' })); }
          else { b.classList.add('is-wrong'); fb.textContent = ''; fb.appendChild(el('strong', { text: 'No exactamente. ' })); }
          fb.appendChild(document.createTextNode(item.why));
          next.hidden = false; next.focus();
        });
        opts.appendChild(b);
      });
      next.addEventListener('click', function () { qi++; render(); var f = $('.quiz__opt, .quiz__end button', quizBox); if (f) f.focus(); });
      card.appendChild(opts); card.appendChild(fb); card.appendChild(next);
      quizBox.appendChild(card);
    };
    render();
  }

  /* ---------- Registro de peso ---------- */
  var wBox = $('[data-weights]');
  if (wBox) {
    var KEY = 'cobayas:peso';
    var data = store.get(KEY, []);
    if (!Array.isArray(data)) data = [];
    data = data.filter(function (r) { return r && typeof r.n === 'string' && typeof r.d === 'string' && isFinite(r.g); });
    var current = null;

    var form = $('form', wBox);
    var out = $('[data-weights-out]', wBox);
    var names = $('#nombres-cobayas');
    var today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.elements.date.value = today;
    form.elements.date.max = today;

    var fmt = function (iso) {
      var p = iso.split('-');
      return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0].slice(2) : iso;
    };
    var uniqueNames = function () {
      var seen = {}, list = [];
      data.forEach(function (r) { if (!seen[r.n]) { seen[r.n] = 1; list.push(r.n); } });
      return list;
    };

    var drawChart = function (rows) {
      var W = 640, H = 240, L = 54, R = 36, T = 26, B = 40;
      var s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img',
        'aria-label': 'Gráfico del peso de ' + current + ' a lo largo del tiempo' });
      var gs = rows.map(function (r) { return r.g; });
      var lo = Math.min.apply(null, gs), hi = Math.max.apply(null, gs);
      var pad = Math.max(30, (hi - lo) * 0.35);
      lo = Math.floor((lo - pad) / 10) * 10; hi = Math.ceil((hi + pad) / 10) * 10;
      var stepV = Math.max(10, Math.ceil((hi - lo) / 4 / 10) * 10); hi = lo + stepV * 4;
      var X = function (i) { return rows.length === 1 ? (L + (W - L - R) / 2) : L + i * (W - L - R) / (rows.length - 1); };
      var Y = function (g) { return T + (hi - g) / (hi - lo) * (H - T - B); };
      for (var t = 0; t <= 4; t++) {
        var gv = lo + stepV * t, yy = Y(gv);
        s.appendChild(sv('line', { x1: L, x2: W - R, y1: yy, y2: yy, class: 'grid-l' }));
        var lab = sv('text', { x: L - 8, y: yy + 4, 'text-anchor': 'end' }); lab.textContent = Math.round(gv) + ' g'; s.appendChild(lab);
      }
      if (rows.length > 1) {
        s.appendChild(sv('polyline', { class: 'ln', points: rows.map(function (r, i) { return X(i) + ',' + Y(r.g); }).join(' ') }));
      }
      var step = Math.ceil(rows.length / 8);
      rows.forEach(function (r, i) {
        s.appendChild(sv('circle', { cx: X(i), cy: Y(r.g), r: 5, class: 'dot' }));
        if (i % step === 0 || i === rows.length - 1) {
          var v = sv('text', { x: X(i), y: Y(r.g) - 12, 'text-anchor': 'middle', class: 'val' }); v.textContent = r.g; s.appendChild(v);
          var d = sv('text', { x: X(i), y: H - 14, 'text-anchor': 'middle' }); d.textContent = fmt(r.d); s.appendChild(d);
        }
      });
      return s;
    };

    var paint = function () {
      var list = uniqueNames();
      names.textContent = '';
      list.forEach(function (n) { names.appendChild(el('option', { value: n })); });
      out.textContent = '';
      if (!list.length) {
        out.appendChild(el('div', { class: 'empty', text: 'Todavía no hay pesos guardados. Añade el primero con el formulario de arriba.' }));
        return;
      }
      if (list.indexOf(current) < 0) current = list[0];

      var tabs = el('div', { class: 'tabs', role: 'group', 'aria-label': 'Elegir cobaya' });
      list.forEach(function (n) {
        var b = el('button', { type: 'button', 'aria-pressed': String(n === current), text: n });
        b.addEventListener('click', function () { current = n; paint(); });
        tabs.appendChild(b);
      });
      out.appendChild(tabs);

      var rows = data.filter(function (r) { return r.n === current; })
        .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
      out.appendChild(drawChart(rows));

      if (rows.length > 1) {
        var last = rows[rows.length - 1], prev = rows[rows.length - 2];
        var diff = last.g - prev.g, pct = diff / prev.g * 100;
        var sign = diff > 0 ? '+' : '';
        var txt = current + ': ' + sign + diff + ' g (' + sign + pct.toFixed(1).replace('.', ',') + ' %) desde el registro anterior. ';
        var cls = 'callout callout--tip', icon = 'i-check', head = 'Va bien';
        if (pct <= -10) { cls = 'callout callout--danger'; icon = 'i-alert'; head = 'Bajada importante'; txt += 'Una pérdida de más del 10 % es motivo para consultar con tu veterinario de exóticos cuanto antes.'; }
        else if (diff < 0) { cls = 'callout callout--warn'; icon = 'i-alert'; head = 'Vigila su peso'; txt += 'Si sigue bajando en las próximas pesadas, pide cita con el veterinario.'; }
        else { txt += 'Ganar o mantener peso con calma es buena señal.'; }
        out.appendChild(el('div', { class: cls }, [
          el('span', { class: 'ico ' + icon, 'aria-hidden': 'true' }),
          el('div', {}, [el('h4', { text: head }), el('p', { text: txt })])
        ]));
      }

      var ul = el('ul', { class: 'weights__list', 'aria-label': 'Pesos guardados' });
      rows.slice().reverse().forEach(function (r) {
        var del = el('button', { type: 'button', 'aria-label': 'Borrar el registro del ' + fmt(r.d), title: 'Borrar' }, [el('span', { class: 'ico i-close', 'aria-hidden': 'true' })]);
        del.addEventListener('click', function () { data.splice(data.indexOf(r), 1); store.set(KEY, data); paint(); });
        ul.appendChild(el('li', {}, [el('span', { text: fmt(r.d) }), el('strong', { text: r.g + ' g' }), del]));
      });
      out.appendChild(ul);

      var clear = el('button', { type: 'button', class: 'btn btn--ghost btn--sm', text: 'Borrar todos los registros' });
      clear.addEventListener('click', function () {
        if (window.confirm('¿Seguro que quieres borrar todos los registros de peso de este navegador?')) { data = []; store.set(KEY, data); paint(); }
      });
      out.appendChild(clear);
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = form.elements.name.value.trim().slice(0, 20);
      var d = form.elements.date.value;
      var g = Math.round(Number(form.elements.g.value));
      if (!n || !d || !(g >= 50 && g <= 2000)) return;
      data.push({ n: n, d: d, g: g });
      store.set(KEY, data);
      current = n;
      form.elements.g.value = '';
      paint();
    });
    paint();
  }
})();
