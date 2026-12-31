/* "counter" activity: the counterexample machine.
   Per argument: name the form (qid id.i), then fill its letters with statements about Whiskers
   until every premise is TRUE and the conclusion is FALSE (qid id.i.cx). */
(function(){
/* the little world, written as data */
var WHISKERS = { cat: 1, mammal: 1, animal: 1 };          /* what Whiskers is */
var KINDS = {                                             /* each kind, and every kind all of its members belong to */
  cat:     { cat: 1, mammal: 1, animal: 1 },
  dog:     { dog: 1, mammal: 1, animal: 1 },
  animal:  { animal: 1 },
  mammal:  { mammal: 1, animal: 1 },
  reptile: { reptile: 1, animal: 1 }
};
var WORDS = [['cat','is a cat'], ['dog','is a dog'], ['animal','is an animal'], ['mammal','is a mammal'], ['reptile','is a reptile']];
/* each line: [kind, letter, letter]; the last line is the conclusion */
var FORMS = {
  'Affirming the Consequent':   { letters: ['P','Q'],     lines: [['if','P','Q'], ['is','Q'],  ['is','P']] },
  'Denying the Antecedent':     { letters: ['P','Q'],     lines: [['if','P','Q'], ['not','P'], ['not','Q']] },
  'Affirming One Disjunct':     { letters: ['P','Q'],     lines: [['or','P','Q'], ['is','P'],  ['not','Q']] },
  'Shared Consequence Fallacy': { letters: ['P','Q','R'], lines: [['if','P','Q'], ['if','R','Q'], ['if','P','R']] }
};
function truth(line, fill){
  var a = fill[line[1]], b = fill[line[2]];
  if (line[0] === 'is')  return !!WHISKERS[a];
  if (line[0] === 'not') return !WHISKERS[a];
  if (line[0] === 'or')  return !!(WHISKERS[a] || WHISKERS[b]);
  return !!KINDS[a][b];                                   /* if-then: every a is a b */
}
function evaluate(name, fill){ return FORMS[name].lines.map(function(l){ return truth(l, fill); }); }
window.IM_COUNTER = { forms: FORMS, words: WORDS, evaluate: evaluate };

function phrase(k){ for (var i = 0; i < WORDS.length; i++) if (WORDS[i][0] === k) return WORDS[i][1]; return ''; }
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
/* a line in letters, written the way the lesson writes it */
function lettered(line, last){
  var a = line[1], b = line[2], s;
  if (line[0] === 'if') s = 'if ' + a + ', then ' + b;
  else if (line[0] === 'or') s = 'either ' + a + ' or ' + b;
  else if (line[0] === 'not') s = 'not ' + a;
  else s = a;
  return (last ? 'Therefore, ' + s : cap(s)) + '.';
}
/* the same line as a full sentence about Whiskers; an empty letter shows as a blank */
function sentence(line, fill, last){
  function cl(L, neg){
    if (!fill[L]) return (neg ? 'not: ' : '') + 'Whiskers <span class="im-counter-blank">' + L + '</span>';
    var p = phrase(fill[L]); if (neg) p = p.replace(/^is /, 'is not ');
    return 'Whiskers ' + p;
  }
  var s;
  if (line[0] === 'if') s = 'if ' + cl(line[1]) + ', then ' + cl(line[2]);
  else if (line[0] === 'or') s = 'either ' + cl(line[1]) + ' or ' + cl(line[2]);
  else s = cl(line[1], line[0] === 'not');
  if (last) return 'Therefore, ' + s + '.';
  return (s.charAt(0) === 'W' ? s : cap(s)) + '.';
}

var CAT = '<svg class="im-counter-cat-art" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
  '<path d="M9 22 L9 6 L18 13 Q24 11 30 13 L39 6 L39 22 Q41 40 24 42 Q7 40 9 22 Z" fill="var(--pur-w)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>' +
  '<circle cx="18" cy="24" r="2.4" fill="var(--ink)"/><circle cx="30" cy="24" r="2.4" fill="var(--ink)"/>' +
  '<path d="M22 30 L26 30 L24 33 Z" fill="var(--org-d)"/>' +
  '<path d="M20 32 L2 29 M20 34 L3 37 M28 32 L46 29 M28 34 L45 37" stroke="var(--ink)" stroke-width="1.3" fill="none"/></svg>';

(window.NB_TYPES = window.NB_TYPES || {}).counter = function(holder, id, q, api){
  var n = q.items.length, KEY = 'counter.' + id, panels = [], tabs = [], cur = 0;
  function el(tag, cls, html){ var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function btn(cls, html){ var b = el('button', cls, html); b.type = 'button'; return b; }
  function named(i){ var a = api.ans(id + '.' + i); return !!(a && a.ok); }
  function solved(i){ var a = api.ans(id + '.' + i + '.cx'); return !!(a && a.ok); }
  function focus(b){ if (b) try { b.focus({ preventScroll: true }); } catch(e){} }

  holder.innerHTML = (q.prompt ? '<p class="q-p">' + q.prompt + '</p>' : '') +
    '<p class="im-counter-dir">Name the form of each argument. Then put statements in its letters and press Test until every premise is TRUE and the conclusion is FALSE.</p>';
  var list = el('div', 'im-counter-list'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'The four arguments'); holder.appendChild(list);
  var live = el('p', 'im-counter-live'); live.setAttribute('aria-live', 'polite'); holder.appendChild(live);
  function announce(t){ live.textContent = t; }

  function marks(){
    tabs.forEach(function(t, i){
      var state = solved(i) ? 'done' : named(i) ? 'to test' : 'to name';
      t.querySelector('small').textContent = state;
      t.classList.toggle('im-counter-done', solved(i));
      t.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
    });
  }
  function go(i, say){
    cur = i; panels.forEach(function(p, k){ p.hidden = k !== i; }); marks(); api.set(KEY + '.cur', i);
    if (say) announce('Argument ' + (i + 1) + ' of ' + n + '.');
  }
  function nextOpen(from){ for (var k = 1; k < n; k++) { var j = (from + k) % n; if (!solved(j)) return j; } return -1; }

  q.items.forEach(function(it, i){
    var t = btn('im-counter-tab', '<b>Argument ' + (i + 1) + '</b><small></small>');
    t.setAttribute('data-i', i); t.addEventListener('click', function(){ go(i, true); }); list.appendChild(t); tabs.push(t);
    var panel = el('div', 'im-counter-panel'); holder.appendChild(panel); panels.push(panel);
    var name = q.cats[it[1]], form = FORMS[name], last = form.lines.length - 1;

    /* step 1: name the form */
    var s1 = api.part(el('div', 'im-counter-name'), id + '.' + i);
    s1.appendChild(el('p', 'im-counter-arg', it[0]));
    var opts = el('div', 'opts row'); s1.appendChild(opts);
    var fb1 = el('div', 'fb'); s1.appendChild(fb1); panel.appendChild(s1);

    /* step 2: the machine */
    var s2 = api.part(el('div', 'im-counter-step2'), id + '.' + i + '.cx'); panel.appendChild(s2);
    var m = el('div', 'im-counter-machine'); m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Counterexample machine, argument ' + (i + 1)); s2.appendChild(m);
    m.appendChild(el('div', 'im-counter-plate', '<span>Counterexample machine</span><span class="im-counter-formname">' + name + '</span>'));
    var body = el('div', 'im-counter-body'); m.appendChild(body);
    body.appendChild(el('div', 'im-counter-world', CAT + '<div><p class="im-counter-fact">Whiskers is a cat.</p><p>An if-then counts as true here when everything of the first kind is also of the second kind.</p></div>'));

    var rows = el('div', 'im-counter-rows'); body.appendChild(rows);
    var lines = form.lines.map(function(line, k){
      var r = el('div', 'im-counter-row' + (k === last ? ' im-counter-concl' : ''),
        '<div class="im-counter-text"><span class="im-counter-role">' + (k === last ? 'Conclusion' : 'Premise ' + (k + 1)) + '</span>' +
        '<span class="im-counter-form">' + lettered(line, k === last) + '</span><span class="im-counter-sent"></span></div>' +
        '<div class="im-counter-lamp"><i aria-hidden="true"></i><b></b></div>');
      rows.appendChild(r); return r;
    });

    var slotBox = el('div', 'im-counter-slots'); slotBox.setAttribute('role', 'group'); slotBox.setAttribute('aria-label', 'Letter slots'); body.appendChild(slotBox);
    var bank = el('div', 'im-counter-bank'); bank.setAttribute('role', 'group'); bank.setAttribute('aria-label', 'Statement bank'); body.appendChild(bank);
    var testBar = el('div', 'im-counter-testbar'); body.appendChild(testBar);
    var test = btn('im-counter-test', '<span class="im-counter-lever" aria-hidden="true"><i></i></span><span>Test</span>'); testBar.appendChild(test);
    var fb2 = el('div', 'fb'); s2.appendChild(fb2);
    var next = btn('btn pri im-counter-next', 'Next argument'); next.hidden = true; s2.appendChild(next);
    next.addEventListener('click', function(){
      var j = nextOpen(i); if (j < 0) return;
      go(j, true); focus(named(j) ? panels[j].querySelector('.im-counter-slot') : panels[j].querySelector('.opt'));
    });

    var fill = {}, sel = form.letters[0], slots = {}, words = [];
    var saved = solved(i) ? api.ans(id + '.' + i + '.cx').v : api.get(KEY + '.fill.' + i);
    form.letters.forEach(function(L){ if (saved && KINDS[saved[L]]) fill[L] = saved[L]; });

    function lamps(res){
      lines.forEach(function(r, k){
        var lamp = r.querySelector('.im-counter-lamp'), s = !res ? '' : res[k] ? 't' : 'f';
        lamp.className = 'im-counter-lamp' + (s ? ' im-counter-' + s : '');
        lamp.querySelector('b').textContent = !res ? 'not tested' : res[k] ? 'TRUE' : 'FALSE';
      });
    }
    function draw(){
      lines.forEach(function(r, k){ r.querySelector('.im-counter-sent').innerHTML = sentence(form.lines[k], fill, k === last); });
      form.letters.forEach(function(L){
        var b = slots[L];
        b.querySelector('span').textContent = fill[L] ? phrase(fill[L]) : 'empty';
        b.classList.toggle('im-counter-filled', !!fill[L]);
        b.setAttribute('aria-pressed', !solved(i) && L === sel ? 'true' : 'false');
      });
    }
    function lock(){
      form.letters.forEach(function(L){ slots[L].disabled = true; });
      words.forEach(function(w){ w.disabled = true; });
      bank.hidden = true; test.disabled = true; testBar.hidden = true;
      m.classList.add('im-counter-won');
      api.say(fb2, 'ok', 'Same form, true premises, false conclusion: the form is invalid.');
      next.hidden = nextOpen(i) < 0;
    }
    form.letters.forEach(function(L){
      var b = btn('im-counter-slot', '<b>' + L + '</b><span></span>'); b.setAttribute('data-l', L); slotBox.appendChild(b); slots[L] = b;
      b.addEventListener('click', function(){ sel = L; draw(); announce('Slot ' + L + ' selected.'); });
    });
    WORDS.forEach(function(w){
      var b = btn('im-counter-word', w[1]); b.setAttribute('data-w', w[0]); bank.appendChild(b); words.push(b);
      b.addEventListener('click', function(){
        if (solved(i)) return;
        var taken = form.letters.filter(function(L){ return L !== sel && fill[L] === w[0]; })[0];
        if (taken) { api.say(fb2, 'no', '“' + w[1] + '” is already in ' + taken + '. Two different letters need two different statements.'); return; }
        fill[sel] = w[0]; api.set(KEY + '.fill.' + i, fill);
        var put = sel, empty = form.letters.filter(function(L){ return !fill[L]; })[0];
        if (empty) sel = empty;
        fb2.className = 'fb'; lamps(null); draw();
        announce('“' + w[1] + '” is in ' + put + '.' + (empty ? ' Slot ' + empty + ' selected.' : ''));
      });
    });
    test.addEventListener('click', function(){
      if (solved(i)) return;
      if (form.letters.some(function(L){ return !fill[L]; })) { api.say(fb2, 'no', 'Put a statement in every letter first.'); return; }
      var res = evaluate(name, fill), bad = [], k;
      for (k = 0; k < last; k++) if (!res[k]) bad.push(k);
      lamps(res);
      m.classList.remove('im-counter-pull'); void m.offsetWidth; m.classList.add('im-counter-pull');
      var spoken = res.map(function(v, k2){ return (k2 === last ? 'Conclusion ' : 'Premise ' + (k2 + 1) + ' ') + (v ? 'TRUE' : 'FALSE'); }).join('. ') + '.';
      var win = !bad.length && !res[last], value = {};
      form.letters.forEach(function(L){ value[L] = fill[L]; });
      api.record(id + '.' + i + '.cx', win, value);
      announce(spoken);
      if (win) { lock(); draw(); marks(); focus(next.hidden ? null : next); return; }
      if (bad.length) api.say(fb2, 'no', (bad.length > 1 ? 'Both premises are false' : 'The ' + (bad[0] ? 'second' : 'first') + ' premise is false') + ' with these, so this is not a counterexample. Every premise must be true.');
      else api.say(fb2, 'no', 'Premises true and conclusion true. That does not show the form is invalid. Look for a filling that makes the conclusion false.');
    });

    /* naming buttons */
    function showNamed(){
      [].forEach.call(opts.children, function(b){ b.disabled = true; b.classList.remove('no'); if (+b.getAttribute('data-k') === it[1]) b.classList.add('ok'); });
      api.say(fb1, 'ok', it[2]); s2.hidden = false;
    }
    q.cats.forEach(function(c, k){
      var b = btn('opt', c); b.setAttribute('data-k', k); opts.appendChild(b);
      b.addEventListener('click', function(){
        if (named(i)) return;
        [].forEach.call(opts.children, function(x){ x.classList.remove('no'); });
        var ok = k === it[1];
        api.record(id + '.' + i, ok, b.textContent);
        if (ok) { showNamed(); marks(); focus(slots[form.letters[0]]); announce('The form is loaded into the machine.'); }
        else { b.classList.add('no'); api.say(fb1, 'no', it[3] || 'Not this one. Look again at what the statement is doing.'); }
      });
    });

    s2.hidden = true;
    draw(); lamps(null);
    if (named(i)) showNamed();
    if (solved(i)) { lamps(evaluate(name, fill)); lock(); }
  });

  var start = api.get(KEY + '.cur');
  go(typeof start === 'number' && start >= 0 && start < n ? start : 0);
};
})();
