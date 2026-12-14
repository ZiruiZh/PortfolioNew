/* The problem feed shared by practice.html and abstract.html: editor, grading results, saved progress.
   A page can set window.LAB first: { key, problems, prefix, file, groups }. Generated problems only appear
   if the page has the controls for them. */
(function () {
'use strict';
const CS = window.CS;
const $ = (s, r) => (r || document).querySelector(s);
const { el, esc, inline, md, hl, Editor } = window.LabUI;

/* ---------------- saved state ---------------- */
const C = window.LAB || {};
const KEY = C.key || 'cs135-practice-v1';
const HAS_GEN = !!$('#gfeed');
let S = { generated: [], work: {}, settings: { recipe: true } };
try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); if (o && typeof o === 'object') S = Object.assign(S, o); } } catch (e) {}
S.generated = Array.isArray(S.generated) ? S.generated : []; S.work = S.work || {}; S.settings = S.settings || { recipe: true };
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 250); }
const W = id => S.work[id] || (S.work[id] = {});

/* ---------------- problems ---------------- */
const REVIEW = C.problems || CS.REVIEW;
REVIEW.forEach((p, i) => { p.num = (C.prefix || 'R') + String(i + 1).padStart(2, '0'); });
const genCache = new Map();
function genProb(g) {
  const key = g.tid + ':' + g.seed;
  if (!genCache.has(key)) { const p = CS.genProblem(g.tid, g.seed); if (p) genCache.set(key, p); }
  return genCache.get(key);
}
const KIND_LABEL = { write: 'Write code', value: 'Evaluate', step: 'Stepping', contract: 'Contract', tests: 'Write tests', choice: 'Multiple choice' };
const RULES_LABEL = { v1: 'Rules for Recursion v1', v2: 'Rules for Recursion v2 (L06)', final: 'Final Rules for Recursion (L09)', acc: 'Accumulative recursion allowed (L10)', any: 'Any recursion (L14)', none: 'No recursion' };
const LANG_LABEL = p => !p.isl ? 'BSL with list abbreviations' : p.level === 16 ? 'Intermediate Student' : 'Intermediate Student with lambda';
const statusOf = id => (S.work[id] && S.work[id].status) || 'new';
const lecChip = l => 'L' + String(l).padStart(2, '0');

/* ---------------- panel ---------------- */
const panels = new Map();   // id -> {el, p, editor...}
function panel(p) {
  const w = W(p.id);
  const art = el('article', { class: 'prob', id: 'p-' + cssId(p.id), 'data-id': p.id });
  const chips = el('div', { class: 'chips' });
  chips.append(el('span', { class: 'chip kind', text: KIND_LABEL[p.kind] }));
  (p.lec || []).forEach(l => chips.append(el('span', { class: 'chip', text: lecChip(l) })));
  const st = el('span', { class: 'chip st' });
  chips.append(st);
  if (p.group === 'Generated') chips.append(el('span', { class: 'chip', title: 'Remove this generated problem' }, el('button', { 'aria-label': 'Remove this problem', text: '✕', onclick: () => removeGenerated(p.id) })));
  art.append(el('header', { class: 'ph' }, el('span', { class: 'pn', text: p.num }), el('h3', { text: p.title }), chips));
  const split = el('div', { class: 'split' });
  const desc = el('div', { class: 'desc' });
  const work = el('div', { class: 'work' });
  split.append(desc, work); art.append(split);
  const P = { p, el: art, work, desc, st };
  panels.set(p.id, P);
  // statement
  desc.innerHTML = md(p.text || '', p);
  if (p.kind === 'value' || p.kind === 'step') {
    if (p.defs) desc.insertAdjacentHTML('beforeend', '<p class="muted">Definitions:</p><pre class="code">' + hl(p.defs) + '</pre>');
  }
  if (p.kind === 'contract' || p.kind === 'tests') desc.insertAdjacentHTML('beforeend', '<pre class="code">' + hl(p.code) + '</pre>');
  if (p.kind === 'write') {
    const rules = el('div', { class: 'rules' });
    rules.append(el('span', { text: RULES_LABEL[p.rules || 'acc'] }));
    if (p.noCond) rules.append(el('span', { text: 'no cond in the body' }));
    (p.bans || []).forEach(b => rules.append(el('span', { text: 'no ' + b })));
    if (p.mustAcc) rules.append(el('span', { text: 'must use an accumulator' }));
    if (p.oneDefine) rules.append(el('span', { text: 'helpers inside local' }));
    if (p.noHelpers) rules.append(el('span', { text: 'no named helpers, no local' }));
    if (p.isl) (p.mustCall || []).forEach(b => rules.append(el('span', { text: 'must use ' + b })));
    rules.append(el('span', { text: (p.tests || []).length + ' hidden tests' }));
    desc.append(rules);
  }
  const extras = el('div', { class: 'extras' });
  const reveal = el('div', { class: 'reveal', hidden: true });
  if (p.hint) {
    const hint = el('div', { class: 'reveal', hidden: true });
    extras.append(el('button', { class: 'btn', text: 'Hint', 'aria-expanded': 'false', onclick: e => {
      hint.hidden = !hint.hidden; e.target.setAttribute('aria-expanded', String(!hint.hidden));
    } }));
    hint.append(el('h4', { text: 'Hint' }), el('div', { html: md(p.hint, p) }));
    desc.append(extras, hint);
  }
  extras.append(el('button', { class: 'btn', text: 'Show solution', onclick: (e) => {
    if (statusOf(p.id) !== 'solved' && !confirm('Show the model solution? Try submitting first: the feedback points to the exact mistake.')) return;
    showSolution(P, reveal); e.target.disabled = true;
  } }));
  desc.append(extras, reveal);
  // work area
  if (p.kind === 'write' || p.kind === 'tests') buildCodeWork(P);
  else if (p.kind === 'value') buildValueWork(P);
  else if (p.kind === 'step') buildStepWork(P);
  else if (p.kind === 'contract') buildContractWork(P);
  else if (p.kind === 'choice') buildChoiceWork(P);
  updateStatus(p.id);
  if (w.last && w.lastHTML) { P.res.innerHTML = w.lastHTML; wireResult(P); }
  return art;
}
function cssId(id) { return id.replace(/[^a-zA-Z0-9_-]/g, '-'); }

