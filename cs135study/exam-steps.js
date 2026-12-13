/* A stepper for Intermediate Student, with and without lambda, and the marking of written-out steps.
   It follows the slides: L16 (a local is one step: rename, lift, keep the body), L17 (a function's name is
   replaced by its lambda, then the arguments are substituted) and L19 (an abstract list function is one step).
   Needs lab-engine.js. Used by exam-core.js. */
(function (G) {
'use strict';
const CS = G.CS;
const { read, show, EMPTY, Pair, sym, equalish, hasInexact, isList, listToArray, arrayToList, isFn, BSLError } = CS;
const PRIMS = CS.ISL_PRIMS, ALF = new Set(['map', 'filter', 'foldr', 'foldl', 'build-list', 'sort']);

/* Terms: {t:'v',v} data  {t:'id',name}  {t:'lam',ps,body}  {t:'app',h,args}  {t:'cond',cl:[{q|null,a}]}
   {t:'and'|'or',args}  {t:'local',defs:[{name,ps|null,body}],body}. A definition's ps is null for a constant. */
const V = v => ({ t: 'v', v });
const ID = name => ({ t: 'id', name });
const bad = (msg, n) => new BSLError(msg, n, 'syntax');

function quoted(d) { return d.type === 'id' ? sym(d.name) : d.type === 'list' ? arrayToList(d.items.map(quoted)) : d.v; }
// a list of plain data is one value, however it was written
function tidy(t) {
  if (t.t !== 'app' || t.h.t !== 'id' || !t.args.every(a => a.t === 'v')) return t;
  if (t.h.name === 'list') return V(arrayToList(t.args.map(a => a.v)));
  if (t.h.name === 'cons' && t.args.length === 2 && isList(t.args[1].v)) return V(new Pair(t.args[0].v, t.args[1].v));
  return t;
}
const and1 = (b, names) => { const s = new Set(b); names.forEach(n => s.add(n)); return s; };
function params(n) { if (n.type !== 'list' || !n.items.every(x => x.type === 'id')) throw bad('lambda: expected the parameters in brackets', n); return n.items.map(x => x.name); }
function toDef(n, b) {
  const it = n.type === 'list' ? n.items : [];
  if (it.length !== 3 || it[0].name !== 'define') throw bad('expected a definition', n);
  const hd = it[1];
  if (hd.type === 'id') { const body = toTerm(it[2], b); return body.t === 'lam' ? { name: hd.name, ps: body.ps, body: body.body } : { name: hd.name, ps: null, body }; }
  const ps = hd.items.slice(1).map(x => x.name);
  return { name: hd.items[0].name, ps, body: toTerm(it[2], and1(b, ps)) };
}
const defName = n => { const hd = n.type === 'list' && n.items[1]; if (!hd) throw bad('expected a definition', n); return hd.type === 'id' ? hd.name : hd.items[0].name; };
function toTerm(n, b) {
  b = b || new Set();
  switch (n.type) {
    case 'num': case 'str': case 'char': case 'bool': return V(n.v);
    case 'quote': return V(quoted(n.datum));
    case 'id':
      if (!b.has(n.name)) { if (n.name === 'empty') return V(EMPTY); if (n.name === 'true') return V(true); if (n.name === 'false') return V(false); }
      return ID(n.name);
    case 'list': {
      if (!n.items.length) throw bad('expected a function after the open parenthesis, but nothing\'s there', n);
      const h = n.items[0], rest = n.items.slice(1), kw = h.type === 'id' && !b.has(h.name) ? h.name : null;
      if (kw === 'cond') return { t: 'cond', cl: rest.map(c => {
        if (c.type !== 'list' || c.items.length !== 2) throw bad('cond: expected a clause with a question and an answer', c);
        const q = c.items[0];
        return { q: q.type === 'id' && q.name === 'else' ? null : toTerm(q, b), a: toTerm(c.items[1], b) };
      }) };
      if (kw === 'and' || kw === 'or') return { t: kw, args: rest.map(x => toTerm(x, b)) };
      if (kw === 'quote') return V(quoted(rest[0]));
      if (kw === 'lambda' || kw === 'λ') { if (rest.length !== 2) throw bad('lambda: expected parameters and one body', n); const ps = params(rest[0]); return { t: 'lam', ps, body: toTerm(rest[1], and1(b, ps)) }; }
      if (kw === 'local') {
        if (rest.length !== 2 || rest[0].type !== 'list') throw bad('local: expected definitions and one body', n);
        const inner = and1(b, rest[0].items.map(defName));
        return { t: 'local', defs: rest[0].items.map(d => toDef(d, inner)), body: toTerm(rest[1], inner) };
      }
      if (kw === 'define') throw bad('a definition isn\'t an expression', n);
      return tidy({ t: 'app', h: toTerm(h, b), args: rest.map(x => toTerm(x, b)) });
    }
  }
  throw bad('this can\'t be stepped', n);
}

const without = (m, names) => { if (!names.some(n => m.has(n))) return m; const k = new Map(m); names.forEach(n => k.delete(n)); return k; };
function subst(t, m) {
  if (!m.size) return t;
  switch (t.t) {
    case 'v': return t;
    case 'id': return m.has(t.name) ? m.get(t.name) : t;
    case 'lam': return { t: 'lam', ps: t.ps, body: subst(t.body, without(m, t.ps)) };
    case 'app': return tidy({ t: 'app', h: subst(t.h, m), args: t.args.map(a => subst(a, m)) });
    case 'cond': return { t: 'cond', cl: t.cl.map(c => ({ q: c.q && subst(c.q, m), a: subst(c.a, m) })) };
    case 'and': case 'or': return { t: t.t, args: t.args.map(a => subst(a, m)) };
    case 'local': { const k = without(m, t.defs.map(d => d.name)); return { t: 'local', defs: t.defs.map(d => substDef(d, k)), body: subst(t.body, k) }; }
  }
}
const substDef = (d, m) => ({ name: d.name, ps: d.ps, body: subst(d.body, d.ps ? without(m, d.ps) : m) });

/* ---------------- the world: definitions above the expression ---------------- */
// W: {src, lambda, argsFirst, fns: name -> {ps, body}, consts: name -> value term, fresh: new name -> old name, n}
function world(defs, o) {
  const W = { src: defs || '', lambda: o.lambda !== false, argsFirst: !!o.argsFirst, fns: new Map(), consts: new Map(), fresh: new Map(), n: 0 };
  read(W.src).forms.forEach(f => {
    const d = toDef(f, new Set());
    if (d.ps) { W.fns.set(d.name, d); return; }
    let b = d.body;
    for (let k = 0; !isVal(b, W); k++) { const r = step(b, W); if (!r || r.error || r.defs || k > 500) throw new Error('constant ' + d.name + ' is too complicated to step'); b = r.term; }
    W.consts.set(d.name, b);
  });
  return W;
}
const isPrim = (name, W) => PRIMS.has(name) && !W.fns.has(name) && !W.consts.has(name);
function isVal(t, W) {
  if (t.t === 'v' || t.t === 'lam') return true;
  if (t.t === 'id') return isPrim(t.name, W) || (!W.lambda && W.fns.has(t.name));
  return t.t === 'app' && t.h.t === 'id' && t.h.name === 'list' && t.args.every(a => isVal(a, W));   // a list with functions in it
}
const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function arity(name, want, got) { return { error: name + ': expects ' + (got > want ? 'only ' : '') + many(want, 'argument') + ', but found ' + (got ? (got < want ? 'only ' : '') + got : 'none') }; }

function applyPrim(t, W) {
  const name = t.h.name, p = PRIMS.get(name), a = t.args;
  if (a.length < p.min || a.length > p.max) return arity(name, a.length < p.min ? p.min : p.max, a.length);
  const rule = ALF.has(name) ? name + ': an abstract list function is one step' : name + ': a built-in function';
  // functions inside lists are moved around without being looked at
  const items = x => x.t === 'v' ? (isList(x.v) ? listToArray(x.v).map(V) : null) : x.t === 'app' ? x.args : null;
  if (!ALF.has(name) && a.some(x => x.t !== 'v')) {
    const l = items(a[a.length - 1]), L = xs => tidy({ t: 'app', h: ID('list'), args: xs }), at = { first: 0, second: 1, third: 2 };
    if (l && name in at && l.length > at[name]) return { term: l[at[name]], rule };
    if (l && name === 'rest' && l.length) return { term: l.length > 1 ? L(l.slice(1)) : V(EMPTY), rule };
    if (l && name === 'cons') return { term: L([a[0]].concat(l)), rule };
    if (l && name === 'length') return { term: V(CS.R(l.length)), rule };
    if (l && (name === 'empty?' || name === 'cons?')) return { term: V((name === 'empty?') === !l.length), rule };
    throw new Error('can\'t step ' + print(t));
  }
  try {
    let v;
    if (ALF.has(name)) {
      const I = new CS.Interp({ isl: true });
      I.load(W.src + '\n' + (W.lifted || []).map(printDef).join('\n')); I.runProgram(); I.resetBudget(1e6);
      v = I.evalSource(print(t));
    } else v = p.fn(a.map(x => x.v));
    const plain = x => !isFn(x) && (!(x instanceof Pair) || listToArray(x).every(plain));
    if (!plain(v)) throw new Error('this step produces a function: ' + print(t));
    return { term: V(v), rule };
  } catch (e) { if (e instanceof BSLError) return { error: e.message }; throw e; }
}

// one step: {term, rule, defs?: [definitions lifted to the top]} or {error}; null for a value
function step(t, W) {
  if (isVal(t, W)) return null;
  // step one of several parts, and put it back
  const inside = (xs, i, rebuild) => { const r = step(xs[i], W); if (!r || r.error) return r; const ys = xs.slice(); ys[i] = r.term; return Object.assign({}, r, { term: rebuild(ys) }); };
  switch (t.t) {
    case 'id':
      if (W.consts.has(t.name)) return { term: W.consts.get(t.name), rule: 'the constant ' + t.name };
      if (W.fns.has(t.name)) { const f = W.fns.get(t.name); return { term: { t: 'lam', ps: f.ps, body: f.body }, rule: 'the name ' + t.name + ' is replaced by its lambda' }; }
      return { error: t.name + ': this variable is not defined' };
    case 'app': {
      const user = t.h.t === 'id' && W.fns.has(t.h.name), k = t.args.findIndex(a => !isVal(a, W));
      const stepArg = () => inside(t.args, k, args => tidy({ t: 'app', h: t.h, args }));
      if (user && !W.lambda) {
        if (k >= 0) return stepArg();
        const f = W.fns.get(t.h.name); if (f.ps.length !== t.args.length) return arity(t.h.name, f.ps.length, t.args.length);
        return { term: subst(f.body, new Map(f.ps.map((p, i) => [p, t.args[i]]))), rule: 'apply ' + t.h.name + ': substitute the arguments into its body' };
      }
      if (!isVal(t.h, W) && !(W.argsFirst && user && k >= 0)) return inside([t.h], 0, ([h]) => tidy({ t: 'app', h, args: t.args }));
      if (k >= 0) return stepArg();
      if (t.h.t === 'lam') {
        if (t.h.ps.length !== t.args.length) return arity('lambda', t.h.ps.length, t.args.length);
        return { term: subst(t.h.body, new Map(t.h.ps.map((p, i) => [p, t.args[i]]))), rule: 'substitute the argument' + (t.args.length > 1 ? 's' : '') + ' into the lambda\'s body' };
      }
      if (t.h.t !== 'id') return { error: 'function call: expected a function after the open parenthesis, but received ' + print(t.h) };
      return applyPrim(t, W);
    }
    case 'cond': {
      if (!t.cl.length) return { error: 'cond: all question results were false' };
      const c = t.cl[0], more = t.cl.slice(1);
      if (!c.q) return { term: c.a, rule: 'cond: else gives its answer' };
      if (isVal(c.q, W)) {
        if (c.q.v === true) return { term: c.a, rule: 'cond: the first question is true, so take its answer' };
        if (c.q.v === false) return more.length ? { term: { t: 'cond', cl: more }, rule: 'cond: drop the clause whose question is false' } : { error: 'cond: all question results were false' };
        return { error: 'cond: question result is not true or false: ' + print(c.q) };
      }
      return inside([c.q], 0, ([q]) => ({ t: 'cond', cl: [{ q, a: c.a }].concat(more) }));
    }
    case 'and': case 'or': {
      const stop = t.t === 'or';
      for (let i = 0; i < t.args.length; i++) {
        const a = t.args[i];
        if (!isVal(a, W)) return inside(t.args, i, args => ({ t: t.t, args }));
        if (a.v !== true && a.v !== false) return { error: t.t + ': question result is not true or false: ' + print(a) };
        if (a.v === stop) return { term: V(stop), rule: t.t + ': a ' + stop + ' argument decides it' };
      }
      return { term: V(!stop), rule: t.t + ': every argument is ' + !stop };
    }
    case 'local': {
      const k = W.n++, names = new Map(t.defs.map(d => [d.name, d.name + '_' + k]));
      names.forEach((to, from) => W.fresh.set(to, from));
      const m = new Map(Array.from(names, ([from, to]) => [from, ID(to)]));
      return { term: subst(t.body, m), defs: t.defs.map(d => Object.assign(substDef(d, m), { name: names.get(d.name) })), rule: 'local: rename its definitions, lift them to the top, and keep the body' };
    }
  }
}

/* A state is the lifted definitions and the expression. `need` names the definitions this step made or changed. */
function trace(defs, expr, o) {
  const W = world(defs, o || {}), out = [{ defs: [], expr: toTerm(read(expr).forms[0]), need: [] }];
  const settle = d => { if (d.ps) W.fns.set(d.name, d); else if (isVal(d.body, W)) W.consts.set(d.name, d.body); };
  for (let k = 0; k < 300; k++) {
    const s = out[out.length - 1]; W.lifted = s.defs;
    const i = s.defs.findIndex(d => !d.ps && !isVal(d.body, W));
    const r = step(i >= 0 ? s.defs[i].body : s.expr, W);
    if (!r) break;
    if (r.error) { out.push({ error: r.error }); break; }
    const up = r.defs || [];
    let list = s.defs.slice(), need = up.map(d => d.name), ex = s.expr;
    if (i >= 0) { const d = { name: s.defs[i].name, ps: null, body: r.term }; list.splice(i, 1, ...up, d); need.push(d.name); }
    else { list = list.concat(up); ex = r.term; }
    // in order, stopping at the first constant that still needs work: those below it can't be used yet
    list.filter(d => d.ps).forEach(settle);
    for (const d of list) { if (!d.ps && !isVal(d.body, W)) break; settle(d); }
    out.push({ defs: list, expr: ex, need, rule: r.rule });
  }
  out.W = W;
  return out;
}

/* ---------------- printing ---------------- */
function print(t) {
  switch (t.t) {
    case 'v': return show(t.v);
    case 'id': return t.name;
    case 'lam': return '(lambda (' + t.ps.join(' ') + ') ' + print(t.body) + ')';
    case 'app': return '(' + [t.h].concat(t.args).map(print).join(' ') + ')';
    case 'cond': return '(cond ' + t.cl.map(c => '[' + (c.q ? print(c.q) : 'else') + ' ' + print(c.a) + ']').join(' ') + ')';
    case 'and': case 'or': return '(' + [t.t].concat(t.args.map(print)).join(' ') + ')';
    case 'local': return '(local [' + t.defs.map(printDef).join(' ') + '] ' + print(t.body) + ')';
  }
}
const printDef = d => '(define ' + (d.ps ? '(' + [d.name].concat(d.ps).join(' ') + ')' : d.name) + ' ' + print(d.body) + ')';
// the same, broken over lines when it's long
const WIDTH = 78;
function pretty(t, ind) {
  const one = print(t); if (one.length + ind <= WIDTH) return one;
  const nl = n => '\n' + ' '.repeat(n);
  switch (t.t) {
    case 'cond': return '(cond ' + t.cl.map(c => { const q = c.q ? print(c.q) : 'else', s = '[' + q + ' ' + print(c.a) + ']'; return s.length + ind + 6 <= WIDTH ? s : '[' + q + nl(ind + 7) + pretty(c.a, ind + 7) + ']'; }).join(nl(ind + 6)) + ')';
    case 'lam': return '(lambda (' + t.ps.join(' ') + ')' + nl(ind + 2) + pretty(t.body, ind + 2) + ')';
    case 'local': return '(local [' + t.defs.map(d => prettyDef(d, ind + 8)).join(nl(ind + 8)) + ']' + nl(ind + 2) + pretty(t.body, ind + 2) + ')';
    case 'app': case 'and': case 'or': {
      const h = t.t === 'app' ? t.h : ID(t.t);
      if (h.t === 'id') { const n = ind + h.name.length + 2; return '(' + h.name + ' ' + t.args.map(a => pretty(a, n)).join(nl(n)) + ')'; }
      return '(' + [h].concat(t.args).map(a => pretty(a, ind + 1)).join(nl(ind + 1)) + ')';
    }
  }
  return one;
}
function prettyDef(d, ind) { const one = printDef(d); return one.length + ind <= WIDTH ? one : '(define ' + (d.ps ? '(' + [d.name].concat(d.ps).join(' ') + ')' : d.name) + '\n' + ' '.repeat(ind + 2) + pretty(d.body, ind + 2) + ')'; }
// a state as the model answer shows it: the definitions that are new, changed or unfinished, then the expression
function stateText(s, W) {
  if (s.error) return 'ERROR';
  const busy = s.defs.findIndex(d => !d.ps && !isVal(d.body, W));
  return s.defs.filter((d, i) => s.need.includes(d.name) || (busy >= 0 && i >= busy && !d.ps)).map(d => prettyDef(d, 0)).concat(pretty(s.expr, 0)).join('\n');
}

/* ---------------- reading someone's steps ---------------- */
// a step is any definitions followed by one expression: [{defs, expr} | {error: true} | {bad, src}]
const ARROW = /^[ \t]*(?:⇒|=>|→|->|\d+[.)](?=\s))[ \t]*/;
function readSteps(text) {
  const lines = String(text || '').split('\n'), src = lines.map(l => l.replace(ARROW, '')).join('\n');
  const group = forms => {
    const out = []; let defs = [];
    for (const f of forms) {
      if (f.type === 'id' && ['⇒', '=>', '→', '->'].includes(f.name)) continue;
      if (f.type === 'list' && f.items[0] && f.items[0].name === 'define') { defs.push(toDef(f, new Set())); continue; }
      out.push(f.type === 'id' && /^error\b/i.test(f.name) ? { error: true, defs: [] } : { defs, expr: toTerm(f) }); defs = [];
    }
    if (defs.length) out.push({ defs, bad: 'These definitions need the expression written under them.' });
    return out;
  };
  // "ERROR: some message" is fine: the message isn't Racket
  const clean = src.replace(/^(\s*error)\b.*$/gim, '$1');
  try { return group(read(clean).forms); } catch (e) {}
  // something doesn't read: take it one step at a time, so one slip doesn't cost the rest
  const chunks = []; lines.forEach((l, i) => { const t = clean.split('\n')[i]; if (!chunks.length || ((ARROW.test(l) || /^\S/.test(l)) && !/^\(define/.test(chunks[chunks.length - 1].trim().split('\n').pop()))) chunks.push(t); else chunks[chunks.length - 1] += '\n' + t; });
  return [].concat(...chunks.filter(c => c.trim()).map(c => { try { return group(read(c).forms); } catch (e) { return [{ bad: e.message, src: c.trim() }]; } }));
}

/* ---------------- comparing ---------------- */
// the same term, where a fresh name may be any new name that starts with the old name and an underscore
function same(a, b, W, m) {
  if (a.t !== b.t) return false;
  const all = (x, y) => x.length === y.length && x.every((p, i) => same(p, y[i], W, m));
  switch (a.t) {
    case 'v': return hasInexact(a.v) === hasInexact(b.v) && equalish(a.v, b.v);
    case 'id': {
      if (!W.fresh.has(a.name)) return a.name === b.name;
      if (m.has(a.name)) return m.get(a.name) === b.name;
      const ok = b.name.startsWith(W.fresh.get(a.name) + '_') && !Array.from(m.values()).includes(b.name);
      if (ok) m.set(a.name, b.name);
      return ok;
    }
    case 'lam': return a.ps.join(' ') === b.ps.join(' ') && same(a.body, b.body, W, m);
    case 'app': return same(a.h, b.h, W, m) && all(a.args, b.args);
    case 'cond': return a.cl.length === b.cl.length && a.cl.every((c, i) => !c.q === !b.cl[i].q && (!c.q || same(c.q, b.cl[i].q, W, m)) && same(c.a, b.cl[i].a, W, m));
    case 'and': case 'or': return all(a.args, b.args);
    case 'local': return a.defs.length === b.defs.length && a.defs.every((d, i) => d.name === b.defs[i].name && sameDef(d, b.defs[i], W, m)) && same(a.body, b.body, W, m);
  }
  return false;
}
function sameDef(a, b, W, m) { return !a.ps === !b.ps && (!a.ps || a.ps.join(' ') === b.ps.join(' ')) && same(a.body, b.body, W, m); }
// null if g is the state s, otherwise what's different
function differ(g, s, W) {
  if (g.bad) return g.bad;
  if (s.error || g.error) return s.error && g.error ? null : s.error ? 'This step causes an error.' : 'This step doesn\'t cause an error.';
  const m = new Map();
  if (!same(s.expr, g.expr, W, m)) return 'The expression is different.';
  const used = new Set();
  for (const d of g.defs) {
    const c = s.defs.find(x => {
      if (used.has(x.name)) return false;
      const k = new Map(m); if (!same(ID(x.name), ID(d.name), W, k) || !sameDef(x, d, W, k)) return false;
      k.forEach((v, key) => m.set(key, v)); return true;
    });
    if (!c) return 'The definition of `' + d.name + '` is different.';
    used.add(c.name);
  }
  const gone = s.need.filter(n => !used.has(n));
  return gone.length ? 'The expression is right, but the definition of ' + gone.map(n => '`' + n + '`').join(' and ') + ' is missing.' : null;
}

/* Every step: line the written steps up with the real ones, so a skipped or wrong one costs only itself. */
function markAll(defs, expr, o, text) {
  const given = readSteps(text);
  const run = opts => {
    const tr = trace(defs, expr, Object.assign({}, o, opts)), W = tr.W, hit = new Array(tr.length).fill(null), extra = [];
    let at = 0;
    given.forEach((g, gi) => {
      if (gi === 0 && !g.bad && !differ(g, tr[0], W)) return;   // copied the starting expression
      let j = at + 1, why = null;
      while (j < tr.length && differ(g, tr[j], W)) { if (j === at + 1) why = differ(g, tr[j], W); j++; }
      if (j < tr.length) { hit[j] = g; at = j; } else extra.push({ g, after: at, why: at + 1 >= tr.length ? 'The evaluation had already finished.' : why });
    });
    return { tr, W, hit, extra, right: hit.filter(Boolean).length, total: tr.length - 1 };
  };
  const a = run({}); if (a.right === a.total && !a.extra.length) return a;
  const b = run({ argsFirst: true });
  return b.right > a.right ? b : a;
}
/* One step in its own box. */
function markOne(defs, expr, o, k, text) {
  const given = readSteps(text), out = { blank: !given.length };
  let first = null;
  for (const opts of [{}, { argsFirst: true }]) {
    const tr = trace(defs, expr, Object.assign({}, o, opts)), s = k === 'last' ? tr[tr.length - 1] : tr[k];
    const why = !given.length ? 'No answer.' : given.length > 1 ? 'Write exactly one step here.' : differ(given[0], s, tr.W);
    if (!first) first = { why, want: stateText(s, tr.W), rule: s.rule || '' };
    if (!why) return Object.assign(out, { ok: true, want: stateText(s, tr.W), rule: s.rule || '' });
  }
  return Object.assign(out, { ok: false }, first);
}
const givenText = g => g.src !== undefined ? g.src : g.error ? 'ERROR' : (g.defs || []).map(printDef).concat(g.expr ? print(g.expr) : []).join('\n');

CS.steps = { trace, print, stateText, markAll, markOne, readSteps, givenText };
})(typeof window !== 'undefined' ? window : globalThis);
