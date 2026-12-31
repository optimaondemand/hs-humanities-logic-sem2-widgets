/* Season simulator: test a cause, then name the fallacy. Type 'cause'.
   Parts: id.s0 to id.s2 (simulator steps), id.0 to id.(n-1) (arguments, same ids as the old sort).
   Model (fixed, no chance): wins = 8 - 2 x injured starters - 2 if tougher opponents, never below 0.
   The coach setting is never read by the model. */
(window.NB_TYPES = window.NB_TYPES || {}).cause = function(holder, id, q, api){
  var P = 'im-cause-';
  var ORDER = [0, 4, 8, 2, 6, 1, 9, 3, 7, 5];   /* which games turn into wins, first to last */
  var START = { c: 'new', i: 3, s: 'tough' };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var key = 'cause.' + id;
  var saved = api.get(key) || {};
  var state = { log: saved.log || [], last: saved.last || null, seen: !!saved.seen };
  var set = copy(state.last || START);
  var busy = false;

  function copy(o){ return { c: o.c, i: o.i, s: o.s }; }
  function keep(){ api.set(key, state); }
  function wins(o){ return Math.max(0, 8 - 2 * o.i - (o.s === 'tough' ? 2 : 0)); }
  function done(qid){ var a = api.ans(qid); return !!(a && a.ok); }
  function record(w){ return w + (w === 1 ? ' win, ' : ' wins, ') + (10 - w) + (10 - w === 1 ? ' loss' : ' losses'); }
  function coach(o){ return o.c === 'new' ? 'new coach' : 'previous coach'; }
  function sched(o){ return o.s === 'tough' ? 'tougher opponents' : 'usual opponents'; }
  function hurt(o){ return o.i + ' injured starter' + (o.i === 1 ? '' : 's'); }
  function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function btn(cls, label){ var b = el('button', cls, api.esc(label)); b.type = 'button'; return b; }

  holder.innerHTML = '';
  holder.appendChild(el('p', P + 'dir', 'Change the settings and play the season to see what changes the record. Then name the fallacy in each argument.'));

  /* scene */
  var scene = el('div', P + 'scene');
  scene.setAttribute('role', 'group');
  scene.setAttribute('aria-label', 'Season simulator: scoreboard, ten games, and three settings');
  holder.appendChild(scene);
  scene.appendChild(el('p', P + 'last', '<b>Last year, previous coach:</b> 8 wins, 2 losses (0 injured starters, usual opponents).'));
  var board = el('div', P + 'board',
    '<div class="' + P + 'bh">This season</div>' +
    '<div class="' + P + 'nums"><div><b class="' + P + 'w">–</b><span>Wins</span></div><div><b class="' + P + 'l">–</b><span>Losses</span></div></div>' +
    '<div class="' + P + 'rec"></div>');
  scene.appendChild(board);
  var strip = el('ol', P + 'games'), games = [], g, li;
  strip.setAttribute('aria-label', 'Ten games');
  for (g = 0; g < 10; g++) {
    li = el('li', P + 'game', '<small>' + (g + 1) + '</small><b></b>');
    strip.appendChild(li); games.push(li);
  }
  scene.appendChild(strip);

  var panel = el('div', P + 'panel'), setBtns = [];
  scene.appendChild(panel);
  function group(name, field, choices){
    var box = el('div', P + 'set');
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', name);
    box.appendChild(el('div', P + 'sl', name));
    var row = el('div', P + 'seg' + (choices.length > 2 ? ' ' + P + 'four' : ''));
    choices.forEach(function(c){
      var b = btn(P + 'choice', c[1]);
      b.setAttribute('data-set', field); b.setAttribute('data-val', c[0]);
      if (field === 'i') b.setAttribute('aria-label', c[1] + ' injured starter' + (c[0] === 1 ? '' : 's'));
      b.addEventListener('click', function(){
        if (busy || set[field] === c[0]) return;
        set[field] = c[0]; paintSettings(); clearBoard();
        live.textContent = name + ': ' + c[1] + '. This season has not been played with these settings.';
      });
      row.appendChild(b); setBtns.push(b);
    });
    box.appendChild(row); panel.appendChild(box);
  }
  group('Coach', 'c', [['prev', 'Previous coach'], ['new', 'New coach']]);
  group('Injured starters', 'i', [[0, '0'], [1, '1'], [2, '2'], [3, '3']]);
  group('Schedule', 's', [['usual', 'Usual opponents'], ['tough', 'Tougher opponents']]);
  var play = btn('btn pri ' + P + 'play', 'Play the season');
  scene.appendChild(play);
  var logBox = el('div', P + 'log');
  scene.appendChild(logBox);
  var live = el('p', P + 'live'); live.setAttribute('aria-live', 'polite'); live.setAttribute('data-ra-skip', '');
  scene.appendChild(live);
  holder.appendChild(el('p', P + 'model', 'This is a model season with made-up numbers. In it, results depend on injuries and the schedule.'));

  function paintSettings(){
    setBtns.forEach(function(b){ b.setAttribute('aria-pressed', String(set[b.getAttribute('data-set')]) === b.getAttribute('data-val') ? 'true' : 'false'); });
  }
  function clearBoard(){
    games.forEach(function(x){ x.className = P + 'game'; x.lastChild.textContent = ''; x.removeAttribute('aria-label'); });
    board.querySelector('.' + P + 'w').textContent = '–';
    board.querySelector('.' + P + 'l').textContent = '–';
    board.querySelector('.' + P + 'rec').textContent = 'Not played with these settings yet.';
  }
  function fill(g, won){
    var x = games[g]; x.className = P + 'game ' + P + (won ? 'won' : 'lost'); x.lastChild.textContent = won ? 'W' : 'L';
    x.setAttribute('aria-label', 'Game ' + (g + 1) + ': ' + (won ? 'win' : 'loss'));
  }
  function total(w){
    board.querySelector('.' + P + 'w').textContent = w;
    board.querySelector('.' + P + 'l').textContent = 10 - w;
    board.querySelector('.' + P + 'rec').textContent = record(w);
  }
  function paintLog(){
    logBox.innerHTML = state.log.length ? '<div class="' + P + 'sl">Seasons you played</div><ul>' + state.log.map(function(o){
      return '<li><span>' + coach(o).replace(/^./, function(c){ return c.toUpperCase(); }) + ', ' + hurt(o) + ', ' + sched(o) + '</span><b>' + wins(o) + ' and ' + (10 - wins(o)) + '</b></li>';
    }).join('') + '</ul>' : '';
  }

  /* three scored steps */
  holder.appendChild(el('h4', P + 'h', 'Three tests'));
  var steps = [
    'Play this season as it happened.',
    'Change only the coach back to the previous coach and play again. Then answer.',
    'Put the new coach back. Find settings where the team has a winning season.'
  ].map(function(t, n){
    var box = el('div', P + 'step', '<div class="' + P + 'sn">' + (n + 1) + '</div><div class="' + P + 'sb"><p class="' + P + 'st">' + t + '</p><div class="' + P + 'sx"></div></div>');
    api.part(box, id + '.s' + n);
    holder.appendChild(box);
    return box;
  });
  function sx(n){ return steps[n].querySelector('.' + P + 'sx'); }

  /* step 1 and step 3 result lines */
  var out0 = el('div', 'fb'), out2 = el('div', 'fb');
  sx(0).appendChild(out0); sx(2).appendChild(out2);

  /* step 2 question */
  var ask = el('div', P + 'ask'), qid1 = id + '.s1';
  ask.appendChild(el('p', 'q-p', q.sim.question));
  var opts = el('div', 'opts'), fb1 = el('div', 'fb');
  ask.appendChild(opts); ask.appendChild(fb1); sx(1).appendChild(ask);
  api.shuffled(String(api.key) + '/' + qid1, q.sim.opts).forEach(function(pair){
    var o = pair[0], b = btn('opt', o[0]);
    b.setAttribute('data-i', pair[1]);
    b.addEventListener('click', function(){
      if (done(qid1) || !done(id + '.s0')) return;
      Array.prototype.forEach.call(opts.children, function(x){ x.classList.remove('no'); });
      b.classList.add(o[1] ? 'ok' : 'no');
      api.say(fb1, o[1] ? 'ok' : 'no', api.esc(o[2]));
      api.record(qid1, !!o[1], o[0]);
      if (o[1]) { lockOpts(); gate(); }
    });
    opts.appendChild(b);
    if (done(qid1) && api.ans(qid1).v === o[0]) { b.classList.add('ok'); api.say(fb1, 'ok', api.esc(o[2])); }
  });
  function lockOpts(){ Array.prototype.forEach.call(opts.children, function(x){ x.disabled = true; }); }
  if (done(qid1)) lockOpts();

  function showOut0(){ api.say(out0, 'ok', 'Played as it happened: ' + record(wins(START)) + '.'); }
  function showOut2(v){
    var p = String(v).split(','), o = { c: 'new', i: +p[0], s: p[1] }, w = wins(o);
    api.say(out2, 'ok', 'With the new coach, ' + hurt(o) + ' and the ' + sched(o) + ', the team went ' + w + ' and ' + (10 - w) + '.');
  }

  /* arguments */
  holder.appendChild(el('h4', P + 'h', 'Name the fallacy'));
  if (q.prompt) holder.appendChild(el('p', 'q-p', q.prompt));
  var wait = el('p', P + 'wait', 'These open after the three tests.');
  holder.appendChild(wait);
  var items = q.items.map(function(it, i){
    var qid = id + '.' + i, box = el('div', P + 'item');
    api.part(box, qid);
    box.appendChild(el('p', P + 'arg', it[0]));
    var row = el('div', 'opts row'), fb = el('div', 'fb');
    q.cats.forEach(function(c, k){
      var b = btn('opt', c); b.setAttribute('data-k', k);
      b.addEventListener('click', function(){
        if (done(qid)) return;
        var ok = k === it[1];
        Array.prototype.forEach.call(row.children, function(x){ x.classList.remove('no'); });
        b.classList.add(ok ? 'ok' : 'no');
        api.say(fb, ok ? 'ok' : 'no', ok ? it[2] : it[3]);
        api.record(qid, ok, c);
        if (ok) Array.prototype.forEach.call(row.children, function(x){ x.disabled = true; });
      });
      row.appendChild(b);
    });
    box.appendChild(row); box.appendChild(fb); holder.appendChild(box);
    if (done(qid)) {
      row.children[it[1]].classList.add('ok'); api.say(fb, 'ok', it[2]);
      Array.prototype.forEach.call(row.children, function(x){ x.disabled = true; });
    }
    return { box: box, row: row, qid: qid };
  });

  /* which step is open, what shows */
  function gate(){
    var d0 = done(id + '.s0'), d1 = done(id + '.s1'), d2 = done(id + '.s2');
    var open = [true, d0, d1], fin = [d0, d1, d2];
    steps.forEach(function(s, n){
      s.classList.toggle(P + 'locked', !open[n] && !fin[n]);
      s.classList.toggle(P + 'done', fin[n]);
      s.querySelector('.' + P + 'sn').textContent = fin[n] ? '✓' : n + 1;
      s.querySelector('.' + P + 'sn').setAttribute('aria-label', 'Test ' + (n + 1) + (fin[n] ? ', finished' : open[n] ? '' : ', locked'));
    });
    ask.style.display = d1 || (d0 && state.seen) ? '' : 'none';
    var all = d0 && d1 && d2;
    wait.style.display = all ? 'none' : '';
    items.forEach(function(x){
      var locked = !all && !done(x.qid);
      x.box.classList.toggle(P + 'locked', locked);
      if (!done(x.qid)) Array.prototype.forEach.call(x.row.children, function(b){ b.disabled = locked; });
    });
  }

  function finishPlay(o){
    var w = wins(o), note = '';
    busy = false; play.removeAttribute('aria-disabled');
    total(w);
    state.last = copy(o);
    state.log = state.log.filter(function(x){ return !(x.c === o.c && x.i === o.i && x.s === o.s); });
    state.log.push(copy(o));
    if (state.log.length > 4) state.log.shift();
    if (!done(id + '.s0')) {
      if (o.c === START.c && o.i === START.i && o.s === START.s) { api.record(id + '.s0', true, record(w)); showOut0(); note = ' Test 2 is open.'; }
    } else if (!done(id + '.s1')) {
      if (o.c === 'prev' && o.i === START.i && o.s === START.s) { if (!state.seen) note = ' A question is ready under test 2.'; state.seen = true; }
    } else if (!done(id + '.s2')) {
      if (o.c === 'new' && w >= 6) { api.record(id + '.s2', true, o.i + ',' + o.s); showOut2(o.i + ',' + o.s); note = ' Test 3 is finished. The arguments are open.'; }
    }
    keep(); paintLog(); gate();
    live.textContent = 'Season played: ' + record(w) + '.' + note;
  }

  play.addEventListener('click', function(){
    if (busy) return;
    var o = copy(set), w = wins(o), won = ORDER.slice(0, w);
    clearBoard(); busy = true; play.setAttribute('aria-disabled', 'true');
    board.querySelector('.' + P + 'rec').textContent = 'Playing…';
    if (reduce) { games.forEach(function(x, g){ fill(g, won.indexOf(g) >= 0); }); finishPlay(o); return; }
    games.forEach(function(x, g){ setTimeout(function(){ fill(g, won.indexOf(g) >= 0); }, 55 * g); });
    setTimeout(function(){ finishPlay(o); }, 620);
  });

  /* restore */
  paintSettings(); clearBoard(); paintLog();
  if (state.last) { var lw = wins(state.last); ORDER.forEach(function(g, n){ fill(g, n < lw); }); total(lw); }
  if (done(id + '.s0')) showOut0();
  if (done(id + '.s2')) showOut2(api.ans(id + '.s2').v);
  gate();
};