function starterFor(p) {
  if (p.kind === 'tests') return ';; Tests for ' + p.fname + '\n(check-expect (' + p.fname + ' ...) ...)\n';
  if (p.starter) return (p.prelude ? p.prelude + '\n\n' : '') + p.starter + '\n';
  const I = CS.refProgram(p);
  return (p.prelude ? p.prelude + '\n\n' : '') + p.fns.map(f => { const g = I.an.globals.get(f.name); return '(define (' + f.name + ' ' + g.params.join(' ') + ')\n  ...)'; }).join('\n\n') + '\n';
}
function buildCodeWork(P) {
  const p = P.p, w = W(p.id);
  const bar = el('div', { class: 'bar' });
  const sub = el('button', { class: 'btn primary', text: submitLabel(p.id), title: 'Check against the hidden tests (Ctrl/Cmd+Enter)' });
  P.submitBtn = sub;
  const re = el('button', { class: 'btn', text: 'Reindent', title: 'Indent everything the way DrRacket does (Ctrl/Cmd+I)' });
  const reset = el('button', { class: 'btn', text: 'Reset' });
  bar.append(sub, re, reset, el('span', { class: 'sp' }), el('span', { class: 'kbd', text: p.kind === 'tests' ? 'tests only' : LANG_LABEL(p) }));
  const host = el('div');
  P.work.append(host, bar);
  P.res = el('div', { class: 'res', 'aria-live': 'polite' });
  P.work.append(P.res);
  P.editor = new Editor(host, w.code !== undefined ? w.code : starterFor(p), {
    label: 'Your solution for ' + p.title,
    onChange: v => { W(p.id).code = v; save(); },
    onSubmit: () => submit(P)
  });
  sub.onclick = () => submit(P);
  re.onclick = () => P.editor.reindent();
  reset.onclick = () => { if (confirm('Replace your code with the starting template?')) { P.editor.value = starterFor(p); W(p.id).code = P.editor.value; save(); } };
}
function buildValueWork(P) {
  const p = P.p, w = W(p.id); w.answers = w.answers || [];
  P.inputs = p.parts.map((pt, i) => {
    const box = el('div', { class: 'part' });
    box.append(el('div', { class: 'lbl', text: String.fromCharCode(97 + i) + ')' }), el('pre', { class: 'code', html: hl(pt.expr), style: 'margin:0' }));
    const inp = el('textarea', { class: 'inp', rows: '1', spellcheck: 'false', 'aria-label': 'Final value for part ' + String.fromCharCode(97 + i), placeholder: 'final value, or ERROR' });
    inp.value = w.answers[i] || '';
    inp.addEventListener('input', () => { W(p.id).answers[i] = inp.value; save(); });
    inp.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submit(P); } });
    const fb = el('div');
    box.append(inp, fb); P.work.append(box);
    return { inp, fb };
  });
  addCheck(P);
}
function buildStepWork(P) {
  const p = P.p, w = W(p.id); w.answers = w.answers || [];
  P.inputs = p.parts.map((pt, i) => {
    const a = w.answers[i] = w.answers[i] || {};
    const box = el('div', { class: 'part' });
    box.append(el('pre', { class: 'code', html: hl(pt.expr), style: 'margin:0' }));
    const fields = {};
    const mk = (key, label, rows) => {
      const inp = el('textarea', { class: 'inp', rows: String(rows || 1), spellcheck: 'false', 'aria-label': label });
      inp.value = a[key] || '';
      inp.addEventListener('input', () => { W(p.id).answers[i][key] = inp.value; save(); });
      inp.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submit(P); } });
      fields[key] = inp;
      return el('div', { class: 'row' }, el('label', { text: label }), inp);
    };
    if (pt.ask === 'all') box.append(mk('all', 'Every step ⇒', 6));
    else {
      let n = 3;
      try { n = CS.grade.stepTrace(p, pt).length - 1; } catch (e) {}
      box.append(mk('first', 'First step ⇒'));
      if (n > 2) box.append(mk('second', 'Second step ⇒'));
      box.append(mk('final', 'Final ⇒'));
    }
    const fb = el('div');
    box.append(fb); P.work.append(box);
    return { fields, fb };
  });
  addCheck(P, 'One expression per box. Brackets: ( or [ both fine. Lists may use list or cons. Write ERROR for an error.');
}
function buildContractWork(P) {
  const p = P.p, w = W(p.id);
  const inp = el('input', { class: 'inp', type: 'text', spellcheck: 'false', 'aria-label': 'Contract', placeholder: p.fname + ': Type … -> Type' });
  inp.value = w.answer || '';
  inp.addEventListener('input', () => { W(p.id).answer = inp.value; save(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(P); } });
  P.inputs = [{ inp }];
  P.work.append(el('div', { class: 'part' }, el('div', { class: 'lbl', text: 'Contract' }), inp));
  addCheck(P);
}
function buildChoiceWork(P) {
  const p = P.p, w = W(p.id); w.answers = w.answers || [];
  P.inputs = p.parts.map((pt, i) => {
    const box = el('div', { class: 'part' });
    box.append(el('div', { class: 'lbl', text: String.fromCharCode(97 + i) + ')' }));
    const q = el('div', { html: md(pt.q, p) });
    const ch = el('div', { class: 'choices', role: 'radiogroup' });
    pt.options.forEach((o, k) => {
      const r = el('input', { type: 'radio', name: 'c-' + cssId(p.id) + '-' + i, value: String(k) });
      if (w.answers[i] === k) r.checked = true;
      r.addEventListener('change', () => { W(p.id).answers[i] = k; save(); });
      ch.append(el('label', null, r, o));
    });
    const fb = el('div');
    box.append(q, ch, fb); P.work.append(box);
    return { fb };
  });
  addCheck(P);
}
function addCheck(P, note) {
  const bar = el('div', { class: 'bar' });
  P.submitBtn = el('button', { class: 'btn primary', text: submitLabel(P.p.id), onclick: () => submit(P) });
  bar.append(P.submitBtn, el('span', { class: 'sp' }), note ? el('span', { class: 'kbd', text: note }) : '');
  P.work.append(bar);
  P.res = el('div', { class: 'res', 'aria-live': 'polite' });
  P.work.append(P.res);
}

