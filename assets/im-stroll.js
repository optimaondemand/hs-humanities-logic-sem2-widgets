/* stroll: a first-person walk with one stop per item. q.scene = 'hall' | 'street'.
   q.items as in sort: [text, catIndex, feedbackRight, hintWrong]. Street only: q.ads = [[brand, art], ...]. */
(function(){
var NS = 'http://www.w3.org/2000/svg';
var GAP = 6, NEAR = 3, EYE = 1.6, MS = 650;   /* metres between stops, viewing distance, eye height, walk time */

var ART = {
  card: '<rect x="6" y="14" width="68" height="44" rx="5" class="a1"/><rect x="6" y="23" width="68" height="9" class="a2"/><rect x="14" y="40" width="14" height="10" rx="2" class="a3"/><rect x="34" y="46" width="32" height="4" class="a3"/>',
  phone: '<rect x="22" y="4" width="36" height="64" rx="6" class="a1"/><rect x="26" y="11" width="28" height="48" class="a3"/><path d="M36 19h8v17h7L40 48 29 36h7z" class="a2"/>',
  bottle: '<rect x="33" y="3" width="14" height="9" class="a2"/><path d="M32 12h16v8l8 10v36a3 3 0 0 1-3 3H27a3 3 0 0 1-3-3V30l8-10z" class="a1"/><circle cx="40" cy="48" r="11" class="a3"/><circle cx="40" cy="48" r="7" class="a2"/>',
  shoe: '<path d="M8 24h18l10 14 24 6q14 3 14 12H8z" class="a1"/><rect x="6" y="56" width="70" height="8" rx="4" class="a2"/><path d="M30 34l9-5M36 40l9-5M43 43l8-4" class="a4"/>'
};

function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function f(n){ return Math.round(n * 10) / 10; }

(window.NB_TYPES = window.NB_TYPES || {}).stroll = function(holder, id, q, api){
  var street = q.scene === 'street', n = q.items.length;
  var place = street ? 'street' : 'hall', who = street ? 'billboard' : 'speaker';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function done(i){ var a = api.ans(id + '.' + i); return !!(a && a.ok); }
  function frontier(){ for (var i = 0; i < n; i++) if (!done(i)) return i; return n - 1; }
  var cur = frontier(), cam = cur * GAP - NEAR, raf = 0, timer = 0, walking = false;

  holder.innerHTML = q.prompt ? '<p class="q-p">' + (q.n ? '<span class="qn">' + q.n + '</span>' : '') + q.prompt + '</p>' : '';
  var root = el('div', 'im-stroll-root im-stroll-' + place);
  holder.appendChild(root);
  root.appendChild(el('p', 'im-stroll-how', 'Read the ' + (street ? 'advertisement' : 'speaker’s line') + ' at each stop and choose an answer. Then walk on.'));
  var where = el('p', 'im-stroll-where'); where.setAttribute('aria-live', 'polite'); root.appendChild(where);
  var line = el('ol', 'im-stroll-line'); line.setAttribute('aria-label', 'Stops'); root.appendChild(line);

  var scene = el('div', 'im-stroll-scene'); scene.tabIndex = 0; scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', (street ? 'A street with ' + n + ' billboards.' : 'The centre aisle of a town meeting hall with ' + n + ' speakers.') + ' Press the up arrow, right arrow or Enter to walk on.');
  var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'im-stroll-svg'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  scene.appendChild(svg);
  var signs = q.items.map(function(it, i){
    var s;
    if (street) {
      var ad = (q.ads && q.ads[i]) || ['', 'card'];
      s = el('div', 'im-stroll-board im-stroll-ad' + (i % 4),
        (ad[0] ? '<div class="im-stroll-brand">' + api.esc(ad[0]) + '</div>' : '') +
        '<div class="im-stroll-adbody"><svg class="im-stroll-art" viewBox="0 0 80 72" aria-hidden="true">' + (ART[ad[1]] || '') + '</svg>' +
        '<p class="im-stroll-copy">' + it[0] + '</p></div>');
    } else {
      s = el('div', 'im-stroll-speech ' + (i % 2 ? 'im-stroll-right' : 'im-stroll-left'),
        '<div class="im-stroll-name">Speaker ' + (i + 1) + '</div><p class="im-stroll-copy">' + it[0] + '</p>');
    }
    scene.appendChild(s); return s;
  });
  var gap = el('div', 'im-stroll-ground'); scene.appendChild(gap);
  root.appendChild(scene);

  var parts = q.items.map(function(it, i){
    var qid = id + '.' + i, part = api.part(el('div', 'im-stroll-ans'), qid);
    var box = el('div', 'opts row'), fb = el('div', 'fb');
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Answers for stop ' + (i + 1));
    q.cats.forEach(function(c, k){
      var b = el('button', 'opt', c); b.type = 'button';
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
    function lock(){ [].forEach.call(box.children, function(x, k){ x.disabled = true; if (k === it[1]) x.classList.add('ok'); }); }
    part.appendChild(box); part.appendChild(fb); root.appendChild(part);
    if (done(i)) { lock(); api.say(fb, 'ok', it[2]); }
    return part;
  });

  var nav = el('div', 'im-stroll-nav');
  function button(cls, text, fn){ var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); nav.appendChild(b); return b; }
  var backBtn = button('btn im-stroll-back', 'Look back', function(){ go(cur - 1); });
  var walkBtn = button('btn pri im-stroll-walk', 'Walk to the next ' + who, function(){ if (canWalk()) go(cur + 1); });
  var aheadBtn = button('btn im-stroll-ahead', 'Look ahead', function(){ if (cur < frontier()) go(cur + 1); });
  root.appendChild(nav);
  var end = el('p', 'im-stroll-end', 'You have reached the end of the ' + place + '.'); root.appendChild(end);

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
    where.textContent = 'Stop ' + (cur + 1) + ' of ' + n;
    line.innerHTML = '';
    for (i = 0; i < n; i++) {
      var li = el('li', (done(i) ? 'im-stroll-isdone' : '') + (i === cur ? ' im-stroll-ishere' : ''),
        '<b>Stop ' + (i + 1) + '</b><span>' + (done(i) ? (i === cur ? 'done, here' : 'done') : i === cur ? 'here' : 'ahead') + '</span>');
      if (i === cur) li.setAttribute('aria-current', 'step');
      line.appendChild(li);
    }
  }
  function showOnly(){
    signs.forEach(function(s, i){ s.hidden = i !== cur; });
    parts.forEach(function(p, i){ p.hidden = i !== cur; });
  }
  function arrive(){
    walking = false; cancelAnimationFrame(raf); clearTimeout(timer);
    cam = cur * GAP - NEAR; root.classList.remove('im-stroll-walking');
    controls(); draw();
  }
  function go(i){
    if (walking || i < 0 || i > n - 1 || i === cur) return;
    var from = cam, to = i * GAP - NEAR, had = document.activeElement, t0 = null;
    cur = i; showOnly();
    if (reduce && reduce.matches) arrive();
    else {
      walking = true; root.classList.add('im-stroll-walking'); controls(); draw();
      var step = function(t){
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

  /* ---------- drawing: everything is projected from metres to the scene's own pixels ---------- */
  function draw(){
    var W = scene.clientWidth, H = scene.clientHeight;
    if (!W || !H) return;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var sign = signs[cur], cx = W / 2, floor = H - 8, hy, s0, box;
    if (street) {
      box = { x:sign.offsetLeft, y:sign.offsetTop, w:sign.offsetWidth, h:sign.offsetHeight };
      hy = box.y + box.h + 70;              /* billboards stand above eye level, so the street shows under them */
    } else hy = sign.offsetTop + sign.offsetHeight + 24;
    s0 = (floor - hy) / EYE;
    var F = s0 * NEAR, out = [];
    function P(x, y, z){ var s = F / (z - cam); return [cx + x * s, hy + (EYE - y) * s]; }
    function poly(cls, pts){ out.push('<polygon class="' + cls + '" points="' + pts.map(function(p){ return f(p[0]) + ',' + f(p[1]); }).join(' ') + '"/>'); }
    function lineTo(cls, a, b){ out.push('<line class="' + cls + '" x1="' + f(a[0]) + '" y1="' + f(a[1]) + '" x2="' + f(b[0]) + '" y2="' + f(b[1]) + '"/>'); }
    /* a flat strip on the floor, and a flat panel on a side wall */
    function flat(cls, x1, x2, z1, z2, y){ y = y || 0; z1 = Math.max(z1, cam + .5); if (z2 <= z1) return; poly(cls, [P(x1,y,z1), P(x2,y,z1), P(x2,y,z2), P(x1,y,z2)]); }
    function side(cls, x, y1, y2, z1, z2){ z1 = Math.max(z1, cam + .5); if (z2 <= z1) return; poly(cls, [P(x,y1,z1), P(x,y2,z1), P(x,y2,z2), P(x,y1,z2)]); }
    function front(cls, x1, x2, y1, y2, z){ if (z - cam < .6) return; poly(cls, [P(x1,y1,z), P(x2,y1,z), P(x2,y2,z), P(x1,y2,z)]); }
    var zEnd = (n - 1) * GAP + 9, zMin = -NEAR - 1, z, i, k;
    out.push('<rect class="s-sky" x="0" y="0" width="' + W + '" height="' + H + '"/>');
    if (!street) {
      var HW = Math.max(3.4, W * .46 / s0), CEIL = 4;
      flat('s-floor', -HW, HW, zMin, zEnd);
      flat('s-ceil', -HW, HW, zMin, zEnd, CEIL);
      [-1, 1].forEach(function(d){
        side('s-wall', d * HW, 0, CEIL, zMin, zEnd);
        side('s-dado', d * HW, 0, 1.1, zMin, zEnd);
        for (z = zEnd - 2.6; z > zMin; z -= 3) side('s-window', d * HW, 1.5, 3.1, z, z + 1.5);
      });
      front('s-wall', -HW, HW, 0, CEIL, zEnd);
      front('s-door', -.9, .9, 0, 2.6, zEnd);
      lineTo('s-rule', P(0, 0, zEnd), P(0, 2.6, zEnd));
      for (z = zEnd; z > cam + .6; z -= 2) { lineTo('s-beam', P(-HW, CEIL, z), P(HW, CEIL, z)); }
      var aisle = Math.min(1.5, W * .34 / s0), sx = aisle * .78;
      flat('s-aisle', -aisle * .5, aisle * .5, zMin, zEnd);
      for (z = zEnd; z > cam + .6; z -= 1) lineTo('s-rule', P(-aisle * .5, 0, z), P(aisle * .5, 0, z));
      /* far to near: benches and speakers together */
      var things = [];
      for (z = zEnd - 1.3; z > cam + 1; z -= 1.5) things.push([z, 'bench']);
      for (i = 0; i < n; i++) if (i * GAP - cam > 1) things.push([i * GAP, 'speaker', i]);
      things.sort(function(a, b){ return b[0] - a[0]; });
      things.forEach(function(t){
        var z = t[0];
        if (t[1] === 'bench') {
          [-1, 1].forEach(function(d){
            var a = d * (aisle + .55), b = d * HW;
            front('s-bench', a, b, .35, .95, z); front('s-seat', a, b, .35, .48, z - .05);
            lineTo('s-leg', P(a, 0, z), P(a, .95, z));
          });
          return;
        }
        var i = t[2], x = (i % 2 ? 1 : -1) * sx, s = F / (z - cam), c = P(x, 0, z);
        out.push('<g transform="translate(' + f(c[0]) + ',' + f(c[1]) + ') scale(' + f(s / 100) + ')">' +
          '<ellipse class="s-shadow" cx="0" cy="0" rx="52" ry="7"/>' +
          '<path class="' + (i % 2 ? 's-coat2' : 's-coat1') + '" d="M-30 -88V-127Q-30 -145 -12 -145H12Q30 -145 30 -127V-88Z"/>' +
          '<circle class="s-head" cx="0" cy="-159" r="13"/>' +
          '<path class="s-lectern" d="M-24 0L-20 -96H20L24 0Z"/><path class="s-lectop" d="M-35 -108H35L31 -95H-31Z"/>' +
          '<rect class="s-plate" x="-10" y="-72" width="20" height="26"/></g>');
      });
    } else {
      var road = 2.4, edge = Math.max(4.4, W * .47 / s0);
      flat('s-walk', -edge, edge, zMin, zEnd + 20);
      flat('s-road', -road, road, zMin, zEnd + 20);
      for (z = zEnd + 18; z > zMin; z -= 2) flat('s-dash', -.08, .08, z, z + 1);
      for (z = zEnd + 16; z > zMin; z -= 3) {
        k = Math.abs(Math.round(z / 3)) % 3;
        [-1, 1].forEach(function(d){
          var x = d * edge, h = 3 + ((k + (d > 0 ? 1 : 0)) % 3) * .9;
          front('s-gable', x, x + d * 6, 0, h, z);
          side('s-house' + ((k + (d > 0 ? 2 : 0)) % 3), x, 0, h, z, z + 2.9);
          side('s-door', x, 0, 1.5, z + 1.1, z + 1.8);
          side('s-window', x, 1.9, 2.7, z + .4, z + 1.1);
          side('s-window', x, 1.9, 2.7, z + 1.8, z + 2.5);
        });
      }
      /* billboards, far to near. At the stop, a board projects onto the HTML board's own rectangle. */
      for (i = n - 1; i >= 0; i--) {
        var dist = i * GAP - cam;
        if (dist < .9 || (i === cur && !walking)) continue;
        var r = NEAR / dist, dir = i % 2 ? -1 : 1, slide = dist > NEAR ? Math.min(1, (dist - NEAR) / GAP) * W * .4 : (r - 1) * W * .7;
        var X = cx + (box.x - cx) * r + dir * slide, Y = hy + (box.y - hy) * r, bw = box.w * r, bh = box.h * r, foot = hy + EYE * s0 * r;
        [.2, .8].forEach(function(p){ out.push('<rect class="s-post" x="' + f(X + bw * p - 5 * r) + '" y="' + f(Y + bh - 1) + '" width="' + f(10 * r) + '" height="' + f(Math.max(0, foot - Y - bh)) + '"/>'); });
        out.push('<g transform="translate(' + f(X) + ',' + f(Y) + ') scale(' + f(r * 1000) / 1000 + ')"><rect class="s-face' + (i % 4) + '" width="' + box.w + '" height="' + box.h + '"/>' +
          '<rect class="s-bar" x="' + f(box.w * .34) + '" y="' + f(box.h * .3) + '" width="' + f(box.w * .56) + '" height="' + f(box.h * .11) + '"/>' +
          '<rect class="s-bar" x="' + f(box.w * .34) + '" y="' + f(box.h * .55) + '" width="' + f(box.w * .42) + '" height="' + f(box.h * .11) + '"/>' +
          '<circle class="s-dot" cx="' + f(box.w * .17) + '" cy="' + f(box.h * .5) + '" r="' + f(Math.min(box.w * .11, box.h * .26)) + '"/></g>');
      }
      if (!walking) [.2, .8].forEach(function(p){ out.push('<rect class="s-post" x="' + f(box.x + box.w * p - 5) + '" y="' + f(box.y + box.h - 1) + '" width="10" height="' + f(Math.max(0, floor - box.y - box.h)) + '"/>'); });
    }
    svg.innerHTML = out.join('');
  }

  showOnly(); controls(); draw();
  if (window.ResizeObserver) new ResizeObserver(function(){ draw(); }).observe(scene);
  else window.addEventListener('resize', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
};
})();
