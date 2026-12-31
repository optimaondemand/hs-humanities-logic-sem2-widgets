/* Oxford library classroom: the room in the masthead follows the sheet the student is on.
   Same room and movement as the Sociology Honors Oxford pages. Loads after notebook.js. */
(function(){
  var D = document, W = window, room = D.querySelector('[data-ox-room]'); if (!room) return;
  function $$(s, r){ return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  /* place name, where it is in the 16:9 picture, how far the view moves in */
  var PL = { lectern:['The Lectern', .11, .52, 1.75], stacks:['The Stacks', .31, .38, 1.7], table:['The Seminar Table', .47, .62, 1.6],
             desk:['The Writing Desk', .71, .52, 1.75], door:['The Door to the Quad', .92, .50, 1.6] };
  var KIND = { 'Start':'lectern', 'Learn':'stacks', 'Guided practice':'table', 'Worked problems':'desk', 'Wrap-up':'door',
               'Task 1':'stacks', 'Task 2':'table', 'Task 3':'desk', 'Submit':'door',
               'Reading':'stacks', 'Written response':'desk' };
  var sheets = $$('section.sheet'), layer = room.querySelector('.ox-layer'), where = D.querySelector('[data-ox-where]'),
      toggle = D.querySelector('[data-ox-whole]'), spots = $$('.ox-spot', room), cur = -1, whole = true, seen = {};
  function placeOf(i){ return KIND[sheets[i] && sheets[i].getAttribute('data-kind')] || 'stacks'; }
  spots.forEach(function(b){ if (!sheets.some(function(s, i){ return placeOf(i) === b.getAttribute('data-ox-place'); })) b.hidden = true; });
  function draw(){
    var w = room.clientWidth, h = room.clientHeight, lh = w * 9 / 16, p = PL[placeOf(Math.max(cur, 0))];
    var s = whole ? 1 : p[3], x = whole ? .5 : p[1], y = whole ? .52 : p[2];
    var tx = Math.min(0, Math.max(w - w * s, w / 2 - x * w * s)), ty = Math.min(0, Math.max(h - lh * s, h / 2 - y * lh * s));
    layer.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + s + ')';
    room.classList.toggle('whole', whole);
    if (toggle) toggle.textContent = whole ? 'Back to my place' : 'See the whole room';
  }
  function go(i){
    cur = i; whole = false; var key = placeOf(i); seen[key] = 1;
    if (where) { where.textContent = PL[key][0] + ' \u00b7 '; var b = D.createElement('b'); b.textContent = sheets[i].getAttribute('data-label') || ''; where.appendChild(b); }
    spots.forEach(function(sp){ var k = sp.getAttribute('data-ox-place'); sp.classList.toggle('here', k === key); sp.classList.toggle('seen', !!seen[k]); });
    draw();
  }
  function now(){ for (var i = 0; i < sheets.length; i++) if (sheets[i].classList.contains('on')) return i; return 0; }
  spots.forEach(function(sp){ sp.addEventListener('click', function(){
    var k = sp.getAttribute('data-ox-place'), stops = $$('#stops .stop');
    for (var i = 0; i < sheets.length; i++) if (placeOf(i) === k) { if (stops[i]) stops[i].click(); return; } }); });
  if (toggle) toggle.addEventListener('click', function(){ whole = !whole; draw(); });
  W.addEventListener('resize', draw);
  if (W.MutationObserver) { var mo = new MutationObserver(function(){ var i = now(); if (i !== cur) go(i); });
    sheets.forEach(function(s){ mo.observe(s, { attributes:true, attributeFilter:['class'] }); }); }
  draw();
  setTimeout(function(){ go(now()); }, W.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1300);
})();