/* ---------------- running and grading ---------------- */
function setStatus(id, ok) {
  const w = W(id);
  w.tries = (w.tries || 0) + 1;
  if (ok) { w.status = 'solved'; w.solvedAt = w.solvedAt || Date.now(); }
  else if (w.status !== 'solved') w.status = 'attempted';
  save(); updateStatus(id); updateProgress();
}
function updateStatus(id) {
  const P = panels.get(id); const st = statusOf(id);
  if (P) { P.st.className = 'chip st ' + (st === 'new' ? '' : st); P.st.textContent = st === 'solved' ? 'Solved ✓' : st === 'attempted' ? 'Attempted' : 'New'; }
  document.querySelectorAll('[data-dot="' + CSS.escape(id) + '"]').forEach(d => { d.className = 'dot ' + (st === 'new' ? '' : st); d.title = st; });
}
function updateProgress() {
  const n = REVIEW.filter(p => statusOf(p.id) === 'solved').length;
  const g = S.generated.filter(x => statusOf(genId(x)) === 'solved').length;
  $('#prog').textContent = n + ' / ' + REVIEW.length + (HAS_GEN ? ' review solved' : ' solved') + (S.generated.length ? ' · ' + g + ' / ' + S.generated.length + ' generated' : '');
}
function busy(P, on) { P.el.querySelectorAll('.bar .btn').forEach(b => b.disabled = on); }
function later(fn) { setTimeout(fn, 20); }

