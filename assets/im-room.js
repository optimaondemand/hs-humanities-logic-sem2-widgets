/* First-person room: one standing sign per category, placed around the student.
   LESSON.Q[id] = { type:'room', scene:'corners'|'alcoves', noun:'statement', prompt, cats:[2..4],
                    items:[[text, catIndex, feedbackRight, hintWrong], ...] }
   The student turns to face a sign, then walks to it to post the statement in hand. One part per item. */
(function(){
var NS = 'http://www.w3.org/2000/svg';
var EYE = 1.6, H = 3.4, NEAR = 0.15, STOP = 2.3, BW = 1.2, Y0 = 1.15, Y1 = 2.45;
var S = 4, R = 4.6, R2 = 5.95, HALF = 22;
var WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function rad(d){ return d * Math.PI / 180; }
function polar(deg, r, y){ return [Math.sin(rad(deg)) * r, y, Math.cos(rad(deg)) * r]; }
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
function div(cls, parent, tag){ var e = document.createElement(tag || 'div'); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
function btn(cls, parent, label){ var b = div(cls, parent, 'button'); b.type = 'button'; if (label) b.textContent = label; return b; }
function svgEl(name, attrs, parent){
  var e = document.createElementNS(NS, name);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/* ---------- camera ---------- */
function toCam(cam, p){
  var t = rad(cam.yaw), dx = p[0] - cam.x, dz = p[2] - cam.z;
  return [dx * Math.cos(t) - dz * Math.sin(t), p[1], dx * Math.sin(t) + dz * Math.cos(t)];
}
function clipNear(pts){
  var out = [], i, a, b, k;
  for (i = 0; i < pts.length; i++) {
    a = pts[i]; b = pts[(i + 1) % pts.length];
    if (a[2] >= NEAR) out.push(a);
    if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
  }
  return out;
}
function screen(v, p){ return [v.W / 2 + v.f * p[0] / p[2], v.hz + v.f * (EYE - p[1]) / p[2]]; }
function depthOf(cam, pts){ var s = 0; pts.forEach(function(p){ s += toCam(cam, p)[2]; }); return s / pts.length; }
function pointStr(v, pts){
  var c = clipNear(pts.map(function(p){ return toCam(v.cam, p); }));
  if (c.length < 3) return '';
  return c.map(function(p){ var s = screen(v, p); return s[0].toFixed(1) + ',' + s[1].toFixed(1); }).join(' ');
}
function poly(v, parent, pts, cls){
  var s = pointStr(v, pts);
  if (s) svgEl('polygon', { points: s, 'class': 'im-room-' + cls }, parent);
}
function line(v, parent, a, b, cls){
  var p = toCam(v.cam, a), q = toCam(v.cam, b), k;
  if (p[2] < NEAR && q[2] < NEAR) return;
  if (p[2] < NEAR) { k = (NEAR - p[2]) / (q[2] - p[2]); p = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, NEAR]; }
  if (q[2] < NEAR) { k = (NEAR - q[2]) / (p[2] - q[2]); q = [q[0] + (p[0] - q[0]) * k, q[1] + (p[1] - q[1]) * k, NEAR]; }
  var s = screen(v, p), t = screen(v, q);
  svgEl('line', { x1: s[0].toFixed(1), y1: s[1].toFixed(1), x2: t[0].toFixed(1), y2: t[1].toFixed(1), 'class': 'im-room-' + cls }, parent);
}

/* ---------- square room ---------- */
/* wall w: 0 north, 1 east, 2 south, 3 west; u runs -S..S from left to right as seen from the centre */
function onWall(w, u, y){ return w === 0 ? [u, y, S] : w === 1 ? [S, y, -u] : w === 2 ? [-u, y, -S] : [-S, y, u]; }
function rect(v, g, w, u0, u1, y0, y1, cls){ poly(v, g, [onWall(w, u0, y0), onWall(w, u1, y0), onWall(w, u1, y1), onWall(w, u0, y1)], cls); }
function feature(v, g, w){
  var i, u, y;
  if (w === 0) {            /* arched window */
    var arch = [onWall(0, -1.1, 1.1), onWall(0, 1.1, 1.1)];
    for (i = 0; i <= 8; i++) { var a = Math.PI * i / 8; arch.push(onWall(0, 1.1 * Math.cos(a), 2.15 + 0.6 * Math.sin(a))); }
    poly(v, g, arch, 'glass');
    line(v, g, onWall(0, 0, 1.1), onWall(0, 0, 2.75), 'ink');
    line(v, g, onWall(0, -1.1, 2.15), onWall(0, 1.1, 2.15), 'ink');
  } else if (w === 1) {     /* bookshelves */
    rect(v, g, 1, -1.3, 1.3, 0.1, 2.5, 'wood');
    for (y = 0.2; y < 2.3; y += 0.58) {
      rect(v, g, 1, -1.2, 1.2, y, y + 0.48, 'shelf');
      for (i = 0, u = -1.15; u < 1.05; u += 0.2, i++) rect(v, g, 1, u, u + 0.14, y, y + 0.3 + (i % 3) * 0.06, i % 3 === 0 ? 'book1' : i % 3 === 1 ? 'book2' : 'book3');
    }
  } else if (w === 2) {     /* door */
    rect(v, g, 2, -0.85, 0.85, 0, 2.55, 'wood');
    rect(v, g, 2, -0.65, 0.65, 0.25, 1.1, 'panel');
    rect(v, g, 2, -0.65, 0.65, 1.35, 2.3, 'panel');
    rect(v, g, 2, 0.5, 0.66, 1.15, 1.27, 'book2');
  } else {                  /* two framed pictures of plain shapes */
    rect(v, g, 3, -1.5, -0.2, 1.3, 2.5, 'frame');
    rect(v, g, 3, 0.2, 1.5, 1.3, 2.5, 'frame');
    poly(v, g, [onWall(3, -1.25, 1.55), onWall(3, -0.45, 1.55), onWall(3, -0.85, 2.25)], 'book1');
    var c = []; for (i = 0; i < 16; i++) c.push(onWall(3, 0.85 + 0.38 * Math.cos(i * Math.PI / 8), 1.9 + 0.38 * Math.sin(i * Math.PI / 8)));
    poly(v, g, c, 'book2');
  }
}
function drawSquare(v, g){
  var w, i, t;
  poly(v, g, [[-S, H, -S], [S, H, -S], [S, H, S], [-S, H, S]], 'ceil');
  poly(v, g, [[-S, 0, -S], [S, 0, -S], [S, 0, S], [-S, 0, S]], 'floor');
  for (i = -S + 1.6; i < S; i += 1.6) { line(v, g, [i, 0, -S], [i, 0, S], 'tile'); line(v, g, [-S, 0, i], [S, 0, i], 'tile'); }
  [0, 1, 2, 3].map(function(k){ return [depthOf(v.cam, [onWall(k, -S, 1), onWall(k, 0, 1), onWall(k, S, 1)]), k]; })
    .sort(function(a, b){ return b[0] - a[0]; }).forEach(function(o){
    w = o[1];
    rect(v, g, w, -S, S, 0, H, w % 2 ? 'wall2' : 'wall');
    rect(v, g, w, -S, S, 0, 0.85, 'wain');
    rect(v, g, w, -S, S, 2.92, 3.18, 'frieze');
    for (t = -S + 0.25; t < S - 0.3; t += 0.6) {   /* key pattern */
      line(v, g, onWall(w, t, 2.97), onWall(w, t, 3.13), 'key');
      line(v, g, onWall(w, t, 3.13), onWall(w, t + 0.36, 3.13), 'key');
      line(v, g, onWall(w, t + 0.36, 3.13), onWall(w, t + 0.36, 3.03), 'key');
    }
    feature(v, g, w);
    line(v, g, onWall(w, -S, 0), onWall(w, -S, H), 'ink');
    line(v, g, onWall(w, -S, 0), onWall(w, S, 0), 'ink');
  });
}

/* ---------- round room with alcoves ---------- */
function archY(a){ var k = a / HALF; return 2.55 + 0.55 * Math.sqrt(Math.max(0, 1 - k * k)); }
function openingPts(yaw){
  var pts = [], a;
  for (a = -HALF; a <= HALF; a += 5.5) pts.push(polar(yaw + a, R, 0));
  for (a = HALF; a >= -HALF; a -= 5.5) pts.push(polar(yaw + a, R, archY(a)));
  return pts;
}
function local(yaw, x, y, z){ var t = rad(yaw); return [x * Math.cos(t) + z * Math.sin(t), y, -x * Math.sin(t) + z * Math.cos(t)]; }
function alcoveInside(v, g, yaw){
  var w = R * Math.sin(rad(HALF)), z = R * Math.cos(rad(HALF)) - 0.02;
  poly(v, g, [local(yaw, -w, 0, z), local(yaw, w, 0, z), local(yaw, w, 0, R2), local(yaw, -w, 0, R2)], 'afloor');
  poly(v, g, [local(yaw, -w, H, z), local(yaw, w, H, z), local(yaw, w, H, R2), local(yaw, -w, H, R2)], 'aside');
  [-w, w].forEach(function(x){ poly(v, g, [local(yaw, x, 0, z), local(yaw, x, 0, R2), local(yaw, x, H, R2), local(yaw, x, H, z)], 'aside'); });
  poly(v, g, [local(yaw, -w, 0, R2), local(yaw, w, 0, R2), local(yaw, w, H, R2), local(yaw, -w, H, R2)], 'aback');
  var i, x;
  for (i = -3; i <= 3; i++) { x = i * w / 3.6; line(v, g, local(yaw, x, 0.9, R2), local(yaw, x, 3.1, R2), 'stripe'); }
  line(v, g, local(yaw, -w, 0.9, R2), local(yaw, w, 0.9, R2), 'ink');
}
function drawRound(v, g, yaws){
  var a, i, n = yaws.length, floor = [], ceil = [], walls = [];
  for (a = 0; a < 360; a += 6) { floor.push(polar(a, R + 0.02, 0)); ceil.push(polar(a, R + 0.02, H)); }
  poly(v, g, ceil, 'ceil');
  poly(v, g, floor, 'floor');
  [1.4, 2.6, 3.8].forEach(function(r){ for (var d = 0; d < 360; d += 10) line(v, g, polar(d, r, 0), polar(d + 10, r, 0), 'tile'); });
  for (a = 0; a < 360; a += 30) line(v, g, polar(a, 0.5, 0), polar(a, R, 0), 'tile');
  yaws.forEach(function(yaw, k){
    /* the alcove is clipped to its arched opening, so the wall around it hides the rest */
    var s = pointStr(v, openingPts(yaw));
    if (!s) return;
    var id = v.uid + '-c' + k, cp = svgEl('clipPath', { id: id }, g);
    svgEl('polygon', { points: s }, cp);
    var grp = svgEl('g', { 'clip-path': 'url(#' + id + ')' }, g);
    alcoveInside(v, grp, yaw);
    v.clips[k] = grp;
  });
  yaws.forEach(function(yaw, k){
    var from = yaw + HALF, to = (k + 1 < n ? yaws[k + 1] : yaws[0] + 360) - HALF, steps = Math.ceil((to - from) / 6), step = (to - from) / steps;
    for (i = 0; i < steps; i++) walls.push({ a: from + i * step, b: from + (i + 1) * step, mid: from + (to - from) / 2 === from + (i + 0.5) * step });
  });
  walls.map(function(s){ return [depthOf(v.cam, [polar(s.a, R, 1), polar(s.b, R, 1)]), s]; })
    .sort(function(x, y){ return y[0] - x[0]; }).forEach(function(o){
    var s = o[1];
    function band(y0, y1, cls){ poly(v, g, [polar(s.a, R, y0), polar(s.b, R, y0), polar(s.b, R, y1), polar(s.a, R, y1)], cls); }
    band(0, H, 'rwall');
    band(0, 0.55, 'rwain');
    band(3.14, H, 'rcap');
    line(v, g, polar(s.a, R, 0.55), polar(s.b, R, 0.55), 'ink');
    line(v, g, polar(s.a, R, 3.14), polar(s.b, R, 3.14), 'ink');
    line(v, g, polar(s.a, R, 0), polar(s.b, R, 0), 'ink');
  });
  yaws.forEach(function(yaw, k){
    var from = yaw + HALF, to = (k + 1 < n ? yaws[k + 1] : yaws[0] + 360) - HALF;
    [from + 3, (from + to) / 2, to - 3].forEach(function(c){    /* columns */
      poly(v, g, [polar(c - 2.2, R - 0.03, 0.2), polar(c + 2.2, R - 0.03, 0.2), polar(c + 2.2, R - 0.03, 2.9), polar(c - 2.2, R - 0.03, 2.9)], 'col');
      poly(v, g, [polar(c - 3.2, R - 0.04, 2.9), polar(c + 3.2, R - 0.04, 2.9), polar(c + 3.2, R - 0.04, 3.1), polar(c - 3.2, R - 0.04, 3.1)], 'colcap');
      poly(v, g, [polar(c - 3.2, R - 0.04, 0), polar(c + 3.2, R - 0.04, 0), polar(c + 3.2, R - 0.04, 0.2), polar(c - 3.2, R - 0.04, 0.2)], 'colcap');
      line(v, g, polar(c, R - 0.05, 0.3), polar(c, R - 0.05, 2.8), 'flute');
    });
    var arch = [], d;
    for (d = -HALF; d <= HALF; d += 5.5) arch.push(polar(yaw + d, R, archY(d)));
    for (d = HALF; d >= -HALF; d -= 5.5) arch.push(polar(yaw + d, R, H));
    poly(v, g, arch, 'lintel');
    for (d = -HALF; d < HALF; d += 5.5) line(v, g, polar(yaw + d, R, archY(d)), polar(yaw + d + 5.5, R, archY(d + 5.5)), 'arch');
    line(v, g, polar(yaw - HALF, R, 0), polar(yaw - HALF, R, archY(-HALF)), 'arch');
    line(v, g, polar(yaw + HALF, R, 0), polar(yaw + HALF, R, archY(HALF)), 'arch');
  });
}

/* ---------- signs ---------- */
function signAt(yaw, D){
  var c = polar(yaw, D, 0), rx = Math.cos(rad(yaw)), rz = -Math.sin(rad(yaw));
  return function(u, y, off){ var o = off || 0; return [c[0] + rx * u - Math.sin(rad(yaw)) * o, y, c[2] + rz * u - Math.cos(rad(yaw)) * o]; };
}
function drawSign(v, g, yaw, D, name, count, faced){
  var at = signAt(yaw, D);
  function quad(u0, u1, y0, y1, cls, off){ poly(v, g, [at(u0, y0, off), at(u1, y0, off), at(u1, y1, off), at(u0, y1, off)], cls); }
  var foot = []; for (var i = 0; i < 16; i++) { var p = at(0.55 * Math.cos(i * Math.PI / 8), 0.01, 0.22 * Math.sin(i * Math.PI / 8)); foot.push(p); }
  poly(v, g, foot, 'foot');
  quad(-0.07, 0.07, 0.01, Y0 + 0.05, 'post');
  quad(-BW, BW, Y0, Y1, faced ? 'board im-room-faced' : 'board');
  quad(-BW + 0.08, BW - 0.08, Y0 + 0.08, Y1 - 0.08, 'inner', 0.01);
  for (i = 0; i < count; i++) {   /* posted slips, six to a row */
    var u = -0.99 + (i % 6) * 0.34, y = Y0 + 0.14 + Math.floor(i / 6) * 0.24;
    quad(u, u + 0.28, y, y + 0.34, 'slip', 0.02);
    line(v, g, at(u + 0.05, y + 0.22, 0.03), at(u + 0.23, y + 0.22, 0.03), 'slipline');
    line(v, g, at(u + 0.05, y + 0.12, 0.03), at(u + 0.23, y + 0.12, 0.03), 'slipline');
  }
  /* lettering, only where it fits on the board and on screen */
  var cs = [at(-BW, Y0), at(BW, Y0), at(BW, Y1), at(-BW, Y1)].map(function(p){ return toCam(v.cam, p); });
  if (cs.some(function(p){ return p[2] < 0.5; })) return;
  var s = cs.map(function(p){ return screen(v, p); });
  var w = Math.abs((s[1][0] + s[2][0]) / 2 - (s[0][0] + s[3][0]) / 2), h = Math.abs((s[0][1] + s[1][1]) / 2 - (s[2][1] + s[3][1]) / 2);
  var mid = screen(v, toCam(v.cam, at(0, Y1, 0)));
  var fs = Math.max(14, Math.min(44, h * 0.23, w * 0.9 / (name.length * 0.54)));
  var half = name.length * 0.27 * fs;
  if (name.length * 0.52 * fs > w * 0.96 || mid[0] - half < 2 || mid[0] + half > v.W - 2) return;
  var top = screen(v, toCam(v.cam, at(0, Y1, 0)));
  var t = svgEl('text', { x: mid[0].toFixed(1), y: (top[1] + h * 0.09 + fs * 0.8).toFixed(1), 'font-size': fs.toFixed(1), 'text-anchor': 'middle', 'class': 'im-room-name' }, g);
  t.textContent = name;
  var fs2 = Math.max(12, Math.min(20, fs * 0.55));
  if (h > 54) {
    var c = svgEl('text', { x: mid[0].toFixed(1), y: (top[1] + h * 0.09 + fs + fs2 * 1.05).toFixed(1), 'font-size': fs2.toFixed(1), 'text-anchor': 'middle', 'class': 'im-room-count' }, g);
    c.textContent = count + ' posted';
  }
}

var uidN = 0;
(window.NB_TYPES = window.NB_TYPES || {}).room = function(holder, id, q, api){
  var n = q.cats.length, items = q.items, N = items.length, noun = q.noun || 'statement';
  var round = q.scene === 'alcoves';
  var yaws = q.cats.map(function(c, k){ return (n === 4 && !round ? -45 : 0) + k * 360 / n; });
  var D = round ? 4.65 : 4.2;
  var uid = 'im-room-' + (++uidN);
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var key = 'room-' + id + '-face';

  function isDone(i){ var a = api.ans(id + '.' + i); return !!(a && a.ok); }
  function nextOpen(){ for (var i = 0; i < N; i++) if (!isDone(i)) return i; return -1; }
  var item = nextOpen();           /* statement in hand; -1 when all are posted */
  var holding = item >= 0;
  var just = -1;                   /* posted this turn: its feedback is in the box under the controls */
  var face = +(api.get(key) || 0) % n;
  var cam = { x: 0, z: 0, yaw: yaws[face] };
  var busy = false, atSign = false;

  /* ---------- DOM ---------- */
  holder.innerHTML = '';
  holder.classList.add('im-room');
  holder.classList.add(round ? 'im-room-round' : 'im-room-square');
  if (q.prompt) div('q-p', holder, 'p').innerHTML = (q.n ? '<span class="qn">' + q.n + '</span>' : '') + q.prompt;
  div('im-room-dir', holder, 'p').textContent = 'Turn to face a sign, then walk to it to post the ' + noun + ' in your hand.';
  var hand = div('im-room-hand', holder);
  var handH = div('im-room-hand-h', hand), handT = div('im-room-hand-t', hand);
  var grid = div('im-room-grid', holder), main = div('im-room-main', grid), side = div('im-room-side', grid);

  var scene = div('im-room-scene', main);
  scene.tabIndex = 0;
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', 'A room with ' + (WORDS[n] || n) + ' signs: ' + q.cats.join(', ') + '. Left and right arrow keys turn. Enter walks to the sign you face.');
  var svg = svgEl('svg', { 'aria-hidden': 'true', focusable: 'false', 'data-ra-skip': '' }, scene);

  var ctl = div('im-room-ctl', main);
  var left = btn('btn im-room-left', ctl, '← Turn left');
  var walk = btn('btn pri im-room-walk', ctl, 'Walk to this sign');
  var right = btn('btn im-room-right', ctl, 'Turn right →');
  var live = div('im-room-live', main, 'p'); live.setAttribute('aria-live', 'polite');
  var fb = div('fb', main); fb.setAttribute('aria-live', 'polite');
  var nextBtn = btn('btn pri im-room-next', main, 'Pick up the next ' + noun);
  var doneLine = div('im-room-done', main, 'p');
  doneLine.textContent = 'All ' + (WORDS[N] || N) + ' ' + noun + 's are posted.';

  var plan = div('im-room-plan', side);
  plan.setAttribute('role', 'group');
  plan.setAttribute('aria-label', 'Floor plan. Choose a sign to turn toward it.');
  var psvg = svgEl('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true', 'data-ra-skip': '' }, plan);
  if (round) {
    svgEl('circle', { cx: 100, cy: 100, r: 78, 'class': 'im-room-proom' }, psvg);
  } else svgEl('rect', { x: 12, y: 12, width: 176, height: 176, 'class': 'im-room-proom' }, psvg);
  var you = svgEl('g', {}, psvg);
  svgEl('path', { d: 'M0 -34 L15 -6 L-15 -6 Z', 'class': 'im-room-pcone' }, you);
  svgEl('circle', { cx: 0, cy: 0, r: 10, 'class': 'im-room-pyou' }, you);
  var youT = svgEl('text', { 'class': 'im-room-youlbl', 'text-anchor': 'middle' }, psvg); youT.textContent = 'You';
  var pbtns = q.cats.map(function(c, k){
    var b = btn('im-room-pbtn', plan, c), r = round ? 39 : n === 4 ? 48 : 38;
    var x = 50 + Math.sin(rad(yaws[k])) * r, y = 50 - Math.cos(rad(yaws[k])) * r;
    b.style.left = x.toFixed(1) + '%'; b.style.top = y.toFixed(1) + '%';
    b.addEventListener('click', function(){ turnTo(k); });
    return b;
  });
  var posted = div('im-room-posted', side);
  var prog = div('im-room-prog', side);
  div('im-room-prog-h', prog).textContent = cap(noun) + 's posted';
  var marks = items.map(function(it, i){ return api.part(div('im-room-mark', prog, 'span'), id + '.' + i); });

  /* ---------- drawing ---------- */
  var v = { uid: uid, cam: cam, W: 0, H: 0, f: 0, hz: 0, clips: [] };
  function draw(){
    var W = scene.clientWidth, Hh = scene.clientHeight;
    if (!W || !Hh) return;
    v.W = W; v.H = Hh; v.f = Math.min(W * 0.72, Hh * 1.2); v.hz = Hh * 0.46; v.clips = [];
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var g = svgEl('g', {}, svg);
    if (round) drawRound(v, g, yaws); else drawSquare(v, g);
    q.cats.map(function(c, k){ return [toCam(cam, polar(yaws[k], D, 0))[2], k]; })
      .sort(function(a, b){ return b[0] - a[0]; }).forEach(function(o){
      var k = o[1], parent = round ? v.clips[k] : g;
      if (parent && o[0] > -1) drawSign(v, parent, yaws[k], D, q.cats[k], postedIn(k).length, k === face);
    });
    var px = 100 + cam.x * 13, py = 100 - cam.z * 13;
    you.setAttribute('transform', 'translate(' + px.toFixed(1) + ' ' + py.toFixed(1) + ') rotate(' + cam.yaw.toFixed(1) + ')');
    youT.setAttribute('x', (px - Math.sin(rad(cam.yaw)) * 23).toFixed(1));   /* the label sits behind the student */
    youT.setAttribute('y', (py + Math.cos(rad(cam.yaw)) * 23 + 4).toFixed(1));
  }
  function postedIn(k){ var out = []; items.forEach(function(it, i){ if (it[1] === k && isDone(i)) out.push(i); }); return out; }

  function paint(){
    var list = postedIn(face);
    handH.textContent = holding ? 'In your hand:' : item < 0 ? 'Your hands are empty.' : 'Posted. Your hands are empty.';
    handT.textContent = holding ? items[item][0] : '';
    hand.classList.toggle('im-room-empty', !holding);
    walk.setAttribute('aria-disabled', !holding || busy ? 'true' : 'false');
    [left, right].concat(pbtns).forEach(function(b){ b.setAttribute('aria-disabled', busy ? 'true' : 'false'); });
    nextBtn.style.display = !holding && item >= 0 ? '' : 'none';
    doneLine.style.display = nextOpen() < 0 ? '' : 'none';
    live.textContent = 'You are facing the ' + q.cats[face] + ' sign. ' + list.length + ' posted here.';
    pbtns.forEach(function(b, k){
      b.classList.toggle('im-room-on', k === face);
      b.setAttribute('aria-pressed', k === face ? 'true' : 'false');
    });
    posted.innerHTML = '';
    div('im-room-posted-h', posted).textContent = 'Posted on ' + q.cats[face] + ': ' + list.length;
    if (list.length) {
      var ul = div('', posted, 'ul');
      list.forEach(function(i){
        var li = div('', ul, 'li');
        div('im-room-st', li).textContent = items[i][0];
        if (i !== just) div('im-room-why', li).innerHTML = items[i][2];
      });
    }
    marks.forEach(function(m, i){
      var d = isDone(i);
      m.textContent = (d ? '✓ ' : '') + (i + 1);
      m.classList.toggle('im-room-ok', d);
      m.setAttribute('aria-label', cap(noun) + ' ' + (i + 1) + (d ? ', posted' : ', not posted'));
    });
    holder.setAttribute('data-item', item);
    holder.setAttribute('data-busy', busy ? '1' : '0');
    draw();
  }

  /* ---------- movement ---------- */
  function tween(to, ms, done){
    var from = { x: cam.x, z: cam.z, yaw: cam.yaw }, start = null, over = false, guard;
    var dy = ((to.yaw - from.yaw) % 360 + 540) % 360 - 180;
    function set(k){ cam.x = from.x + (to.x - from.x) * k; cam.z = from.z + (to.z - from.z) * k; cam.yaw = from.yaw + dy * k; }
    function end(){ if (over) return; over = true; clearTimeout(guard); cam.x = to.x; cam.z = to.z; cam.yaw = to.yaw; draw(); done(); }
    if (still && still.matches) { end(); return; }
    function frame(t){
      if (over) return;
      if (start === null) start = t;
      var k = Math.min(1, (t - start) / ms);
      if (k >= 1) { end(); return; }
      set(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); draw();
      window.requestAnimationFrame(frame);
    }
    guard = setTimeout(end, ms + 250);
    window.requestAnimationFrame(frame);
  }
  function move(to, ms, done){
    busy = true; paint();
    tween(to, ms, function(){ busy = false; if (done) done(); paint(); });
  }
  function turnTo(k){
    if (busy) return;
    face = (k + n) % n; api.set(key, face);
    atSign = false;
    move({ x: 0, z: 0, yaw: yaws[face] }, 550);
  }
  function walkTo(){
    if (busy || !holding) return;
    var spot = polar(yaws[face], D - STOP, 0);
    fb.className = 'fb'; fb.innerHTML = ''; just = -1;
    if (atSign) { cam.x = 0; cam.z = 0; atSign = false; }
    move({ x: spot[0], z: spot[2], yaw: yaws[face] }, 650, arrive);
  }
  function arrive(){
    var it = items[item], ok = it[1] === face, qid = id + '.' + item;
    var hadFocus = holder.contains(document.activeElement) && document.activeElement !== scene;
    atSign = true;
    api.record(qid, ok, q.cats[face]);
    if (ok) {
      just = item; holding = false;
      api.say(fb, 'ok', it[2]);
      if (nextOpen() < 0) item = -1;
      else setTimeout(function(){ if (hadFocus) nextBtn.focus({ preventScroll: true }); }, 0);
    } else {
      api.say(fb, 'no', it[3] || 'Not this sign.');
      busy = true;
      setTimeout(function(){
        atSign = false;
        move({ x: 0, z: 0, yaw: yaws[face] }, 500);
      }, still && still.matches ? 300 : 700);
    }
  }
  function pickUp(){
    if (busy || holding || item < 0) return;
    item = nextOpen(); holding = item >= 0; just = -1;
    fb.className = 'fb'; fb.innerHTML = '';
    var had = document.activeElement === nextBtn;
    atSign = false;
    move({ x: 0, z: 0, yaw: yaws[face] }, 500);
    if (had) walk.focus({ preventScroll: true });
  }

  left.addEventListener('click', function(){ turnTo(face - 1); });
  right.addEventListener('click', function(){ turnTo(face + 1); });
  walk.addEventListener('click', walkTo);
  nextBtn.addEventListener('click', pickUp);
  scene.addEventListener('keydown', function(e){
    if (e.key === 'ArrowLeft') { e.preventDefault(); turnTo(face - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); turnTo(face + 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (holding) walkTo(); else pickUp(); }
  });

  paint();
  /* the sheet is hidden at load: draw when it gets a size, and again on every resize */
  if (window.ResizeObserver) new ResizeObserver(function(){ draw(); }).observe(scene);
  else { window.addEventListener('resize', draw); document.addEventListener('click', function(){ setTimeout(draw, 30); }); }
};
})();
