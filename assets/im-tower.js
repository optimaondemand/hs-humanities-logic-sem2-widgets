/* im-tower: build an argument as a tower of blocks, then pull one out and see which statements lose support.
   Q entry: prompt, cats, items (as for sort) plus:
     dir      one or two sentences of directions
     tiers    three tier names, same order as cats (ground, middle, top)
     short    short block labels, one per item (used on narrow screens)
     layout   tiers from top to bottom; each is a list of rows; each row a list of item indexes (null = empty place)
     supports [a, b] means item a supports item b
     tests    [{ pull:item, lose:[items], fb }]
     close    line shown after the last test
   Parts: id.0 ... id.(n-1) for the blocks, id.t0 ... for the tests. */
(function(){
var TYPES = window.NB_TYPES = window.NB_TYPES || {};
var NS = 'http://www.w3.org/2000/svg';
var HINT = 'Follow the support lines upward from the block you pulled.';

TYPES.tower = function(holder, id, q, api){
  var n = q.items.length, tests = q.tests || [];
  var VIEWKEY = 'tower.' + id + '.view';
  function done(qid){ var a = api.ans(qid); return !!(a && a.ok); }
  function placed(i){ return done(id + '.' + i); }
  function firstUnplaced(){ for (var i = 0; i < n; i++) if (!placed(i)) return i; return -1; }
  function firstOpenTest(){ for (var k = 0; k < tests.length; k++) if (!done(id + '.t' + k)) return k; return -1; }
  function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = 'im-tower-' + cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html){ var b = el('button', cls, html); b.type = 'button'; return b; }
  function focus(e){ if (e && e.focus) e.focus({ preventScroll:true }); }
  function bare(t){ return String(t).replace(/\.$/, ''); }

  var view = api.get(VIEWKEY); if (view == null || !tests[view] || !done(id + '.t' + view)) view = -1;
  var ticks = {};

  holder.innerHTML = '';
  holder.appendChild(el('p', 'dir', api.esc(q.dir || q.prompt)));
  var panel = el('div', 'panel');  holder.appendChild(panel);
  var cols = el('div', 'cols'); holder.appendChild(cols);
  var live = el('div', 'sr'); live.setAttribute('aria-live', 'polite');

  /* scene */
  var scene = el('div', 'scene'); scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', 'Argument tower with three tiers: ' + q.tiers.join('. ') + '.');
  var stack = el('div', 'stack'); scene.appendChild(stack); cols.appendChild(scene);
  var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'im-tower-lines'); svg.setAttribute('aria-hidden', 'true'); stack.appendChild(svg);
  var blocks = [];
  q.layout.forEach(function(rows, t){
    var level = q.layout.length - 1 - t;
    var tier = el('div', 'tier'); var deck = el('div', 'deck'); tier.appendChild(deck);
    rows.forEach(function(r){
      var row = el('div', 'row' + (r.length === 1 ? ' im-tower-one' : ''));
      r.forEach(function(i){
        var slot = el('div', 'slot');
        if (i != null) {
          var b = el('div', 'block', '<span class="im-tower-full">' + api.esc(q.items[i][0]) + '</span><span class="im-tower-short">' + api.esc(q.short[i]) + '</span><span class="im-tower-mark"></span>');
          b.setAttribute('data-block', i); slot.appendChild(b); blocks[i] = b;
        }
        row.appendChild(slot);
      });
      deck.appendChild(row);
    });
    tier.appendChild(el('div', 'edge', api.esc(q.tiers[level])));
    stack.appendChild(tier);
  });

  /* written record beside (or under) the tower; these rows are the parts the engine counts */
  var side = el('div', 'side'); cols.appendChild(side);
  var listH = el('h5', 'h', 'Placed blocks'); side.appendChild(listH);
  var list = el('ul', 'list'); side.appendChild(list);
  var rows = q.items.map(function(it, i){
    var li = el('li', 'item', '<p class="im-tower-st">' + api.esc(it[0]) + '</p><p class="im-tower-where">' + api.esc(q.tiers[it[1]]) + '</p><div class="fb"></div>');
    api.part(li, id + '.' + i); list.appendChild(li); return li;
  });
  var testH = el('h5', 'h', 'Finished tests'); side.appendChild(testH);
  var tlist = el('ul', 'list'); side.appendChild(tlist);
  var trows = tests.map(function(t, k){
    var li = el('li', 'item', '<p class="im-tower-where">Pulled out: ' + api.esc(q.items[t.pull][0]) + '</p><div class="fb"></div>');
    api.part(li, id + '.t' + k); tlist.appendChild(li); return li;
  });
  holder.appendChild(live);

  function paintList(){
    var any = false, anyT = false;
    rows.forEach(function(li, i){ var d = placed(i); li.style.display = d ? '' : 'none'; if (d) { any = true; api.say(li.querySelector('.fb'), 'ok', q.items[i][2]); } });
    trows.forEach(function(li, k){ var d = done(id + '.t' + k); li.style.display = d ? '' : 'none'; if (d) { anyT = true; api.say(li.querySelector('.fb'), 'ok', tests[k].fb); } });
    listH.style.display = any ? '' : 'none'; testH.style.display = anyT ? '' : 'none';
  }

  /* which blocks are pulled, left with nothing, or left with less */
  function state(){
    var s = {};
    if (view < 0) return s;
    var t = tests[view]; s[t.pull] = 'pulled';
    t.lose.forEach(function(i){
      var left = q.supports.filter(function(p){ return p[1] === i && p[0] !== t.pull; }).length;
      s[i] = left ? 'less' : 'none';
    });
    return s;
  }
  var MARK = { pulled:'pulled out', none:'no support left', less:'less support' };
  function paintTower(animate){
    var s = state();
    blocks.forEach(function(b, i){
      b.className = 'im-tower-block' + (placed(i) ? ' im-tower-on' : '') + (s[i] ? ' im-tower-is-' + s[i] : '') + (animate === i ? ' im-tower-move' : '');
      b.querySelector('.im-tower-mark').textContent = s[i] ? MARK[s[i]] : '';
    });
    draw();
  }
  function draw(){
    var box = stack.getBoundingClientRect();
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!box.width || firstUnplaced() >= 0) return;
    var s = state();
    /* measured from the slot (never moved) and the block's layout size, so a block still dropping in does not shift its lines */
    function rect(i){ var r = blocks[i].parentNode.getBoundingClientRect(), w = blocks[i].offsetWidth, bt = r.bottom - box.top;
      return { t:bt - blocks[i].offsetHeight, b:bt, c:r.left - box.left + w / 2, w:w }; }
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    function add(tag, at){ var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); svg.appendChild(e); }
    q.supports.forEach(function(p){
      if (s[p[0]] === 'pulled') return;
      var a = rect(p[0]), z = rect(p[1]);
      var x2 = Math.max(z.c - z.w / 2 + 14, Math.min(z.c + z.w / 2 - 14, a.c)), x1 = a.c, y1 = a.t - 8, y2 = z.b + 2;
      var ang = Math.atan2(y2 - y1, x2 - x1), L = 10, W = 0.45;
      var weak = s[p[0]] === 'none' || s[p[0]] === 'less';
      add('line', { x1:x1, y1:y1, x2:x2 - 6 * Math.cos(ang), y2:y2 - 6 * Math.sin(ang), 'class':weak ? 'im-tower-ln im-tower-weak' : 'im-tower-ln', 'data-from':p[0], 'data-to':p[1] });
      add('path', { d:'M' + x2 + ' ' + y2 + ' L' + (x2 - L * Math.cos(ang - W)) + ' ' + (y2 - L * Math.sin(ang - W)) + ' L' + (x2 - L * Math.cos(ang + W)) + ' ' + (y2 - L * Math.sin(ang + W)) + ' Z', 'class':'im-tower-head' });
    });
  }

  /* building */
  function hand(i){
    panel.innerHTML = '';
    var card = el('div', 'hand', '<span class="im-tower-k">Block in hand · ' + (i + 1) + ' of ' + n + '</span><p class="im-tower-st">' + api.esc(q.items[i][0]) + '</p>');
    panel.appendChild(card);
    var box = el('div', 'tiers'); panel.appendChild(box);
    var fb = document.createElement('div'); fb.className = 'fb'; panel.appendChild(fb);
    q.tiers.forEach(function(name, level){
      var b = btn('tierbtn', api.esc(name)); b.setAttribute('data-tier', level); box.appendChild(b);
      b.addEventListener('click', function(){
        if (placed(i)) return;
        var ok = level === q.items[i][1];
        api.record(id + '.' + i, ok, name);
        if (!ok) {
          api.say(fb, 'no', q.items[i][3]);
          card.classList.remove('im-tower-back'); void card.offsetWidth; card.classList.add('im-tower-back');
          live.textContent = 'The block is back in your hand.';
          return;
        }
        [].forEach.call(box.children, function(x){ x.disabled = true; });
        paintList(); paintTower(i);
        live.textContent = 'Block placed. ' + name + '.';
        if (firstUnplaced() < 0) {
          live.textContent += ' All five blocks are placed. Support lines are shown.';
          test(firstOpenTest(), api.esc(q.items[i][2]));
          return;
        }
        api.say(fb, 'ok', q.items[i][2]);
        var nx = btn('next', 'Next block'); nx.className += ' btn pri'; panel.appendChild(nx);
        nx.addEventListener('click', function(){ hand(firstUnplaced()); focus(panel.querySelector('[data-tier]')); });
        focus(nx);
      });
    });
  }

  /* testing */
  function test(k, lead){
    panel.innerHTML = '';
    if (lead) { var f0 = document.createElement('div'); f0.className = 'fb ok'; f0.innerHTML = lead; panel.appendChild(f0); }
    if (view >= 0) { after(view); return; }
    if (k < 0) { finished(); return; }
    var t = tests[k]; ticks = {};
    panel.appendChild(el('div', 'hand', '<span class="im-tower-k">Test ' + (k + 1) + ' of ' + tests.length + '</span><p class="im-tower-st">Pull out: ' + api.esc(q.items[t.pull][0]) + '</p>'));
    var ask = el('p', 'ask', 'Which statements lose some or all of their support? Tick them, then pull the block.');
    ask.id = 'im-tower-ask-' + id; panel.appendChild(ask);
    var box = el('div', 'ticks'); box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', ask.id); panel.appendChild(box);
    var fb = document.createElement('div'); fb.className = 'fb';
    q.items.forEach(function(it, i){
      if (i === t.pull) return;
      var b = btn('tick', '<i aria-hidden="true"></i><span>' + api.esc(it[0]) + '</span>');
      b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', 'false'); b.setAttribute('data-pick', i); box.appendChild(b);
      b.addEventListener('click', function(){ ticks[i] = !ticks[i]; b.setAttribute('aria-checked', ticks[i] ? 'true' : 'false'); fb.className = 'fb'; });
    });
    var go = btn('pull', 'Pull the block'); go.className += ' btn pri'; panel.appendChild(go); panel.appendChild(fb);
    go.addEventListener('click', function(){
      var picked = q.items.map(function(x, i){ return i; }).filter(function(i){ return ticks[i]; });
      if (!picked.length) { api.say(fb, 'no', 'Tick at least one statement first.'); return; }
      var ok = picked.join() === t.lose.slice().sort().join();
      api.record(id + '.t' + k, ok, picked.join());
      if (!ok) { api.say(fb, 'no', HINT); return; }
      view = k; api.set(VIEWKEY, k);
      paintList(); paintTower(t.pull);
      live.textContent = 'Block pulled out. ' + t.lose.map(function(i){ return bare(q.items[i][0]) + ': ' + MARK[state()[i]]; }).join('. ') + '.';
      panel.innerHTML = ''; after(k); focus(panel.querySelector('button'));
      if (scene.scrollIntoView) scene.scrollIntoView({ block:'nearest' });
    });
  }
  function after(k){
    var t = tests[k];
    panel.appendChild(el('div', 'hand', '<span class="im-tower-k">Test ' + (k + 1) + ' of ' + tests.length + '</span><p class="im-tower-st">Pulled out: ' + api.esc(q.items[t.pull][0]) + '</p>'));
    var f = document.createElement('div'); f.className = 'fb ok'; f.innerHTML = t.fb; panel.appendChild(f);
    if (firstOpenTest() < 0) panel.appendChild(el('p', 'close', api.esc(q.close)));
    var b = btn('restore', firstOpenTest() < 0 ? 'Put the block back' : 'Put the block back and go to the next test'); b.className += ' btn'; panel.appendChild(b);
    b.addEventListener('click', function(){
      var was = view; view = -1; api.set(VIEWKEY, -1); paintTower(tests[was].pull);
      live.textContent = 'The block is back. The tower is whole.';
      test(firstOpenTest()); focus(panel.querySelector('button'));
    });
  }
  function finished(){
    panel.appendChild(el('p', 'close', api.esc(q.close)));
  }

  paintList(); paintTower();
  if (firstUnplaced() >= 0) hand(firstUnplaced()); else test(firstOpenTest());
  if (window.ResizeObserver) { var ro = new ResizeObserver(function(){ draw(); }); ro.observe(stack); blocks.forEach(function(b){ ro.observe(b); }); }
  else { window.addEventListener('resize', draw); document.addEventListener('click', function(){ setTimeout(draw, 50); }); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
};
})();