function submitLabel(id) { const w = S.work[id]; return w && (w.tries || w.last) ? 'Resubmit' : 'Submit'; }

function submit(P) {
  const p = P.p;
  busy(P, true);
  later(() => {
    let r;
    try {
      if (p.kind === 'write') r = CS.grade.gradeWrite(p, P.editor.value, { recipe: S.settings.recipe });
      else if (p.kind === 'tests') r = CS.grade.gradeTests(p, P.editor.value);
      else if (p.kind === 'value') r = CS.grade.gradeValue(p, P.inputs.map(x => x.inp.value));
      else if (p.kind === 'step') r = CS.grade.gradeStep(p, P.inputs.map(x => ({ first: x.fields.first && x.fields.first.value, second: x.fields.second && x.fields.second.value, final: x.fields.final && x.fields.final.value, all: x.fields.all && x.fields.all.value })));
      else if (p.kind === 'contract') r = CS.grade.gradeContract(p, P.inputs[0].inp.value);
      else if (p.kind === 'choice') r = CS.grade.gradeChoice(p, P.inputs.map((x, i) => W(p.id).answers[i]));
    } catch (e) { r = { verdict: 'error', error: { msg: 'Internal error while grading: ' + e.message } }; console.error(e); }
    busy(P, false);
    showResult(P, r);
    setStatus(p.id, r.verdict === 'accepted');
    if (P.submitBtn) P.submitBtn.textContent = 'Resubmit';
    const w = W(p.id); w.last = { verdict: r.verdict, at: Date.now() };
    w.lastHTML = (p.kind === 'write' || p.kind === 'tests') ? P.res.innerHTML : null;
    save();
  });
}

const VERDICT = { accepted: 'Accepted', wrong: 'Wrong answer', error: 'Runtime error', syntax: 'Syntax error', missing: 'Missing definition', rules: 'Breaks a rule' };
function verdictBar(v, sum) { return el('div', { class: 'verdict v-' + v }, el('span', { class: 'big', text: VERDICT[v] || v }), sum ? el('span', { class: 'sum', text: sum }) : null); }
function lineLink(P, line) { if (!line) return document.createTextNode(''); return el('button', { class: 'ln', 'data-line': String(line), text: 'line ' + line, onclick: () => P.editor && P.editor.gotoLine(line) }); }
function rich(text) { return el('span', { html: inline(text) }); }
function errBox(P, e, title) {
  const b = el('div', { class: 'box diag' }, el('h4', { text: title || 'Error' }));
  b.append(el('p', null, e.line ? lineLink(P, e.line) : null, e.line ? ': ' : '', el('code', { text: e.msg })));
  if (e.hint) b.append(el('p', null, rich(e.hint)));
  return b;
}
function wireResult(P) {
  P.res.querySelectorAll('.ln[data-line]').forEach(b => b.onclick = () => P.editor && P.editor.gotoLine(+b.dataset.line));
}

