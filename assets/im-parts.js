/* Activity type "parts": build a whole from its parts on a platform scale, then name the argument. */
(window.NB_TYPES = window.NB_TYPES || {}).parts = function(holder, id, q, api){
  var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  var N = q.items.length, view = 0, state = {}, shown = {};
  function word(n){ return WORDS[n] || String(n); }
  function lb(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' lb'; }
  function cap(t){ return t.charAt(0).toUpperCase() + t.slice(1); }
  function qid(i){ return id + '.' + i; }
  function finished(i){ var a = api.ans(qid(i)); return !!(a && a.ok); }
  function current(){ for (var i = 0; i < N; i++) if (!finished(i)) return i; return -1; }
  function bench(i){ return q.bench && q.bench[i]; }
  function fkey(i){ return 'parts-' + id + '-' + i; }
  function flags(i){ var f = api.get(fkey(i)) || {}; return { full: !!f.full, solo: f.solo || null }; }
  function ready(i){ var f = flags(i); return !bench(i) || finished(i) || (f.full && !!f.solo); }

  /* bench model: on = list of booleans, one per part */
  function total(b){ return b.parts ? b.parts.length : b.max; }
  function partName(b, k){ return b.parts ? b.parts[k][0] : b.unit; }
  function partWeight(b, k){ return b.parts ? b.parts[k][1] : b.each; }
  function sum(b, on){ var s = 0, k; for (k = 0; k < on.length; k++) if (on[k]) s += partWeight(b, k); return s; }
  function count(on){ return on.filter(Boolean).length; }
  function fresh(i){
    var b = bench(i), all = finished(i) || flags(i).full, on = [], k;
    for (k = 0; k < total(b); k++) on.push(all);
    return { on: on, soloAt: 0 };
  }

  holder.innerHTML =
    (q.prompt ? '<p class="q-p">' + q.prompt + '</p>' : '') +
    '<p class="im-parts-dir">Take the arguments in order. When an argument can be weighed, fill the scale with every part and weigh one part alone. Then choose its category.</p>' +
    '<div class="im-parts-nav" role="group" aria-label="Arguments"><span class="im-parts-navl" aria-hidden="true">Argument</span><ol></ol></div>' +
    '<p class="im-parts-arg" tabindex="-1"></p>' +
    '<p class="im-parts-none">This one cannot be weighed. Reason it through.</p>' +
    '<div class="im-parts-bench" role="group" aria-label="Bench with a supply shelf and a platform scale">' +
      '<svg class="im-parts-svg" viewBox="0 0 320 292" role="img" data-ra-skip></svg>' +
      '<div class="im-parts-side">' +
        '<div class="im-parts-ctl"></div>' +
        '<div class="im-parts-live" aria-live="polite"><p class="im-parts-now"></p><p class="im-parts-need"></p></div>' +
        '<dl class="im-parts-read"></dl>' +
      '</div>' +
    '</div>' +
    '<p class="im-parts-which">Which is it?</p>' +
    '<div class="opts row im-parts-cats"></div>' +
    '<div class="fb"></div>' +
    '<div class="im-parts-after"><span class="im-parts-end"></span><button type="button" class="btn pri" data-im="next"></button></div>';

  function $(s){ return holder.querySelector(s); }
  var navl = $('.im-parts-nav ol'), argEl = $('.im-parts-arg'), noneEl = $('.im-parts-none'), benchEl = $('.im-parts-bench'),
      svg = $('.im-parts-svg'), ctl = $('.im-parts-ctl'), liveEl = $('.im-parts-live'), nowEl = $('.im-parts-now'), needEl = $('.im-parts-need'),
      readEl = $('.im-parts-read'), catsEl = $('.im-parts-cats'), fb = $('.fb'), nextBtn = $('[data-im="next"]'), endEl = $('.im-parts-end');

  var navBtns = [];
  q.items.forEach(function(it, i){
    var li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('data-arg', i);
    b.addEventListener('click', function(){ open(i); });
    li.appendChild(b); api.part(li, qid(i)); navl.appendChild(li); navBtns.push(b);
  });
  q.cats.forEach(function(c, k){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = c; b.setAttribute('data-cat', k);
    b.addEventListener('click', function(){ answer(k, b); });
    catsEl.appendChild(b);
  });
  nextBtn.addEventListener('click', function(){
    var c = current(); if (c < 0) return;
    open(c); argEl.focus();
  });

  function drawNav(){
    var c = current();
    navBtns.forEach(function(b, i){
      var done = finished(i);
      b.textContent = (i + 1) + (done ? ' \u2713' : '');
      b.disabled = !done && i !== c;
      b.className = (done ? 'im-parts-done' : '') + (i === view ? ' im-parts-cur' : '');
      b.setAttribute('aria-label', 'Argument ' + (i + 1) + (done ? ', finished' : (i === c ? ', current' : ', not open yet')));
      if (i === view) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }

  function open(i){
    view = i;
    var it = q.items[i], b = bench(i), done = finished(i);
    argEl.textContent = it[0];
    noneEl.hidden = !!b;
    benchEl.hidden = !b;
    fb.className = 'fb'; fb.innerHTML = '';
    [].forEach.call(catsEl.children, function(x, k){ x.classList.remove('ok', 'no'); if (done && k === it[1]) x.classList.add('ok'); });
    if (done) api.say(fb, 'ok', it[2]);
    shown = {};
    if (b) { state[i] = state[i] && !done ? state[i] : fresh(i); buildControls(i); drawBench(i, true); }
    update();
  }

  function update(){
    var done = finished(view), c = current();
    [].forEach.call(catsEl.children, function(x){ x.disabled = done || !ready(view); });
    nextBtn.hidden = !done || c < 0;
    nextBtn.textContent = view < c ? (c === view + 1 ? 'Next argument' : 'Go to argument ' + (c + 1)) : 'Next argument';
    endEl.textContent = c < 0 ? 'All ' + word(N) + ' arguments are finished.' : '';
    drawNav();
  }

  function answer(k, btn){
    if (finished(view) || !ready(view)) return;
    var it = q.items[view], ok = k === it[1];
    [].forEach.call(catsEl.children, function(x){ x.classList.remove('no'); });
    btn.classList.add(ok ? 'ok' : 'no');
    api.say(fb, ok ? 'ok' : 'no', ok ? it[2] : it[3]);
    api.record(qid(view), ok, q.cats[k]);
    if (ok) {
      if (bench(view)) { ctl.innerHTML = ''; nowEl.textContent = ''; needEl.textContent = ''; liveEl.hidden = true; }
      update();
      if (!nextBtn.hidden) nextBtn.focus({ preventScroll: true }); else navBtns[view].focus({ preventScroll: true });
    }
  }

  /* controls */
  function button(label, key, fn){
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label; b.setAttribute('data-im', key);
    b.addEventListener('click', fn); ctl.appendChild(b); return b;
  }
  function buildControls(i){
    var b = bench(i), s = state[i];
    ctl.innerHTML = ''; liveEl.hidden = finished(i);
    if (finished(i)) return;
    if (b.parts) {
      b.parts.forEach(function(p, k){
        button('', 'part', function(){ s.on[k] = !s.on[k]; changed(i); }).setAttribute('data-k', k);
      });
    } else {
      button('Add a ' + b.unit, 'add', function(){ var k = s.on.indexOf(false); if (k >= 0) { s.on[k] = true; changed(i); } });
      button('Take a ' + b.unit + ' off', 'take', function(){ var k = s.on.lastIndexOf(true); if (k >= 0) { s.on[k] = false; changed(i); } });
    }
    button('Weigh one ' + (b.parts ? 'part' : b.unit) + ' alone', 'solo', function(){
      var k = b.parts ? s.soloAt % b.parts.length : 0, j;
      s.soloAt++;
      for (j = 0; j < s.on.length; j++) s.on[j] = j === k;
      var f = flags(i); f.solo = { name: partName(b, k), w: partWeight(b, k) }; api.set(fkey(i), f);
      changed(i, true);
    });
  }
  function changed(i, solo){
    var b = bench(i), s = state[i], had = document.activeElement;
    if (count(s.on) === total(b)) { var f = flags(i); if (!f.full) { f.full = true; api.set(fkey(i), f); } }
    drawBench(i, false, solo);
    update();
    if (had && had.disabled) { var other = ctl.querySelector('button:not([disabled])'); if (other) other.focus({ preventScroll: true }); }
  }

  /* drawing */
  function box(x, y, w, h, d, cls){   /* x,y = front bottom left */
    var dx = d, dy = d * 0.6, t = y - h;
    return '<g class="' + cls + '"><path class="im-parts-top" d="M' + x + ' ' + t + 'l' + dx + ' ' + (-dy) + 'h' + w + 'l' + (-dx) + ' ' + dy + 'z"/>' +
      '<path class="im-parts-sidef" d="M' + (x + w) + ' ' + t + 'l' + dx + ' ' + (-dy) + 'v' + h + 'l' + (-dx) + ' ' + dy + 'z"/>' +
      '<rect class="im-parts-front" x="' + x + '" y="' + t + '" width="' + w + '" height="' + h + '"/></g>';
  }
  function brick(x, y){ return box(x, y, 58, 21, 9, 'im-parts-brick'); }
  function crate(x, y){
    return box(x, y, 44, 36, 10, 'im-parts-crate') + '<path class="im-parts-tape" d="M' + (x + 22) + ' ' + y + 'v-36l10 -6"/>';
  }
  function wheel(x, y, r){ return '<circle class="im-parts-tyre" cx="' + x + '" cy="' + y + '" r="' + r + '"/><circle class="im-parts-hub" cx="' + x + '" cy="' + y + '" r="' + (r * 0.4) + '"/>'; }
  /* the four car pieces, each drawn around a bottom-centre point */
  function carPiece(k, x, y){
    if (k === 0) return box(x - 22, y, 38, 24, 9, 'im-parts-engine') +
      '<g class="im-parts-cyl"><rect x="' + (x - 16) + '" y="' + (y - 35) + '" width="7" height="8"/><rect x="' + (x - 5) + '" y="' + (y - 35) + '" width="7" height="8"/><rect x="' + (x + 6) + '" y="' + (y - 35) + '" width="7" height="8"/></g>';
    if (k === 1) return '<path class="im-parts-shell" d="M' + (x - 34) + ' ' + y + 'v-15l13 -3 10 -14h25l12 14 12 4v14z"/><path class="im-parts-glass" d="M' + (x - 16) + ' ' + (y - 19) + 'l7 -9h9v9zM' + (x + 4) + ' ' + (y - 19) + 'v-9h9l8 9z"/>';
    if (k === 2) return wheel(x - 22, y - 11, 11) + wheel(x + 4, y - 11, 11) + wheel(x - 9, y - 9, 9) + wheel(x + 20, y - 9, 9);
    return '<g class="im-parts-seat"><path d="M' + (x - 22) + ' ' + y + 'v-30h8v22h12v8z"/><path d="M' + (x + 4) + ' ' + y + 'v-30h8v22h12v8z"/></g>';
  }
  /* the assembled car on the platform */
  function car(on, cls){
    var floor = 214, lift = on[2] ? 17 : 0, by = floor - lift, out = '';
    if (on[1]) out += '<g class="' + cls(1) + '"><path class="im-parts-shell" d="M52 ' + by + 'v-34l36 -8 28 -34h68l34 34 34 10v32z"/><path class="im-parts-glass" d="M104 ' + (by - 42) + 'l18 -26h24v26zM154 ' + (by - 42) + 'v-26h27l24 26z"/></g>';
    if (on[3]) out += '<g class="' + cls(3) + '">' + (on[1]
      ? '<g class="im-parts-seat"><path d="M128 ' + (by - 42) + 'v-21h7v13h9v8z"/><path d="M166 ' + (by - 42) + 'v-21h7v13h9v8z"/></g>'
      : carPiece(3, 144, floor - (on[2] ? 17 : 0))) + '</g>';
    if (on[0]) out += '<g class="' + cls(0) + '">' + (on[1] ? carPiece(0, 229, by - 5) : carPiece(0, 220, floor)) + '</g>';
    if (on[2]) out += '<g class="' + cls(2) + '">' + wheel(88, floor - 18, 18) + wheel(218, floor - 18, 18) + '</g>';
    return out;
  }
  function stackSpot(b, k){
    if (b.unit === 'brick') { var row = Math.floor(k / 2); return brick(80 + (k % 2) * 60 + (row % 2) * 9, 216 - row * 21); }
    return k < 3 ? crate(78 + k * 48, 216) : crate(102 + (k - 3) * 48, 180);
  }
  function shelfSpot(b, k){
    if (b.unit === 'brick') return brick(24 + (k % 4) * 68, 84 - Math.floor(k / 4) * 22);
    return crate(17 + k * 59, 84);
  }
  function drawBench(i, quiet, solo){
    var b = bench(i), s = state[i], on = s.on, w = sum(b, on), n = count(on), t = total(b), done = finished(i);
    var was = shown, now = {}, h = '';
    function cls(k){ now[k] = 1; return quiet || was[k] ? '' : 'im-parts-drop'; }
    h += '<text class="im-parts-lbl" x="8" y="18">Supply shelf</text>';
    h += box(6, 93, 296, 8, 12, 'im-parts-board');
    if (b.parts) b.parts.forEach(function(p, k){
      var x = 42 + k * 78;
      if (!on[k]) h += carPiece(k, x, 83);
      h += '<text class="im-parts-lbl im-parts-mid" x="' + x + '" y="110">' + api.esc(p[0].replace(' and ', ', ')) + '</text>';
    });
    else for (var k = 0; k < t; k++) if (!on[k]) h += shelfSpot(b, k);
    /* bench, scale body, platform, readout */
    h += box(4, 290, 290, 8, 24, 'im-parts-board');
    h += box(40, 278, 226, 46, 26, 'im-parts-base');
    h += box(46, 228, 214, 8, 34, 'im-parts-plate');
    h += '<rect class="im-parts-screen" x="88" y="236" width="130" height="38" rx="4"/><text class="im-parts-digits" x="153" y="264">' + lb(w) + '</text>';
    if (b.parts) h += car(on, cls);
    else for (var j = 0; j < t; j++) if (on[j]) h += '<g class="' + cls(j) + '">' + stackSpot(b, j) + '</g>';
    shown = now;
    svg.innerHTML = h;
    var names = [], m;
    for (m = 0; m < on.length; m++) if (on[m]) names.push(partName(b, m));
    var what = b.parts ? (n ? names.join(', ') : 'nothing') : n + ' of ' + t + ' ' + plural(b);
    svg.setAttribute('aria-label', 'Platform scale reading ' + lb(w) + '. On the scale: ' + what + '.');

    [].forEach.call(ctl.children, function(x){
      var key = x.getAttribute('data-im');
      if (key === 'add') x.disabled = n === t;
      if (key === 'take') x.disabled = n === 0;
      if (key === 'part') { var p = +x.getAttribute('data-k'); x.textContent = on[p] ? 'Take the ' + b.parts[p][0] + ' off' : 'Put the ' + b.parts[p][0] + ' on'; x.setAttribute('aria-pressed', on[p] ? 'true' : 'false'); }
    });

    var f = flags(i), full = b.parts ? 'The car, all ' + word(t) + ' parts' : (b.unit === 'brick' ? 'The wall of ' + t + ' bricks' : 'The ' + word(t) + ' ' + plural(b));
    if (!done) {
      nowEl.textContent = 'Scale: ' + lb(w) + '. ' + (solo ? cap(names[0]) + ' alone.' : 'On the scale: ' + what + '.');
      needEl.textContent = !f.full ? 'Put all ' + word(t) + ' ' + (b.parts ? 'parts' : plural(b)) + ' on the scale.'
        : !f.solo ? 'Now weigh one ' + (b.parts ? 'part' : b.unit) + ' alone.' : 'Both weighings are done.';
    }
    if (done || (f.full && f.solo)) {
      var one = f.solo || { name: partName(b, 0), w: partWeight(b, 0) };
      readEl.innerHTML = '<div><dt>' + (b.parts ? 'One part (' + api.esc(one.name) + ')' : 'One ' + b.unit) + ':</dt> <dd>' + lb(one.w) + '.</dd></div>' +
        '<div><dt>' + full + ':</dt> <dd>' + lb(sum(b, on.map(function(){ return true; }))) + '.</dd></div>';
      readEl.hidden = false;
    } else { readEl.innerHTML = ''; readEl.hidden = true; }
  }
  function plural(b){ return b.unit + (b.unit === 'box' ? 'es' : 's'); }

  open(current() < 0 ? 0 : current());
};
