/* Walk-in Venn diagram. Q entry: { type:'venn', prompt, cats:[A outside B, B outside A, overlap], items:[[text, region, right, hint]] }.
   Geometry is done in floor units (u across, v into the room) and projected for drawing. */
(window.NB_TYPES = window.NB_TYPES || {}).venn = function(holder, id, q, api){
  var W = 360, H = 264, TOP = 30, HY = -90, F = 413, E = 4275, Z0 = 12, FAR = 11;
  var R = 4.2, C = 2.4, VC = 5.2, STEP = 1.6, EDGE = 0.3;
  var START = { u:0, v:0.5 };
  var SPOT = [{ u:-4.2, v:4.4 }, { u:4.2, v:4.4 }, { u:0, v:4.6 }];
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var n = q.items.length, cur = 0, pos = { u:START.u, v:START.v }, drawn = { u:START.u, v:START.v }, raf = 0, names = { a:'A', b:'B' };

  function proj(u, v){ var Z = v + Z0; return [W / 2 + F * u / Z, HY + E / Z]; }
  function xy(p){ var s = proj(p[0], p[1]); return s[0].toFixed(1) + ' ' + s[1].toFixed(1); }
  function arc(cu, from, to){
    var out = [], k, t;
    for (k = 0; k <= 48; k++) { t = from + (to - from) * k / 48; out.push([cu + R * Math.cos(t), VC + R * Math.sin(t)]); }
    return out;
  }
  function path(pts){ return 'M' + pts.map(xy).join('L') + 'Z'; }
  var T = Math.acos(C / R), PI = Math.PI;
  var REGION = [
    path(arc(-C, T, 2 * PI - T).concat(arc(C, PI + T, PI - T))),
    path(arc(C, -(PI - T), PI - T).concat(arc(-C, T, -T))),
    path(arc(-C, -T, T).concat(arc(C, PI - T, PI + T)))
  ];
  function dist(p, cu){ return Math.sqrt((p.u - cu) * (p.u - cu) + (p.v - VC) * (p.v - VC)); }
  function regionOf(p){
    var a = dist(p, -C) < R, b = dist(p, C) < R;
    return a && b ? 2 : a ? 0 : b ? 1 : -1;
  }
  function clamp(p){
    var v = Math.max(0.4, Math.min(FAR - 0.5, p.v));
    var um = Math.min(8, 162 * (v + Z0) / F);
    return { u: Math.max(-um, Math.min(um, p.u)), v: v };
  }
  /* never leave the figure standing on a line: move it clearly to the side it is already on */
  function offLines(p){
    var pass, k, cu, d, want;
    for (pass = 0; pass < 3; pass++) for (k = 0; k < 2; k++) {
      cu = k ? C : -C; d = dist(p, cu);
      if (Math.abs(d - R) < EDGE - 0.001) {
        want = d < R ? R - EDGE : R + EDGE;
        p = { u: cu + (p.u - cu) * want / d, v: VC + (p.v - VC) * want / d };
      }
    }
    return p;
  }

  function lead(x, p){
    var s = proj(p[0], p[1]);
    return '<path class="im-venn-lead" d="M' + x + ' 70L' + xy(p) + '"/><circle class="im-venn-dot" cx="' + s[0].toFixed(1) + '" cy="' + s[1].toFixed(1) + '" r="3.5"/>';
  }

  var floor = '', k, far = proj(0, FAR)[1];
  floor += '<rect x="0" y="0" width="' + W + '" height="' + far.toFixed(1) + '" class="im-venn-wall"/>';
  floor += '<rect x="0" y="' + far.toFixed(1) + '" width="' + W + '" height="' + (H - far).toFixed(1) + '" class="im-venn-floor"/>';
  for (k = -10; k <= 10; k += 2) floor += '<path class="im-venn-tile" d="M' + xy([k, FAR]) + 'L' + xy([k, -0.2]) + '"/>';
  for (k = 0; k < FAR; k += 2) floor += '<path class="im-venn-tile" d="M0 ' + proj(0, k)[1].toFixed(1) + 'H' + W + '"/>';
  floor += '<path class="im-venn-base" d="M0 ' + far.toFixed(1) + 'H' + W + '"/>';
  var svg = '<svg class="im-venn-svg" viewBox="0 ' + TOP + ' ' + W + ' ' + (H - TOP) + '" aria-hidden="true" focusable="false">' + floor +
    '<path class="im-venn-shade" d=""/>' +
    '<path class="im-venn-ring" d="' + path(arc(-C, 0, 2 * PI)) + '"/><path class="im-venn-ring" d="' + path(arc(C, 0, 2 * PI)) + '"/>' +
    lead(92, [-C + R * Math.cos(2), VC + R * Math.sin(2)]) + lead(268, [C + R * Math.cos(PI - 2), VC + R * Math.sin(PI - 2)]) +
    '<g class="im-venn-fig"><ellipse class="im-venn-shadow" cx="0" cy="0" rx=".62" ry=".22"/>' +
    '<path class="im-venn-body" d="M-.42 -.05L-.34 -1.05Q-.32 -1.35 0 -1.35Q.32 -1.35 .34 -1.05L.42 -.05Q0 .1 -.42 -.05Z"/>' +
    '<circle class="im-venn-body" cx="0" cy="-1.72" r=".34"/></g></svg>';

  var strip = '';
  for (k = 0; k < n; k++) strip += '<button type="button" class="im-venn-item"><b>' + (k + 1) + '</b><span></span></button>';

  holder.innerHTML = (q.prompt ? '<p class="q-p">' + (q.n ? '<span class="qn">' + q.n + '</span>' : '') + q.prompt + '</p>' : '') +
    '<p class="im-venn-how">Walk into a region with the buttons, the arrow keys, or a tap on the floor. Then shade it.</p>' +
    '<div class="im-venn-strip" role="group" aria-label="Statements">' + strip + '</div>' +
    '<p class="im-venn-given"></p><p class="im-venn-statement"></p>' +
    '<div class="im-venn-play"><div class="im-venn-view">' +
    '<div class="im-venn-scene" tabindex="0" role="group">' + svg +
    '<div class="im-venn-sign im-venn-sign-a"></div><div class="im-venn-sign im-venn-sign-b"></div></div>' +
    '<p class="im-venn-key"><i></i>shaded = empty</p></div>' +
    '<div class="im-venn-side"><p class="im-venn-place" aria-live="polite"></p>' +
    '<div class="im-venn-pad" role="group" aria-label="Walk">' +
    '<button type="button" class="btn im-venn-go" data-d="f">Forward</button>' +
    '<button type="button" class="btn im-venn-go" data-d="l">Left</button>' +
    '<button type="button" class="btn im-venn-go" data-d="b">Back</button>' +
    '<button type="button" class="btn im-venn-go" data-d="r">Right</button></div>' +
    '<button type="button" class="btn pri im-venn-do">Shade the region I am standing in</button></div></div>' +
    '<div class="fb" aria-live="polite"></div>' +
    '<button type="button" class="btn pri im-venn-next" hidden>Next statement</button>';

  function one(s){ return holder.querySelector(s); }
  var scene = one('.im-venn-scene'), shade = one('.im-venn-shade'), fig = one('.im-venn-fig'), place = one('.im-venn-place');
  var doBtn = one('.im-venn-do'), nextBtn = one('.im-venn-next'), fb = one('.fb');
  var gos = [].slice.call(holder.querySelectorAll('.im-venn-go'));
  var tabs = [].slice.call(holder.querySelectorAll('.im-venn-item'));

  function done(i){ var a = api.ans(id + '.' + i); return !!(a && a.ok); }
  function nextOpen(from){ var j, i; for (j = 0; j < n; j++) { i = (from + j) % n; if (!done(i)) return i; } return -1; }

  function paint(){
    var s = F / (drawn.v + Z0), p = proj(drawn.u, drawn.v);
    fig.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ') scale(' + s.toFixed(2) + ')');
  }
  function where(){
    var r = regionOf(pos), t = r === 0 ? names.a + ' that are not ' + names.b + ' (A outside B)' :
      r === 1 ? names.b + ' that are not ' + names.a + ' (B outside A)' :
      r === 2 ? 'both ' + names.a + ' and ' + names.b + ' (the overlap)' : 'outside both circles';
    scene.setAttribute('data-region', r);
    var msg = 'You are standing in: ' + t;
    if (r < 0) msg = 'You are standing outside both circles';
    if (place.textContent !== msg) place.textContent = msg;
  }
  function moveTo(p){
    pos = offLines(clamp(p)); where();
    if (raf) cancelAnimationFrame(raf);
    if (still) { drawn = { u:pos.u, v:pos.v }; paint(); return; }
    var from = { u:drawn.u, v:drawn.v }, to = pos, t0 = null;
    var ms = Math.min(600, 200 + 50 * Math.sqrt((to.u - from.u) * (to.u - from.u) + (to.v - from.v) * (to.v - from.v)));
    raf = requestAnimationFrame(function tick(t){
      if (t0 === null) t0 = t;
      var k = Math.max(0, Math.min(1, (t - t0) / ms));
      drawn = { u: from.u + (to.u - from.u) * k, v: from.v + (to.v - from.v) * k }; paint();
      raf = k < 1 ? requestAnimationFrame(tick) : 0;
    });
  }
  function walk(d){
    if (done(cur)) return;
    moveTo({ u: pos.u + (d === 'l' ? -STEP : d === 'r' ? STEP : 0), v: pos.v + (d === 'f' ? STEP : d === 'b' ? -STEP : 0) });
  }
  function marks(){
    var all = nextOpen(0) < 0;
    tabs.forEach(function(b, i){
      var state = done(i) ? '✓ done' : i === cur ? 'now' : 'to do';
      b.querySelector('span').textContent = state;
      b.className = 'im-venn-item' + (done(i) ? ' im-venn-done' : '') + (i === cur ? ' im-venn-cur' : '');
      b.setAttribute('aria-label', 'Statement ' + (i + 1) + ', ' + (done(i) ? 'done' : state));
      if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    var fin = done(cur);
    gos.forEach(function(b){ b.disabled = fin; });
    doBtn.disabled = fin;
    scene.classList.toggle('im-venn-locked', fin);
    nextBtn.hidden = !(fin && !all);
  }
  function load(i){
    cur = i;
    var it = q.items[i], m = /^A = (.+?), B = (.+?)\. (“.+”)$/.exec(it[0]);
    names = m ? { a:m[1], b:m[2] } : { a:'A', b:'B' };
    one('.im-venn-given').textContent = m ? 'A = ' + names.a + ', B = ' + names.b + '.' : '';
    one('.im-venn-statement').textContent = 'Statement: ' + (m ? m[3] : it[0]);
    one('.im-venn-sign-a').textContent = 'A · ' + names.a;
    one('.im-venn-sign-b').textContent = 'B · ' + names.b;
    var fin = done(i);
    if (raf) cancelAnimationFrame(raf);
    pos = fin ? { u:SPOT[it[1]].u, v:SPOT[it[1]].v } : { u:START.u, v:START.v };
    drawn = { u:pos.u, v:pos.v }; paint(); where();
    shade.setAttribute('d', fin ? REGION[it[1]] : '');
    scene.setAttribute('aria-label', 'Floor with two overlapping circles, A for ' + names.a + ' and B for ' + names.b + '. ' +
      (fin ? 'Shaded: ' + q.cats[it[1]] + '.' : 'Nothing is shaded. Use the arrow keys to walk.'));
    if (fin) api.say(fb, 'ok', it[2]); else { fb.className = 'fb'; fb.innerHTML = ''; }
    marks();
  }

  gos.forEach(function(b){ b.addEventListener('click', function(){ walk(b.getAttribute('data-d')); }); });
  scene.addEventListener('keydown', function(e){
    var d = { ArrowLeft:'l', ArrowRight:'r', ArrowUp:'f', ArrowDown:'b' }[e.key];
    if (!d || done(cur)) return;
    e.preventDefault(); walk(d);
  });
  scene.addEventListener('click', function(e){
    if (done(cur)) return;
    var box = one('.im-venn-svg').getBoundingClientRect();
    var x = (e.clientX - box.left) * W / box.width, y = TOP + (e.clientY - box.top) * (H - TOP) / box.height;
    if (y < far - 4) return;
    var Z = E / (y - HY);
    moveTo({ u: (x - W / 2) * Z / F, v: Z - Z0 });
  });
  doBtn.addEventListener('click', function(){
    if (done(cur)) return;
    var r = regionOf(pos), it = q.items[cur];
    if (r < 0) { api.say(fb, 'saved', 'Step into one of the circles first.'); return; }
    var ok = r === it[1];
    api.record(id + '.' + cur, ok, q.cats[r]);
    if (!ok) { api.say(fb, 'no', it[3] || 'Not this one.'); return; }
    shade.setAttribute('d', REGION[r]);
    scene.setAttribute('aria-label', 'Floor with two overlapping circles, A for ' + names.a + ' and B for ' + names.b + '. Shaded: ' + q.cats[r] + '.');
    api.say(fb, 'ok', it[2]);
    marks();
    if (!nextBtn.hidden) nextBtn.focus({ preventScroll:true }); else tabs[cur].focus({ preventScroll:true });
  });
  nextBtn.addEventListener('click', function(){
    var j = nextOpen(cur + 1); if (j < 0) return;
    load(j); scene.focus({ preventScroll:true });
    if (one('.im-venn-strip').scrollIntoView) one('.im-venn-strip').scrollIntoView({ block:'nearest' });
  });
  tabs.forEach(function(b, i){
    api.part(b, id + '.' + i);
    b.addEventListener('click', function(){ load(i); });
  });
  load(Math.max(0, nextOpen(0)));
};