function showResult(P, r) {
  const p = P.p;
  P.res.innerHTML = '';
  if (p.kind === 'write') return showWrite(P, r);
  if (p.kind === 'tests') return showTests(P, r);
  P.res.append(verdictBar(r.verdict, r.verdict === 'accepted' ? 'All correct.' : ''));
  if (p.kind === 'value') r.parts.forEach((pt, i) => {
    const fb = P.inputs[i].fb; fb.innerHTML = '';
    const box = el('div', { class: 'fb ' + (pt.ok ? 'ok' : 'bad') });
    if (pt.ok) box.append(el('b', { text: '✓ Correct' }));
    else {
      box.append(el('b', { text: '✗ ' + (pt.msg || 'Not quite.') }));
      if (pt.breakdown && pt.breakdown.length) {
        box.append(el('div', { class: 'muted', style: 'margin-top:6px', text: 'Work it out from the inside:' }));
        const t = el('table', { class: 'tests' });
        pt.breakdown.forEach(row => t.append(el('tr', null, el('td', { class: 'mono', text: row.expr }), el('td', { class: 'mono', text: '⇒ ' + row.value }))));
        box.append(t);
      }
      box.append(el('details', null, el('summary', { text: 'Show the answer' }), el('code', { text: pt.want })));
    }
    fb.append(box);
  });
  if (p.kind === 'step') r.parts.forEach((pt, i) => {
    const fb = P.inputs[i].fb; fb.innerHTML = '';
    const box = el('div', { class: 'fb ' + (pt.ok ? 'ok' : 'bad') });
    pt.rows.forEach(row => {
      if (row.na) return;
      const line = el('div', { style: 'margin:3px 0' });
      line.append(el('b', { text: (row.ok ? '✓ ' : '✗ ') + row.label }));
      if (!row.ok) {
        if (row.msg) line.append(' — ', row.msg);
        line.append(el('details', null, el('summary', { text: 'Show the correct ' + row.label.toLowerCase() }), el('code', { text: row.want }), row.rule ? el('div', { class: 'muted', text: 'Rule: ' + row.rule }) : null));
      }
      box.append(line);
    });
    if (!pt.ok) box.append(el('details', null, el('summary', { text: 'Show the full trace' }), el('pre', { class: 'code', html: pt.trace.map((s, k) => esc((k ? '⇒ ' : '  ') + (s.error ? 'ERROR: ' + s.error : s.text))).join('\n') })));
    fb.append(box);
  });
  if (p.kind === 'contract') {
    const box = el('div', { class: 'box' });
    if (r.verdict === 'accepted') box.append(el('p', null, '✓ That is the most precise contract.'));
    (r.msgs || []).forEach(m => box.append(el('p', null, rich(m))));
    if (r.verdict !== 'accepted') box.append(el('details', null, el('summary', { text: 'Show a precise contract' }), el('code', { text: p.fname + ': ' + r.best })));
    if (p.notes) box.append(el('p', { class: 'muted' }, rich(p.notes)));
    P.res.append(box);
  }
  if (p.kind === 'choice') r.parts.forEach((pt, i) => {
    const fb = P.inputs[i].fb; fb.innerHTML = '';
    fb.append(el('div', { class: 'fb ' + (pt.ok ? 'ok' : 'bad') }, el('b', { text: pt.ok ? '✓ Correct. ' : (pt.given === undefined ? '✗ No answer yet. ' : '✗ Not quite. ') }), pt.ok || pt.given !== undefined ? rich(pt.why) : null));
  });
}

