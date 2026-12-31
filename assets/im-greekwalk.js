/* greekwalk: a first-person walk through a place in Greece in the 5th century BC, one stone marker per item.
   q.scene = 'stadium' | 'procession' | 'theater' | 'thebes' | 'court'.
   q.items as in sort: [text, catIndex, feedbackRight, hintWrong]. Optional q.stops = ['heading', ...]. */
(function(){
var NS = 'http://www.w3.org/2000/svg';
var GAP = 6, NEAR = 3, EYE = 1.6, MS = 650;   /* metres between stops, viewing distance, eye height, walk time */

var PLACES = {
  stadium:    { end:'stadium', label:'The stadium at Olympia: a long earth track between grassy banks, with low hills beyond.' },
  procession: { end:'procession road', label:'A festival road in Athens: a columned stoa on one side, an altar and a temple ahead.' },
  theater:    { end:'theater', label:'The Theater of Dionysus in Athens: the round dancing floor, the wooden stage building, and the seats on the hillside.' },
  thebes:     { end:'street', label:'A street in Thebes with flat-roofed houses, leading to a gate in the city wall.' },
  court:      { end:'law court', label:'An open-air law court in Athens: jurors on wooden benches, a speaker’s platform, a water clock and two voting urns.' }
};

function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function f(n){ return Math.round(n * 10) / 10; }
function c(names){ return names.split(' ').map(function(x){ return 'im-greekwalk-' + x; }).join(' '); }

/* ---------- props, drawn in centimetres with the ground at y = 0 ---------- */
function R(cls, x, y, w, h){ return '<rect class="' + c(cls) + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
function D(cls, d){ return '<path class="' + c(cls) + '" d="' + d + '"/>'; }
function O(cls, x, y, rx, ry){ return '<ellipse class="' + c(cls) + '" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '"/>'; }
function person(tunic){
  return O('shadow', 0, 0, 38, 8) + D(tunic, 'M-30 -6L-22 -130Q-20 -146 0 -146Q20 -146 22 -130L30 -6Z') +
    D('fold', 'M-9 -100L-12 -10M8 -110L12 -10') + O('skin', 0, -163, 15, 17);
}
function seated(tunic){
  return D(tunic, 'M-28 -45L-21 -108Q-19 -122 0 -122Q19 -122 21 -108L28 -45Z') + O('skin', 0, -138, 15, 16);
}
function jar(){ return D('clay', 'M-14 -84H14L11 -70Q34 -55 28 -30Q22 -6 12 0H-12Q-22 -6 -28 -30Q-34 -55 -11 -70Z') + D('open', 'M-28 -40H28'); }
function column(h){
  return R('stone', -40, -18, 80, 18) + D('stone', 'M-30 -18L-23 ' + (-h + 34) + 'H23L30 -18Z') +
    D('flute', 'M-13 -20L-10 ' + (-h + 36) + 'M0 -20V' + (-h + 36) + 'M13 -20L10 ' + (-h + 36)) +
    D('stone', 'M-23 ' + (-h + 34) + 'L-40 ' + (-h + 14) + 'H40L23 ' + (-h + 34) + 'Z') + R('stone', -43, -h, 86, 14);
}
function olive(){
  return D('trunk', 'M-14 0Q-6 -70 -30 -130L-8 -120Q0 -100 6 -130L24 -138Q6 -80 16 0Z') +
    O('leaf', -48, -165, 62, 48) + O('leaf', 40, -172, 66, 52) + O('leaf', -4, -212, 68, 50);
}
function waterclock(){
  return D('wood', 'M-70 0L-55 -150H-37L-50 0ZM40 0L27 -150H45L60 0Z') + R('wood', -70, -162, 130, 14) +
    '<g transform="translate(-6,-162)">' + jar() + '</g>' + D('spout', 'M18 -186H54V-174') +
    D('drip', 'M54 -168V-92') + '<g transform="translate(62,0) scale(1.05)">' + jar() + '</g>';
}
function urn(){
  return D('bronze', 'M-22 -92H22L18 -76Q46 -62 38 -32Q30 -12 14 -10L20 0H-20L-14 -10Q-30 -12 -38 -32Q-46 -62 -18 -76Z') +
    O('dark', 0, -92, 22, 6) + D('handle', 'M-20 -80Q-48 -84 -37 -52M20 -80Q48 -84 37 -52');
}

(window.NB_TYPES = window.NB_TYPES || {}).greekwalk = function(holder, id, q, api){
  var key = PLACES[q.scene] ? q.scene : 'stadium', place = PLACES[key], n = q.items.length;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function done(i){ var a = api.ans(id + '.' + i); return !!(a && a.ok); }
  function frontier(){ for (var i = 0; i < n; i++) if (!done(i)) return i; return n - 1; }
  function heading(i){ return (q.stops && q.stops[i]) || 'Stop ' + (i + 1); }
  var cur = frontier(), cam = cur * GAP - NEAR, raf = 0, timer = 0, walking = false;

  holder.innerHTML = q.prompt ? '<p class="q-p">' + (q.n ? '<span class="qn">' + q.n + '</span>' : '') + q.prompt + '</p>' : '';
  var root = el('div', c('root ' + key));
  holder.appendChild(root);
  root.appendChild(el('p', c('how'), 'Read the stone marker at each stop and choose an answer. Then walk on.'));
  var where = el('p', c('where')); where.setAttribute('aria-live', 'polite'); root.appendChild(where);
  var line = el('ol', c('line')); line.setAttribute('aria-label', 'Stops'); root.appendChild(line);

  var scene = el('div', c('scene')); scene.tabIndex = 0; scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', place.label + ' ' + n + ' stone markers. Press the up arrow, right arrow or Enter to walk on.');
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', c('svg')); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); svg.setAttribute('data-ra-skip', '');
  scene.appendChild(svg);
  scene.appendChild(el('div', c('vista')));
  var markers = q.items.map(function(it, i){
    var m = el('div', c('stele'), '<div class="' + c('head') + '">' + api.esc(heading(i)) + '</div><p class="' + c('copy') + '">' + it[0] + '</p>');
    scene.appendChild(m); return m;
  });
  scene.appendChild(el('div', c('ground')));
  root.appendChild(scene);

  var parts = q.items.map(function(it, i){
    var qid = id + '.' + i, part = api.part(el('div', c('ans')), qid);
    var box = el('div', 'opts row'), fb = el('div', 'fb');
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Answers for stop ' + (i + 1));
    function lock(){ [].forEach.call(box.children, function(x, k){ x.disabled = true; if (k === it[1]) x.classList.add('ok'); }); }
    q.cats.forEach(function(cat, k){
      var b = el('button', 'opt', cat); b.type = 'button';
      b.addEventListener('click', function(){
        if (done(i) || walking) return;
        var ok = k === it[1];
        [].forEach.call(box.children, function(x){ x.classList.remove('no'); });
        b.classList.add(ok ? 'ok' : 'no');
        api.say(fb, ok ? 'ok' : 'no', ok ? it[2] : (it[3] || 'Not this one.'));
        api.record(qid, ok, b.textContent);
        if (ok) { lock(); controls(); if (!walkBtn.disabled && !walkBtn.hidden) walkBtn.focus({ preventScroll:true }); else scene.focus({ preventScroll:true }); }
      });
      box.appendChild(b);
    });
    part.appendChild(box); part.appendChild(fb); root.appendChild(part);
    if (done(i)) { lock(); api.say(fb, 'ok', it[2]); }
    return part;
  });

  var nav = el('div', c('nav'));
  function button(cls, text, fn){ var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); nav.appendChild(b); return b; }
  var backBtn = button('btn ' + c('back'), 'Look back', function(){ go(cur - 1); });
  var walkBtn = button('btn pri ' + c('walk'), 'Walk on', function(){ if (canWalk()) go(cur + 1); });
  var aheadBtn = button('btn ' + c('ahead'), 'Look ahead', function(){ if (cur < frontier()) go(cur + 1); });
  root.appendChild(nav);
  var end = el('p', c('end'), 'You have reached the end of the ' + place.end + '.'); root.appendChild(end);

  function canWalk(){ return !walking && done(cur) && cur < n - 1; }
  scene.addEventListener('keydown', function(e){
    if (e.target !== scene) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); if (canWalk()) go(cur + 1); }
  });

  function controls(){
    var all = true, i;
    for (i = 0; i < n; i++) if (!done(i)) all = false;
    backBtn.disabled = walking || cur === 0;
    aheadBtn.disabled = walking || cur >= frontier();
    walkBtn.disabled = !canWalk(); walkBtn.hidden = cur === n - 1;
    end.hidden = !(all && cur === n - 1);
    where.textContent = 'Stop ' + (cur + 1) + ' of ' + n + (q.stops && q.stops[cur] ? ': ' + q.stops[cur] : '');
    line.innerHTML = '';
    for (i = 0; i < n; i++) {
      var li = el('li', (done(i) ? c('isdone') : '') + (i === cur ? ' ' + c('ishere') : ''),
        '<b>Stop ' + (i + 1) + '</b><span>' + (done(i) ? (i === cur ? 'done, here' : 'done') : i === cur ? 'here' : 'ahead') + '</span>');
      if (i === cur) li.setAttribute('aria-current', 'step');
      line.appendChild(li);
    }
  }
  function showOnly(){
    markers.forEach(function(s, i){ s.hidden = i !== cur; });
    parts.forEach(function(p, i){ p.hidden = i !== cur; });
  }
  function arrive(){
    walking = false; cancelAnimationFrame(raf); clearTimeout(timer);
    cam = cur * GAP - NEAR; root.classList.remove(c('walking'));
    controls(); draw();
  }
  function go(i){
    if (walking || i < 0 || i > n - 1 || i === cur) return;
    var from = cam, to = i * GAP - NEAR, had = document.activeElement, t0 = null;
    cur = i; showOnly();
    if (reduce && reduce.matches) arrive();
    else {
      walking = true; root.classList.add(c('walking')); controls(); draw();
      var step = function(t){
        if (!walking) return;
        if (t0 === null) t0 = t;
        var p = Math.min(1, (t - t0) / MS), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        cam = from + (to - from) * e; draw();
        if (p < 1) raf = requestAnimationFrame(step); else { arrive(); refocus(had); }
      };
      raf = requestAnimationFrame(step);
      timer = setTimeout(function(){ arrive(); refocus(had); }, MS + 80);   /* in case frames are throttled */
    }
    if (!walking) refocus(had);
  }
  /* a button that just became disabled or hidden would drop keyboard focus: hand it to the scene */
  function refocus(had){
    if (had && nav.contains(had)) { if (had.disabled || had.hidden) scene.focus({ preventScroll:true }); else had.focus({ preventScroll:true }); }
  }

  /* ---------- drawing: metres projected to the scene's own pixels ---------- */
  function draw(){
    var W = scene.clientWidth, H = scene.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var m = markers[cur], box = { x:m.offsetLeft, y:m.offsetTop, w:m.offsetWidth, h:m.offsetHeight };
    var cx = W / 2, hy = box.y - 50, foot = box.y + box.h + 14, F = (foot - hy) / EYE * NEAR, out = [];
    var k = Math.max(.55, Math.min(1, W / 760));              /* narrower place on a narrow screen */
    var last = (n - 1) * GAP, zFar = last + 14, zMin = -NEAR - 1, z, i, j;

    function P(x, y, z){ var s = F / Math.max(.5, z - cam); return [cx + x * k * s, hy + (EYE - y) * s]; }
    function pts(a){ return a.map(function(p){ return f(p[0]) + ',' + f(p[1]); }).join(' '); }
    function poly(cls, a){ out.push('<polygon class="' + c(cls) + '" points="' + pts(a) + '"/>'); }
    function path(cls, a){ out.push('<polyline class="' + c(cls) + '" points="' + pts(a) + '"/>'); }
    /* a strip on the ground, a panel running away from the viewer, a panel facing the viewer */
    function flat(cls, x1, x2, z1, z2, y){ y = y || 0; z1 = Math.max(z1, cam + .5); if (z2 <= z1) return; poly(cls, [P(x1,y,z1), P(x2,y,z1), P(x2,y,z2), P(x1,y,z2)]); }
    function side(cls, x, y1, y2, z1, z2){ z1 = Math.max(z1, cam + .5); if (z2 <= z1) return; poly(cls, [P(x,y1,z1), P(x,y2,z1), P(x,y2,z2), P(x,y1,z2)]); }
    function slope(cls, x1, y1, x2, y2, z1, z2){ z1 = Math.max(z1, cam + .5); if (z2 <= z1) return; poly(cls, [P(x1,y1,z1), P(x2,y2,z1), P(x2,y2,z2), P(x1,y1,z2)]); }
    function front(cls, x1, x2, y1, y2, z){ if (z - cam < .7) return; poly(cls, [P(x1,y1,z), P(x2,y1,z), P(x2,y2,z), P(x1,y2,z)]); }
    function put(art, x, y, z, size){
      if (z - cam < 1) return;
      var s = F / (z - cam), p = P(x, y, z);
      out.push('<g transform="translate(' + f(p[0]) + ',' + f(p[1]) + ') scale(' + Math.round(s * (size || 1) * 10) / 1000 + ')">' + art + '</g>');
    }
    /* distant land, in screen units: [fraction of width, pixels above the horizon] */
    function hills(cls, a){
      out.push('<path class="' + c(cls) + '" d="M0 ' + f(hy + 2) + a.map(function(p){ return 'L' + f(p[0] * W) + ' ' + f(hy - p[1]); }).join('') + 'L' + W + ' ' + f(hy + 2) + 'Z"/>');
    }
    /* deterministic pebbles so the ground moves underfoot */
    function pebbles(x){
      for (z = zFar; z > cam + 1.2; z -= .9) {
        var t = Math.abs(Math.round(z / .9)), px = ((t * 37) % 19 - 9) / 9 * x, s = F / (z - cam), p = P(px, 0, z);
        out.push('<ellipse class="' + c('pebble') + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" rx="' + f(.09 * s) + '" ry="' + f(.025 * s) + '"/>');
      }
    }
    var things = [];                                       /* [z, draw function], painted far to near */
    function at(z, fn){ if (z - cam > .7) things.push([z, fn]); }
    function paint(){ things.sort(function(a, b){ return b[0] - a[0]; }); things.forEach(function(t){ t[1](); }); things = []; }

    out.push(R('sky', 0, 0, W, H));
    out.push(O('sun', f(W * .86), 38, 17));
    var SCENE = {
      stadium: function(){
        hills('farhill', [[0,44],[.14,70],[.3,30],[.46,52],[.6,34],[.7,62],[.78,112],[.84,104],[.93,48],[1,58]]);
        [[.75,66],[.79,88],[.82,72],[.85,82],[.72,46],[.88,58]].forEach(function(t){ out.push(O('leaf', f(t[0] * W), f(hy - t[1]), 8, 6)); });
        hills('nearhill', [[0,22],[.2,30],[.42,12],[.62,18],[.84,30],[1,20]]);
        out.push(R('earth', 0, f(hy), W, f(H - hy)));
        flat('track', -3.6, 3.6, zMin, zFar + 30);
        [-1, 1].forEach(function(d){
          flat('grass', d * 7.4, d * 30, zMin, zFar + 30, 2.3);
          slope('bank', d * 3.6, 0, d * 7.4, 2.3, zMin, zFar + 30);
          path('edge', [P(d * 7.4, 2.3, cam + .6), P(d * 7.4, 2.3, zFar + 30)]);
        });
        pebbles(3);
        function sill(z){
          flat('sill', -3.4, 3.4, z, z + .5);
          path('groove', [P(-3.3, 0, z + .16), P(3.3, 0, z + .16)]); path('groove', [P(-3.3, 0, z + .34), P(3.3, 0, z + .34)]);
          for (var x = -2.8; x <= 2.81; x += 1.4) flat('socket', x - .035, x + .035, z + .12, z + .38);
        }
        sill(-.75); sill(zFar - 6);
        for (z = zFar + 8; z > zMin; z -= 1.6) [-1, 1].forEach(function(d){
          var t = Math.abs(Math.round(z / 1.6)) % 3, x = d * (4.3 + t * .9), y = (Math.abs(x) - 3.6) / 3.8 * 2.3;
          at(z, function(){ put(D('tuft', 'M-22 0L-12 -30M0 0V-38M22 0L12 -30'), x, y, z); });
        });
        for (i = 0; i < 16; i++) (function(i){
          var z = 2 + (i >> 1) * 4.3 + (i % 3), x = (i % 2 ? 1 : -1) * (8 + (i % 3) * .7);
          at(z, function(){ put(person('tunic' + (i % 3)), x, 2.3, z); });
        })(i);
        at(zFar, function(){
          put(O('shadow', 0, 0, 70, 12) + R('stone', -60, -40, 120, 40) + D('wood', 'M-30 -40L-22 -470H22L30 -40Z') + O('wood', 0, -480, 34, 26) +
            R('cloth', -32, -430, 64, 34) + D('cloth', 'M-18 -398Q-52 -350 -40 -290L-22 -296Q-30 -350 -4 -398ZM4 -398Q34 -340 20 -270L40 -276Q56 -345 22 -398Z'), 0, 0, zFar, 1.25);
        });
        paint();
      },
      procession: function(){
        hills('farhill', [[0,30],[.16,44],[.34,24],[.6,28],[.72,66],[.86,58],[1,30]]);
        out.push(R('earth', 0, f(hy), W, f(H - hy)));
        flat('track', -2.8, 2.8, zMin, zFar + 2);
        pebbles(2.5);
        for (z = zFar; z > zMin; z -= 1.3) [-1, 1].forEach(function(d){ flat('paving', d * 2.8, d * 3.4, z, z + 1.05); });
        /* the temple front */
        var zt = zFar + 7;
        front('stone', -8, 8, 0, .5, zt); front('stone', -7.5, 7.5, .5, 1, zt); front('stone', -7, 7, 1, 1.5, zt);
        front('shade', -6.4, 6.4, 1.5, 7, zt + .05);
        front('door', -1.1, 1.1, 1.5, 5.4, zt + .02);
        [-6, -3.6, -1.35, 1.35, 3.6, 6].forEach(function(x){ put(column(550), x, 1.5, zt - .05); });
        front('stone', -6.8, 6.8, 7, 8, zt - .1);
        for (i = -6; i <= 6; i += 1.5) front('accent', i - .22, i + .22, 7.25, 7.8, zt - .15);
        poly('stone', [P(-7.1, 8, zt - .1), P(0, 10.6, zt - .1), P(7.1, 8, zt - .1)]);
        poly('pediment', [P(-5.6, 8.25, zt - .15), P(0, 10.1, zt - .15), P(5.6, 8.25, zt - .15)]);
        /* stoa on the left, precinct wall and olives on the right */
        side('shade', -7.2, 0, 4.4, zMin, zFar);
        side('band', -7.2, 2.6, 3.1, zMin, zFar);
        flat('stone', -7.2, -4.4, zMin, zFar, .02);
        slope('roof', -4.2, 4.7, -7.6, 5.9, zMin, zFar);
        for (z = zFar; z > cam + .8; z -= 1.2) path('tile', [P(-4.2, 4.7, z), P(-7.6, 5.9, z)]);
        for (z = zFar; z > zMin; z -= 2.6) (function(z){ at(z, function(){ put(column(420), -4.6, 0, z); side('stone', -4.6, 4.2, 4.75, z, z + 2.6); }); })(z);
        for (z = zFar - 2; z > zMin; z -= 4.2) (function(z){ at(z + .5, function(){ put(olive(), 6.6, 0, z + .5, 1.15); side('wall', 5.3, 0, 1.1, z - 2.1, z + 2.1); side('stone', 5.3, 1.1, 1.28, z - 2.1, z + 2.1); }); })(z);
        /* people in the procession */
        for (i = 0; i < 9; i++) (function(i){
          var z = 3 + i * 3.1, x = (i % 3 === 1 ? 3.3 : -3.2);
          at(z, function(){ put(person('tunic' + (i % 3)) + (i % 2 ? '<g transform="translate(0,-180) scale(.55)">' + jar() + '</g>' : ''), x, 0, z); });
        })(i);
        at(zFar - 4, function(){
          put(O('shadow', 0, 0, 140, 16) + R('stone', -115, -26, 230, 26) + R('stone', -95, -110, 190, 84) + R('stone', -110, -134, 220, 24) +
            D('fire', 'M-55 -134Q-60 -185 -25 -200Q-28 -170 -8 -168Q-20 -225 18 -248Q10 -205 38 -190Q62 -170 52 -134Z') +
            D('smoke', 'M12 -252Q-30 -300 18 -345Q62 -390 20 -440'), 0, 0, zFar - 4);
        });
        paint();
      },
      theater: function(){
        hills('farhill', [[0,40],[.4,30],[.62,46],[.78,26],[.9,52],[1,40]]);
        /* the Acropolis rock above the seats */
        hills('rock', [[0,80],[.04,98],[.24,102],[.27,88],[.31,76],[.35,38],[.42,0]]);
        var rx = W * .07, ry = hy - 100, u = Math.max(.7, k);
        out.push('<g transform="translate(' + f(rx) + ',' + f(ry) + ') scale(' + f(u) + ')">' + R('stone', 0, -6, 66, 6) +
          [4, 16, 28, 40, 52].map(function(x){ return R('stone', x, -24, 6, 18); }).join('') + R('stone', 1, -30, 64, 6) + D('pediment', 'M0 -30L33 -44L66 -30Z') + '</g>');
        out.push(R('earth', 0, f(hy), W, f(H - hy)));
        /* the round dancing floor */
        var zc = last / 2 + 1.5, rz = last / 2 + 7, ring = [], inner = [];
        for (i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; ring.push(P(Math.cos(a) * 6.4, 0, Math.max(cam + 1, zc + Math.sin(a) * rz))); inner.push(P(Math.cos(a) * 5.7, 0, Math.max(cam + 1, zc + Math.sin(a) * (rz - .8)))); }
        poly('sill', ring); poly('track', inner);
        pebbles(4.5);
        /* wooden seats on the hillside, left */
        slope('hillside', -7, 0, -19, 8.6, zMin, zFar + 6);
        for (j = 9; j >= 0; j--) {
          var x = -(7.4 + j * 1.15), y = .25 + j * .82;
          side('wood', x, y, y + .34, zMin, zFar + 4 - j * .3);
          slope('plank', x, y + .34, x - .5, y + .38, zMin, zFar + 4 - j * .3);
        }
        for (z = zFar; z > cam + .8; z -= 5) path('aisle', [P(-7.3, .2, z), P(-18, 8.2, z)]);
        for (i = 0; i < 46; i++) (function(i){
          var row = (i * 7) % 8, z = 1 + (i * 5.3) % (zFar + 1);
          at(z, function(){ put(seated('tunic' + (i % 3)), -(7.5 + row * 1.15), row * .82, z); });
        })(i);
        paint();
        /* the wooden stage building */
        var zs = zFar - 1;
        front('wood', -6.6, 6.6, 0, 4.4, zs);
        for (i = -6; i <= 6; i += .75) path('seam', [P(i, 0, zs), P(i, 4.4, zs)]);
        front('plank', -7, 7, 4.4, 4.9, zs - .05);
        front('door', -1.2, 1.2, 0, 3.1, zs - .1); front('door', -4.9, -3.4, 0, 2.5, zs - .1); front('door', 3.4, 4.9, 0, 2.5, zs - .1);
        front('plank', -1.45, 1.45, 3.1, 3.45, zs - .15);
        [-6.9, 6.2].forEach(function(x){ front('wood', x, x + .7, 0, 5.4, zs - .2); });
        /* side entrance wall and the chorus, right */
        for (z = zFar - 4; z > zMin; z -= 3) (function(z){ at(z, function(){ side('wall', 8.2, 0, 1.2, z - 3, z); side('stone', 8.2, 1.2, 1.4, z - 3, z); }); })(z);
        for (i = 0; i < 7; i++) (function(i){
          var z = 4 + i * 3.3, x = 4.3 + (i % 2) * 1.2;
          at(z, function(){ put(person('tunic' + (i % 3)), x, 0, z); });
        })(i);
        paint();
      },
      thebes: function(){
        hills('farhill', [[0,60],[.2,92],[.38,56],[.55,74],[.74,100],[.9,62],[1,70]]);
        out.push(R('earth', 0, f(hy), W, f(H - hy)));
        flat('track', -2.9, 2.9, zMin, zFar);
        pebbles(2.6);
        /* the city wall and its gate */
        var zw = zFar;
        [[-40, -2.2], [2.2, 40]].forEach(function(s){
          front('rampart', s[0], s[1], 0, 2.6, zw); front('brick', s[0], s[1], 2.6, 5, zw);
          path('seam', [P(s[0], .9, zw), P(s[1], .9, zw)]); path('seam', [P(s[0], 1.75, zw), P(s[1], 1.75, zw)]);
        });
        front('brick', -2.2, 2.2, 4.1, 5, zw); front('wood', -2.5, 2.5, 3.8, 4.25, zw - .05);
        for (i = -20; i < 20; i += 1.5) front('brick', i, i + .8, 5, 5.7, zw - .02);
        poly('wood', [P(-2.2, 0, zw), P(-2.2, 3.8, zw), P(-1.2, 3.5, zw - 1.4), P(-1.2, 0, zw - 1.4)]);
        poly('wood', [P(2.2, 0, zw), P(2.2, 3.8, zw), P(1.2, 3.5, zw - 1.4), P(1.2, 0, zw - 1.4)]);
        [-1, 1].forEach(function(d){
          var a = d * 2.4, b = d * 5.6, z = zw - .3;
          front('rampart', a, b, 0, 3.4, z); front('brick', a, b, 3.4, 7.6, z);
          for (j = .85; j < 3.4; j += .85) path('seam', [P(a, j, z), P(b, j, z)]);
          front('wood', d * 2.2, d * 5.8, 7.6, 8, z);
          [0, 1.25, 2.5].forEach(function(o){ front('brick', d * (2.4 + o), d * (3.1 + o), 8, 8.8, z); });
          front('door', d * 3.6, d * 4.4, 5, 6.2, z - .05);
        });
        /* flat-roofed houses on both sides */
        for (z = zFar - 6; z > zMin - 5; z -= 4.8) (function(z){
          at(z, function(){
            [-1, 1].forEach(function(d){
              var t = Math.abs(Math.round(z / 4.8) + (d > 0 ? 1 : 0)) % 3, x = d * 3.9, h = 3 + t * .55, z2 = z + 4.3;
              front('brickshade', x, x + d * 6, 0, h, z);
              side(t === 1 ? 'plaster' : 'brick', x, 0, h, z, z2);
              side('rampart', x, 0, .6, z, z2);
              side('wood', x - d * .02, h, h + .2, z, z2); front('wood', x, x + d * 6, h, h + .2, z);
              side('door', x - d * .03, 0, 2, z + 1.5, z + 2.6);
              side('door', x - d * .03, h - 1, h - .5, z + .5, z + .95); side('door', x - d * .03, h - 1, h - .5, z + 3.2, z + 3.65);
              put(jar(), x - d * .45, 0, z + 3.4, 1.1);
            });
          });
        })(z);
        at(zFar - 5, function(){ put(person('tunic0'), -1.9, 0, zFar - 5); put(person('tunic2'), 2, 0, zFar - 5); });
        paint();
      },
      court: function(){
        hills('farhill', [[0,56],[.18,80],[.34,50],[.62,58],[.8,88],[1,52]]);
        out.push(R('earth', 0, f(hy), W, f(H - hy)));
        flat('track', -2.3, 2.3, zMin, zFar);
        pebbles(2.1);
        /* a stoa closes the far side of the court */
        var zb = zFar + 6;
        front('shade', -14, 14, 0, 4.2, zb);
        for (i = -13; i <= 13; i += 2.6) put(column(420), i, 0, zb - .1);
        front('stone', -14.6, 14.6, 4.2, 4.9, zb - .15); front('roof', -15, 15, 4.9, 6, zb - .2);
        [-1, 1].forEach(function(d){
          side('wood', d * 8.6, .75, .95, zMin, zFar + 3);
          for (z = zFar + 2; z > cam + .8; z -= 1.8) path('post', [P(d * 8.6, 0, z), P(d * 8.6, 1.15, z)]);
        });
        /* benches of jurors */
        for (z = zFar - 10; z > zMin; z -= 1.9) (function(z){
          at(z, function(){
            [-1, 1].forEach(function(d){
              for (var j = 0; j < 4; j++) put(seated('tunic' + (Math.abs(Math.round(z * 3) + j) % 3)), d * (3.55 + j * 1), .0, z + .15);
              front('wood', d * 3.1, d * 7.1, .42, .6, z);
              [3.25, 5.1, 6.95].forEach(function(x){ path('post', [P(d * x, 0, z), P(d * x, .42, z)]); });
            });
          });
        })(z);
        /* platform, speaker, water clock, voting urns */
        at(zFar - 7, function(){
          var z = zFar - 7;
          front('stone', -1.6, 1.6, 0, .35, z - .5); front('stone', -1.3, 1.3, .35, 1, z);
          flat('plank', -1.3, 1.3, z, z + 1.2, 1);
          put(person('tunic1') + D('arm', 'M18 -124L52 -150'), 0, 1, z + .5, 1.5);
          put(O('shadow', 10, 0, 110, 12) + waterclock(), -2.7, 0, z - 1, 1.9);
          put(R('wood', -105, -40, 210, 14) + D('wood', 'M-92 -26H-76V0H-92ZM76 -26H92V0H76Z') +
            '<g transform="translate(-52,-40)">' + urn() + '</g><g transform="translate(52,-40)">' + urn() + '</g>', 2.7, 0, z - 1, 1.9);
        });
        paint();
      }
    };
    SCENE[key]();

    /* the stone markers ahead stand small beside the way; the next one comes to the middle as you walk up */
    for (i = n - 1; i >= 0; i--) {
      var dist = i * GAP - cam;
      if (dist < 1.2 || dist > NEAR + GAP * 2 + 1 || (i === cur && !walking)) continue;
      var u = Math.max(0, Math.min(1, (dist - NEAR) / GAP)), s = F / dist, dir = i % 2 ? -1 : 1;
      /* from the reading marker's own rectangle (u = 0) to a marker about a metre wide at the roadside (u = 1) */
      var mw = box.w / (F / NEAR) * (1 - u) + 1.05 * u, mh = box.h / (F / NEAR) * (1 - u) + 1.25 * u;
      var lift = (foot - box.y - box.h) / (F / NEAR);
      var mx = cx + dir * u * 2.5 * k * s - mw * s / 2, my = hy + (EYE - lift - mh) * s;
      if (dist < NEAR) mx += dir * (NEAR - dist) / NEAR * W * 1.2;
      out.push('<g transform="translate(' + f(mx) + ',' + f(my) + ')">' + slab({ w:f(mw * s), h:f(mh * s) }, true, s * NEAR / F) + '</g>');
    }
    if (!walking) out.push('<g transform="translate(' + f(box.x) + ',' + f(box.y) + ')">' + slab(box, false, 1) + '</g>');
    svg.innerHTML = out.join('');
  }
  /* shadow and stepped base under a marker; markers ahead also get the slab with lines of lettering */
  function slab(b, whole, r){
    var w = b.w, h = b.h, s = O('shadow', f(w / 2), f(h + 15 * r), f(w * .58), f(9 * r));
    if (whole) {
      s += D('slab', 'M0 ' + h + 'V' + f(26 * r) + 'Q' + f(w / 2) + ' ' + f(-16 * r) + ' ' + w + ' ' + f(26 * r) + 'V' + h + 'Z');
      [.36, .52, .68].forEach(function(t, j){ s += R('letters', f(w * .14), f(h * t), f(w * (j === 2 ? .46 : .72)), f(h * .05)); });
    }
    return s + R('plinth', f(-12 * r), f(h - 2 * r), f(w + 24 * r), f(10 * r)) + R('plinth', f(-22 * r), f(h + 7 * r), f(w + 44 * r), f(9 * r));
  }

  showOnly(); controls(); draw();
  if (window.ResizeObserver) new ResizeObserver(function(){ draw(); }).observe(scene);
  else window.addEventListener('resize', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
};
})();