function showWrite(P, r) {
  const p = P.p;
  P.editor.setMarks(r.marks);
  P.res.append(verdictBar(r.verdict, r.summary));
  if (r.error) P.res.append(errBox(P, r.error, r.verdict === 'syntax' ? 'Fix this first' : 'Your program stopped'));
  if (r.missing) P.res.append(el('div', { class: 'box diag' }, el('h4', { text: 'Missing' }), ...r.missing.map(m => el('p', null, rich(m)))));
  if (r.diagnosis) {
    const D = r.diagnosis;
    const b = el('div', { class: 'box diag' }, el('h4', { text: 'Where it goes wrong' }));
    b.append(el('p', null, 'First failing test: ', el('b', { text: D.test }), '.'));
    if (D.kind === 'error') {
      b.append(el('p', null, 'Your code raised an error', D.line ? ' at ' : '', D.line ? lineLink(P, D.line) : null, D.where ? ' in ' : '', D.where ? el('code', { text: D.where }) : null, ': ', el('code', { text: D.msg })));
      if (D.hint) b.append(el('p', null, rich(D.hint)));
    }
    if (D.smallest) {
      b.append(el('p', null, D.smallest.same ? 'The failing input:' : 'Smallest input where it goes wrong:'));
      b.append(el('dl', { class: 'kv' }, el('dt', { text: 'call' }), el('dd', { text: D.smallest.call }), el('dt', { text: 'expected' }), el('dd', { text: D.smallest.expected }), el('dt', { text: 'yours' }), el('dd', { text: D.smallest.actual })));
    }
    if (D.clause) b.append(el('p', null, 'On that input your function takes the clause on ', lineLink(P, D.clause.line), ': ', el('code', { text: D.clause.text })));
    if (D.element) b.append(el('p', null, 'The element being handled at that point is ', el('code', { text: D.element }), '. Check how your code treats it, including inside any helper.'));
    if (D.explain) b.append(el('p', null, rich(D.explain)));
    if (D.mutant) b.append(el('p', null, el('b', { text: 'Likely cause: ' }), rich(D.mutant)));
    P.res.append(b);
  }
  if (r.tests && r.tests.length) {
    const passed = r.tests.filter(t => t.pass).length;
    const tbl = el('table', { class: 'tests' }, el('tr', null, el('th', { text: '' }), el('th', { text: 'Edge case' }), el('th', { text: 'Call' }), el('th', { text: 'Expected' }), el('th', { text: 'Yours' })));
    r.tests.forEach(t => tbl.append(el('tr', null, el('td', { class: t.pass ? 'p' : 'f', text: t.pass ? '✓' : '✗' }), el('td', { text: t.label }), el('td', { class: 'mono', text: t.call }), el('td', { class: 'mono', text: t.expected }), el('td', { class: 'mono', text: t.pass ? '✓ same' : t.actual }))));
    const det = el('details', { class: 'box' }, el('summary', { text: 'Hidden tests: ' + passed + ' / ' + r.tests.length + ' passed' }), el('div', { class: 'tests-wrap' }, tbl));
    if (passed < r.tests.length) det.open = true;
    P.res.append(det);
  }
  if (r.issues && r.issues.length) {
    const CATS = [['rules', 'Rules for Recursion'], ['restriction', 'Allowed constructs and problem rules'], ['efficiency', 'Efficiency'], ['tests', 'Your tests'], ['coverage', 'Your tests'], ['recipe', 'Design recipe'], ['style', 'Formatting and style']];
    const box = el('div', { class: 'box issues' }, el('h4', { text: 'Code review' }));
    const order = { error: 0, warn: 1, info: 2 };
    const seen = new Set();
    CATS.forEach(([cat, title]) => {
      if (seen.has(title)) return;
      const items = r.issues.filter(i => (i.cat === cat || (title === 'Your tests' && (i.cat === 'tests' || i.cat === 'coverage')))).sort((a, b) => order[a.sev] - order[b.sev]);
      if (!items.length) return;
      seen.add(title);
      const ul = el('ul');
      items.forEach(i => ul.append(el('li', null, el('span', { class: 'sev ' + i.sev, text: i.sev === 'error' ? 'must fix' : i.sev === 'warn' ? 'fix' : 'note' }), el('span', null, i.line && i.line > 0 ? lineLink(P, i.line) : null, i.line && i.line > 0 ? ' ' : '', rich(i.msg)))));
      box.append(el('div', null, el('b', { text: title }), ul));
    });
    P.res.append(box);
  } else if (r.verdict === 'accepted') P.res.append(el('div', { class: 'box' }, el('p', null, '✓ No issues found: the recipe, the rules and the formatting all check out.')));
  if (r.own && r.verdict !== 'syntax') P.res.append(el('p', { class: 'muted', style: 'margin:0;font-size:13px', text: 'Your own tests: ' + (r.own.total ? r.own.passed + ' / ' + r.own.total + ' pass' + (r.own.uncovered.length ? ', ' + r.own.uncovered.length + ' part(s) of your code never ran (highlighted)' : ', full coverage') : 'none yet') + '.' }));
}

function showTests(P, r) {
  P.editor.setMarks(r.marks || []);
  P.res.append(verdictBar(r.verdict, r.summary || ''));
  if (r.error) { P.res.append(errBox(P, r.error, 'Fix this first')); return; }
  const b = el('div', { class: 'box' });
  if (r.results) {
    const bad = r.results.filter(t => !t.pass);
    b.append(el('p', null, el('b', { text: (r.results.length - bad.length) + ' of ' + r.results.length + ' tests are correct.' })));
    bad.forEach(t => b.append(el('p', null, lineLink(P, t.line), ' ', t.msg)));
  }
  if (r.uncovered && r.uncovered.length) b.append(el('p', null, 'Parts of the function your tests never run: ', ...r.uncovered.slice(0, 6).map((u, i) => el('span', null, i ? ', ' : '', el('code', { text: u.text })))));
  if (r.alive && r.alive.length) {
    b.append(el('p', null, el('b', { text: 'Your tests would not catch these bugs:' })));
    const ul = el('ul', { style: 'margin:0;padding-left:18px' }); r.alive.forEach(a => ul.append(el('li', null, rich(a)))); b.append(ul);
  } else if (r.verdict === 'accepted') b.append(el('p', null, '✓ Your tests also catch every bug we tried (boundary flips, wrong base cases, missing cases).'));
  (r.issues || []).forEach(i => b.append(el('p', { class: 'muted' }, rich(i.msg))));
  P.res.append(b);
}

function showSolution(P, box) {
  const p = P.p;
  box.hidden = false; box.innerHTML = '';
  box.append(el('h4', { text: 'Model solution' }));
  try {
    if (p.kind === 'write') box.append(el('pre', { class: 'code', html: hl(p.ref) }));
    if (p.kind === 'value') { const t = el('table', { class: 'tests' }); p.parts.forEach((pt, i) => { const { v } = CS.grade.partExpected(p.defs, pt.expr, p.isl); t.append(el('tr', null, el('td', { text: String.fromCharCode(97 + i) + ')' }), el('td', { class: 'mono', text: v instanceof Error ? 'ERROR (' + v.message + ')' : CS.show(v) }))); }); box.append(t); }
    if (p.kind === 'step') p.parts.forEach(pt => { const tr = CS.grade.stepTrace(p, pt); box.append(el('pre', { class: 'code', html: tr.map((s, k) => esc((k ? '⇒ ' : '  ') + (s.error ? 'ERROR: ' + s.error : s.text))).join('\n') })); });
    if (p.kind === 'contract') box.append(el('pre', { class: 'code', html: hl(';; ' + p.fname + ': ' + p.accept[0]) }));
    if (p.kind === 'choice') p.parts.forEach((pt, i) => box.append(el('p', null, el('b', { text: String.fromCharCode(97 + i) + ') ' + pt.options[pt.answer] + '. ' }), rich(pt.why))));
    if (p.kind === 'tests') box.append(el('p', null, 'A good suite makes every question true and false at least once, including each part of every and/or, and tests each threshold at, just below and just above.'));
  } catch (e) { box.append(el('p', { text: 'Could not show the solution: ' + e.message })); }
  if (p.notes) box.append(el('p', null, rich(p.notes)));
}

/* ---------------- lists and feed ---------------- */
const genId = g => 'g:' + g.tid + ':' + g.seed;
function sideItem(p, num) {
  const a = el('a', { href: '#p-' + cssId(p.id), 'data-target': p.id }, el('span', { class: 'dot', 'data-dot': p.id }), el('span', { class: 'n', text: num }), el('span', { text: p.title }));
  a.addEventListener('click', e => { e.preventDefault(); goTo(p.id); });
  return el('li', null, a);
}
function goTo(id) {
  const P = panels.get(id); if (!P) return;
  P.el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', '#p-' + cssId(id));
  if (innerWidth <= 860) { $('#side').classList.remove('open'); $('#sidetog').setAttribute('aria-expanded', 'false'); }
}
function buildReview() {
  const ol = $('#rlist'), feed = $('#rfeed');
  let grp = null;
  REVIEW.forEach(p => {
    if (p.group !== grp) {
      grp = p.group; ol.append(el('li', { class: 'grp', text: grp }));
      const note = C.groups && C.groups[grp];
      if (note !== undefined) feed.append(el('h3', { class: 'grp-head', id: 'grp-' + cssId(grp.split(' ')[0]), text: grp }), el('p', { class: 'secnote', html: inline(note) }));
    }
    ol.append(sideItem(p, p.num));
    feed.append(panel(p));
    updateStatus(p.id);
  });
}
function numberGenerated() {
  // oldest is G1; feed shows newest first
  S.generated.forEach((g, i) => { const p = genProb(g); if (p) p.num = 'G' + (i + 1); });
}
function buildGenerated() {
  const ol = $('#glist'), feed = $('#gfeed');
  ol.innerHTML = ''; feed.innerHTML = '';
  numberGenerated();
  const list = S.generated.slice().reverse();
  list.forEach(g => {
    const p = genProb(g); if (!p) return;
    ol.append(sideItem(p, p.num));
    const old = panels.get(p.id);
    feed.append(old ? old.el : panel(p));
    updateStatus(p.id);
  });
  $('#gcount').textContent = String(S.generated.length);
  $('#gempty').hidden = S.generated.length > 0;
  if (!S.generated.length) feed.append(el('div', { class: 'empty-card' }, el('p', { style: 'margin:0', text: 'No generated problems yet. Pick lectures and a kind at the top, then generate one.' }), el('button', { class: 'btn primary', text: 'Generate a problem', onclick: generate })));
  updateProgress();
  observe();
}
function lecMatch(tp, sel) {
  if (sel === 'any') return true;
  const [a, b] = sel.split('-').map(Number);
  const hi = b || a;
  return tp.lec.some(l => l >= a && l <= hi);
}
function generate() {
  const lec = $('#g-lec').value, kind = $('#g-kind').value;
  let pool = CS.GENERATORS.filter(tp => lecMatch(tp, lec) && (kind === 'any' || (kind === 'write' ? tp.kind === 'write' : tp.kind !== 'write')));
  if (!pool.length) pool = CS.GENERATORS.filter(tp => lecMatch(tp, lec));
  if (!pool.length) pool = CS.GENERATORS;
  const recent = S.generated.slice(-4).map(g => g.tid);
  const fresh = pool.filter(tp => !recent.includes(tp.id));
  const tp = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh : pool).length)];
  let seed;
  try { seed = crypto.getRandomValues(new Uint32Array(1))[0]; } catch (e) { seed = Math.floor(Math.random() * 4294967295); }
  const g = { tid: tp.id, seed, created: Date.now() };
  const p = genProb(g);
  if (!p) return;
  S.generated.push(g); save();
  buildGenerated();
  setTimeout(() => goTo(p.id), 30);
}
function removeGenerated(id) {
  if (!confirm('Remove this generated problem and your work on it?')) return;
  S.generated = S.generated.filter(g => genId(g) !== id);
  delete S.work[id];
  const P = panels.get(id); if (P) { P.el.remove(); panels.delete(id); }
  save(); buildGenerated();
}

/* scroll spy */
let io = null;
function observe() {
  if (!('IntersectionObserver' in window)) return;
  if (io) io.disconnect();
  io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.getAttribute('data-id');
      document.querySelectorAll('.side a.on').forEach(a => a.classList.remove('on'));
      const a = document.querySelector('.side a[data-target="' + CSS.escape(id) + '"]');
      if (a) { a.classList.add('on'); if (innerWidth > 860) a.scrollIntoView({ block: 'nearest' }); }
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  panels.forEach(P => io.observe(P.el));
}

/* ---------------- settings, export, import ---------------- */
function initChrome() {
  const rc = $('#recipe');
  rc.checked = S.settings.recipe !== false;
  rc.addEventListener('change', () => { S.settings.recipe = rc.checked; save(); });
  if (HAS_GEN) $('#g-go').addEventListener('click', generate);
  $('#sidetog').addEventListener('click', () => { const s = $('#side'); s.classList.toggle('open'); $('#sidetog').setAttribute('aria-expanded', String(s.classList.contains('open'))); });
  $('#exp').addEventListener('click', () => {
    try {
      const blob = new Blob([JSON.stringify(Object.assign({ page: KEY }, S), null, 1)], { type: 'application/json' });
      const a = el('a', { href: URL.createObjectURL(blob), download: C.file || 'cs135-practice-progress.json' });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    } catch (e) { alert('Export failed: ' + e.message); }
  });
  $('#imp').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const o = JSON.parse(rd.result);
        if (!o || !Array.isArray(o.generated) || typeof o.work !== 'object') throw new Error('not a practice-lab progress file');
        if (o.page ? o.page !== KEY : C.key) throw new Error('that file is from a different practice page');
        if (!confirm('Replace your current progress with the imported file?')) return;
        const work = {};
        for (const k in (o.work || {})) { const w = o.work[k] || {}; work[k] = { code: typeof w.code === 'string' ? w.code : undefined, answers: w.answers, answer: typeof w.answer === 'string' ? w.answer : undefined, status: ['solved', 'attempted'].includes(w.status) ? w.status : undefined, tries: +w.tries || 0, solvedAt: w.solvedAt }; }
        S = { generated: o.generated.filter(g => g && typeof g.tid === 'string' && Number.isFinite(g.seed)), work, settings: { recipe: !(o.settings && o.settings.recipe === false) } };
        save(); location.reload();
      } catch (err) { alert('Could not import: ' + err.message); }
    };
    rd.readAsText(f);
  });
}

/* ---------------- start ---------------- */
(function () { const back = document.querySelector('.brand a'); if (back && location.protocol === 'file:') back.href = 'CS135-Midterm-Study-Guide.html'; else if (back) back.href = './'; })();
initChrome();
buildReview();
if (HAS_GEN) buildGenerated(); else observe();
updateProgress();
if (location.hash) { const target = document.querySelector(location.hash); if (target) setTimeout(() => target.scrollIntoView(), 50); }
})();
