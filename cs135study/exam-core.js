/* Shared by the practice finals: topics, pictures, and marking. Each exam is a file of questions and model
   answers that calls addExam (exam-2026.js, exam-trees.js, exam-functions.js). The page is exam.html.
   Needs lab-engine.js and exam-steps.js. */
(function (G) {
'use strict';
const CS = G.CS;
const { read, show, listToArray, isList, isNum, isFn, EMPTY } = CS;
const t = (call, label, ok) => ({ call, label, ok });

/* ---------------- topics: what each mark is for ---------------- */
const TOPICS = {
  sort: { name: 'Sorting', read: ['l18-6', 'l18-4', 'l14-6', 'l08-4'], lab: ['r69', 'r70', 'r21'],
    tip: 'Sorting by anything other than the values themselves means passing `sort` a `lambda` that compares two elements.' },
  history: { name: 'History of computing', read: ['l22-1', 'l22-2', 'l22-3', 'l22-4', 'l23-1'], lab: ['r84', 'r85'],
    tip: 'Learn one line per person: who they were and the one thing the course credits them with.' },
  notation: { name: 'List notation', read: ['l08-1', 'l05-1', 'l15-5'], lab: ['r16', 'r43', 'r60'],
    tip: 'Write each nested list in both `cons` and `list` form until you can switch without thinking.' },
  mixed: { name: 'Comparing mixed data', read: ['l05-3', 'l03-3', 'l15-4'], lab: ['r17', 'r58'],
    tip: 'When a value can be a number or a symbol, ask which one it is before you compare.' },
  recipe: { name: 'Purposes and contracts', read: ['dr-2', 'dr-3', 'l17-6'], lab: ['r09', 'r67'],
    tip: 'These are the cheapest marks on the paper. Read the bold text in the question before you move on.' },
  allpairs: { name: 'Building all pairs', read: ['l11-3', 'l19-5', 'l09-3'], lab: ['r42', 'r31'],
    tip: 'Pair the first element with everything after it, then `append` the answer for the rest.' },
  assoc: { name: 'Association lists', read: ['l12-7', 'l12-6', 'l11-1'], lab: ['r48', 'r49'],
    tip: 'Insert and look up share one shape: empty, key matches the first entry, otherwise recur on the rest.' },
  trees: { name: 'General trees', read: ['l15-1', 'l15-2', 'l14-5'], lab: ['r58', 'r59'],
    tip: 'Write two functions that call each other: one for a tree, one for a list of trees.' },
  random: { name: 'Random numbers', read: ['l21-3', 'l19-2'], lab: ['r82', 'r83'],
    tip: '`(random n)` produces 0 to n − 1, so shift the range with `add1` or `+`.' },
  strings: { name: 'Strings and characters', read: ['l12-4', 'l12-3', 'l17-5'], lab: ['r44', 'r75', 'r46'],
    tip: 'Turn the string into a list of characters first; after that it is an ordinary list problem.' },
  alf: { name: 'Abstract list functions', read: ['l19-1', 'l19-4', 'l19-5', 'l19-8'], lab: ['r72', 'r73', 'r74', 'r76', 'r77'],
    tip: 'For `foldr`, decide what the base is and what one element does to the answer for the rest.' },
  combine: { name: 'Combining functions', read: ['l19-7', 'l18-5'], lab: ['r71', 'r49', 'r77'],
    tip: 'Write the plan as a chain of steps in words, then match each step to a function you already have.' },
  bt: { name: 'Binary trees', read: ['l13-3', 'l13-4', 'l13-2'], lab: ['r52', 'r54', 'r51'],
    tip: 'Say what the answer is for `empty`, then what one node does with the answers from its two subtrees. A leaf has two empty children; a node with one child is not a leaf.' },
  bst: { name: 'Binary search trees', read: ['l13-6', 'l13-7', 'l13-8'], lab: ['r53', 'r51'],
    tip: 'The ordering property is about whole subtrees, so one comparison with the root tells you which side you can ignore.' },
  exprs: { name: 'Expression trees', read: ['l15-3', 'l18-2', 'l14-5'], lab: ['r59', 'r58'],
    tip: 'Write one function for an expression and one for a list of expressions. The base case for the list depends on the operator.' },
  graphs: { name: 'Functions on graphs', read: ['l20-2', 'l20-3', 'l20-1'], lab: ['r79', 'r78'],
    tip: 'A graph is an association list, so most questions are a `map` or `filter` over its entries. Looking backwards along an arrow means reading the whole list.' },
  paths: { name: 'Searching a graph', read: ['l20-4', 'l20-6', 'l20-1'], lab: ['r80', 'r78'],
    tip: 'Use a pair of functions, one for a node and one for a list of nodes. If there can be a cycle, also carry a list of the nodes you have seen.' },
  implicit: { name: 'Implicit graphs and backtracking', read: ['l20-5', 'l20-4'], lab: ['r81', 'r80'],
    tip: 'Decide what one configuration is, how to tell that it is finished, and how to list the next ones. The search itself hardly changes.' },
  stepping: { name: 'Stepping local and lambda', read: ['l16-3', 'l17-2', 'l17-3', 'l19-8'], lab: ['r61', 'r64', 'r04'],
    tip: 'Do one thing per line. A `local` is renamed and lifted in one step, and with lambda a function\'s name becomes its lambda before anything is substituted.' },
  tracing: { name: 'Working out what code produces', read: ['l19-4', 'l17-3', 'l16-1', 'l19-6'], lab: ['r72', 'r64', 'r61'],
    tip: 'For a fold, write the value after each element. For nested functions, ask which definition each name refers to.' },
  makers: { name: 'Functions that produce functions', read: ['l17-3', 'l18-1', 'l17-4'], lab: ['r65', 'r71', 'r64'],
    tip: 'Parameters known when the function is made go in the `define`; the ones that arrive later go in the `lambda`.' },
  hcontracts: { name: 'Contracts for higher-order functions', read: ['l17-6', 'dr-3', 'l17-4'], lab: ['r67', 'r09'],
    tip: 'Give every value a letter, then use the same letter wherever the same kind of value turns up.' },
  speed: { name: 'Efficiency', read: ['l08-4', 'l08-5', 'l16-4'], lab: ['r25', 'r26'],
    tip: 'Count how many times each element is handled, and look for a recursive call that is written twice.' },
  theory: { name: 'Computability and randomness', read: ['l23-2', 'l22-2', 'l22-3', 'l21-1'], lab: ['r85', 'r84', 'r83'],
    tip: 'Know what has been proved impossible, who proved it, and what randomness can and can\'t add.' }
};

// headings of the guide sections and lab problems the topics link to
const READS = {
  'dr-2': ['Recipe 2', 'Writing the purpose'],
  'dr-3': ['Recipe 3', 'Writing the contract and Requires'],
  'l03-3': ['L03.3', 'Symbols: Sym, symbol?, symbol=?'],
  'l05-1': ['L05.1', 'The list operations'],
  'l05-3': ['L05.3', 'Design recipe with composite data: playing cards'],
  'l08-1': ['L08.1', 'List abbreviations'],
  'l08-4': ['L08.4', 'Linear vs quadratic vs exponential'],
  'l08-5': ['L08.5', 'Recognizing and fixing exponential blow-up'],
  'l09-3': ['L09.3', 'Appending one list to another'],
  'l11-1': ['L11.1', 'A list of points: polygon perimeter'],
  'l11-3': ['L11.3', 'Subsets: solve the rest, then expand with the first'],
  'l12-3': ['L12.3', 'Converting between strings and lists of characters'],
  'l12-4': ['L12.4', 'Processing strings as lists of characters'],
  'l12-6': ['L12.6', 'The dictionary abstract data type'],
  'l12-7': ['L12.7', 'Association lists'],
  'l13-2': ['L13.2', 'Binary trees: data definition and helpers'],
  'l13-3': ['L13.3', 'Structural recursion and the rules for binary trees'],
  'l13-4': ['L13.4', 'Functions that consume and produce binary trees'],
  'l13-6': ['L13.6', 'Binary search trees: the ordering property and searching'],
  'l13-7': ['L13.7', 'Adding to a binary search tree, and why shape matters'],
  'l13-8': ['L13.8', 'A dictionary in a BST'],
  'l14-5': ['L14.5', 'Mutual recursion'],
  'l14-6': ['L14.6', 'Merge sort'],
  'l15-1': ['L15.1', 'Nested lists as trees: NTree'],
  'l15-2': ['L15.2', 'The NTree question bank'],
  'l15-3': ['L15.3', 'Expression trees: eval and apply'],
  'l15-4': ['L15.4', 'Atoms and (listof Any)'],
  'l15-5': ['L15.5', 'Reading quote notation'],
  'l16-1': ['L16.1', 'Writing a local definition'],
  'l16-3': ['L16.3', 'Stepping a local: α-conversion'],
  'l16-4': ['L16.4', 'Efficiency: compute once, use twice'],
  'l17-2': ['L17.2', 'Stepping: β-reduction'],
  'l17-3': ['L17.3', 'Functions that produce functions'],
  'l17-4': ['L17.4', 'Functions that consume functions'],
  'l17-5': ['L17.5', 'filter'],
  'l17-6': ['L17.6', 'Reading contracts for higher-order functions'],
  'l18-1': ['L18.1', 'Lists of functions'],
  'l18-2': ['L18.2', 'Expression trees that store functions'],
  'l18-4': ['L18.4', 'Stable sorting'],
  'l18-5': ['L18.5', 'Sorting on several keys'],
  'l18-6': ['L18.6', 'The built-in sort'],
  'l19-1': ['L19.1', 'The five abstract list functions'],
  'l19-2': ['L19.2', 'build-list'],
  'l19-4': ['L19.4', 'foldr'],
  'l19-5': ['L19.5', 'Building lists with foldr'],
  'l19-6': ['L19.6', 'foldl, and foldr vs. foldl'],
  'l19-7': ['L19.7', 'Combining them'],
  'l19-8': ['L19.8', '"Without recursion", and stepping'],
  'l20-1': ['L20.1', 'Graph terminology'],
  'l20-2': ['L20.2', 'Representing a graph: adjacency lists'],
  'l20-3': ['L20.3', 'Functions that consume graphs'],
  'l20-4': ['L20.4', 'Finding a path in a DAG'],
  'l20-5': ['L20.5', 'Backtracking in implicit graphs'],
  'l20-6': ['L20.6', 'Graphs with cycles'],
  'l21-1': ['L21.1', 'True randomness and pseudorandomness'],
  'l21-3': ['L21.3', 'Using random'],
  'l22-1': ['L22.1', 'Calculation'],
  'l22-2': ['L22.2', 'Hilbert\'s three questions'],
  'l22-3': ['L22.3', 'The lambda calculus'],
  'l22-4': ['L22.4', 'The birth of computer science, and programming'],
  'l23-1': ['L23.1', 'Turing machines'],
  'l23-2': ['L23.2', 'The halting problem']
};
const LABS = {
  r04: 'Every step of a cond',
  r09: 'A precise contract',
  r16: 'first, rest and friends',
  r17: 'Scoring a hand',
  r21: 'Sort by length (stable)',
  r25: 'How fast does it grow?',
  r26: 'Big-O true or false',
  r31: 'Symmetric difference',
  r42: 'All pairs',
  r43: 'Lists of lists',
  r44: 'Counting a character',
  r46: 'Replace the spaces',
  r48: 'Bump a count',
  r49: 'Word counts',
  r51: 'Reading a tree',
  r52: 'Nodes with one child',
  r53: 'A range of a search tree',
  r54: 'Walking around a tree',
  r58: 'Every string, however deep',
  r59: 'A new operator for eval',
  r60: 'Quoted lists',
  r61: 'Which x?',
  r64: 'Functions as values',
  r65: 'A function that makes filters',
  r67: 'A contract with functions in it',
  r69: 'Sorting',
  r70: 'Short words first',
  r71: 'A pipeline of functions',
  r72: 'What does it produce?',
  r73: 'Pick the right tool',
  r74: 'Order total',
  r75: 'Acronyms',
  r76: 'Checkerboard',
  r77: 'Longest streak',
  r78: 'Reading a graph',
  r79: 'No way in',
  r80: 'Can you get there?',
  r81: 'Exact change',
  r82: 'Random in a range',
  r83: 'Chance',
  r84: 'Who was it?',
  r85: 'Turing machines'
};

/* ---------------- pictures ---------------- */
const svg = (w, h, label, body) => '<div class="fig"><svg viewBox="0 0 ' + w + ' ' + h + '" style="max-width:' + w + 'px" role="img" aria-label="' + label + '">' + body + '</svg></div>';
const node = (x, y, s) => '<circle cx="' + x + '" cy="' + y + '" r="18"/><text x="' + x + '" y="' + (y + 5) + '">' + s + '</text>';
// a binary tree, as [label, left, right] or null for empty
function treePicture(bt, label) {
  let col = 0, deep = 0, lines = '', nodes = '';
  const place = (n, d) => {
    if (!n) return null;
    const l = place(n[1], d + 1), x = 30 + 46 * col++, r = place(n[2], d + 1), y = 28 + 62 * d;
    deep = Math.max(deep, d);
    [l, r].forEach(c => { if (c) lines += '<line x1="' + x + '" y1="' + y + '" x2="' + c[0] + '" y2="' + c[1] + '"/>'; });
    nodes += node(x, y, n[0]);
    return [x, y];
  };
  place(bt, 0);
  return svg(60 + 46 * (col - 1), 56 + 62 * deep, label, lines + nodes);
}
// a graph: at = {A: [x, y], ...}, edges = ['AB', 'AC', ...]
let arrows = 0;
function graphPicture(w, h, at, edges, label) {
  const id = 'arrow' + arrows++;
  const lines = edges.map(([a, b]) => {
    const [x1, y1] = at[a], [x2, y2] = at[b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d, f = v => v.toFixed(1);
    return '<line x1="' + f(x1 + ux * 18) + '" y1="' + f(y1 + uy * 18) + '" x2="' + f(x2 - ux * 20) + '" y2="' + f(y2 - uy * 20) + '" marker-end="url(#' + id + ')"/>';
  }).join('');
  return svg(w, h, label, '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 1 L9 5 L0 9 z"/></marker></defs>' + lines + Object.keys(at).map(k => node(at[k][0], at[k][1], k)).join(''));
}

/* ---------------- comparisons where order doesn't matter ---------------- */
const key = (a, b) => { const x = show(a), y = show(b); return x < y ? -1 : x > y ? 1 : 0; };
const norm = v => listToArray(v).slice().sort(key);
const sameBag = (a, b) => isList(a) && isList(b) && norm(a).map(show).join('|') === norm(b).map(show).join('|');
const noEmpty = v => !(isList(v)) || (v !== EMPTY && listToArray(v).every(noEmpty));
/* ---------------- working with the source of an answer ---------------- */
// remove comments and line breaks, so code can sit in front of the answer without moving its line numbers
function oneLine(src) {
  let out = '', i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === '"') { let j = i + 1; while (j < src.length && src[j] !== '"') j += src[j] === '\\' ? 2 : 1; out += src.slice(i, j + 1); i = j + 1; continue; }
    if (c === '#' && src[i + 1] === '\\') { out += src.slice(i, i + 3); i += 3; continue; }
    if (c === ';') { while (i < src.length && src[i] !== '\n') i++; continue; }
    out += c === '\n' ? ' ' : c; i++;
  }
  return out.replace(/ {2,}/g, ' ').trim();
}
const isBlank = src => !oneLine(src || '').trim();
const tryRead = src => { try { return read(src).forms; } catch (e) { return null; } };
// name -> {text, uses, fn} for each top-level define
function defsOf(src) {
  const out = new Map();
  (tryRead(src) || []).forEach(f => {
    if (f.type !== 'list' || !f.items[0] || f.items[0].name !== 'define' || !f.items[1]) return;
    const h = f.items[1], name = h.type === 'list' ? (h.items[0] || {}).name : h.name;
    if (name) out.set(name, { text: oneLine(src.slice(f.s, f.e)), uses: namesIn(f), fn: h.type === 'list' || /^\(define \S+ \((lambda|λ)/.test(oneLine(src.slice(f.s, f.e))) });
  });
  return out;
}
function namesIn(n, acc) { acc = acc || new Set(); if (n.type === 'id') acc.add(n.name); else if (n.type === 'list') n.items.forEach(c => namesIn(c, acc)); return acc; }
// the definitions an answer needs but doesn't contain, looked up in the given pools in order
function supportFor(src, pools) {
  const own = defsOf(src), got = new Map(), todo = [];
  (tryRead(src) || []).forEach(f => todo.push(...namesIn(f)));
  while (todo.length) {
    const n = todo.pop();
    if (own.has(n) || got.has(n)) continue;
    const pool = pools.find(p => p.has(n));
    if (!pool) continue;
    const d = pool.get(n); got.set(n, d); todo.push(...d.uses);
  }
  // functions first: a constant may be computed with them
  const list = Array.from(got.values()).reverse();
  return { text: list.filter(d => d.fn).concat(list.filter(d => !d.fn)).map(d => d.text).join(' '), names: Array.from(got.keys()) };
}
// add or remove closing brackets, one top-level form at a time; null if that isn't the problem
function fixBrackets(src) {
  if (tryRead(src)) return null;
  const chunks = []; let cur = [];
  src.split('\n').forEach(l => { if (/^[(;]/.test(l) && cur.length) { chunks.push(cur); cur = []; } cur.push(l); });
  chunks.push(cur);
  const out = chunks.map(c => {
    const text = c.join('\n'), open = []; let res = '', i = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"') { let j = i + 1; while (j < text.length && text[j] !== '"') j += text[j] === '\\' ? 2 : 1; res += text.slice(i, j + 1); i = j + 1; continue; }
      if (ch === '#' && text[i + 1] === '\\') { res += text.slice(i, i + 3); i += 3; continue; }
      if (ch === ';') { while (i < text.length && text[i] !== '\n') res += text[i++]; continue; }
      if (ch === '(' || ch === '[') { open.push(ch === '(' ? ')' : ']'); res += ch; }
      else if (ch === ')' || ch === ']') { if (open.length) res += open.pop(); }
      else res += ch;
      i++;
    }
    if (!open.length) return res;
    const tail = /\s*$/.exec(res)[0];
    return res.slice(0, res.length - tail.length) + open.reverse().join('') + tail;
  }).join('\n');
  return tryRead(out) ? out : null;
}
/* ---------------- an exam ---------------- */
const BANS = ['char<=?', 'char>?', 'char>=?', 'string<=?', 'string>?', 'string>=?'];
const CONSTRUCTS = `( ) [ ] + - * / = < > <= >= ; '
abs acos add1 and append asin atan boolean? build-list char? char=?
char<? check-expect check-within cond cons cons? cos define e else
empty empty? even? exp expt false filter first foldl foldr inexact?
lambda length list list? local log map max min not number? odd? or
pi quotient random remainder rest reverse second sin sort sqr sqrt
string? string=? string<? string->list list->string string-append
sub1 symbol? symbol=? tan third true zero?`;
const half = x => Math.round(x * 2) / 2;
const listing = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const commentLines = src => src.split('\n').filter(l => /^\s*;/.test(l)).map(l => l.replace(/^\s*;+\s?/, '').trim()).filter(Boolean);
const bracketNote = cut => 'The brackets didn\'t match. It was marked with them fixed' + (cut ? ', for ' + (cut === 1 ? '1 mark' : cut + ' marks') + ' off.' : '.');
// Passing tests that a constant answer such as false would also pass earn nothing.
function freeTests(tests) {
  const count = {}; tests.forEach(x => { count[x.expected] = (count[x.expected] || 0) + 1; });
  const most = Math.max(...Object.values(count));
  return most > 1 ? most : 0;
}

/* cfg: {id, title, blurb, minutes, QUESTIONS, REF: name -> model answer, givens: [source], scheme: [extra lines for "How it's marked"]}
   Kinds of part: code (a function, run against hidden tests), expr (an expression with restrictions), sim (random, judged
   by running it many times), value, contract and step (one box per item), pick (choose the true statements), match. */
function makeExam(cfg) {
const { QUESTIONS, REF } = cfg;
const PARTS = new Map();
QUESTIONS.forEach(q => q.parts.forEach(p => { p.q = q.n; p.letter = q.parts.length > 1 ? p.id.slice(-1) : ''; PARTS.set(p.id, p); }));
// which part each required function belongs to
const HOME = {}; PARTS.forEach(p => { if (p.kind === 'code') HOME[p.name] = p.id; });
const REFPOOL = new Map(); Object.values(REF).forEach(src => defsOf(src).forEach((d, n) => REFPOOL.set(n, d)));
// definitions the exam supplies, for borrowed functions that rely on them
const GIVENS = defsOf((cfg.givens || []).join('\n'));
const specs = new Map();
function specFor(part) {
  if (specs.has(part.id)) return specs.get(part.id);
  const given = part.given ? oneLine(part.given) + ' ' : '';
  const s = supportFor(REF[part.name], [defsOf(part.given), GIVENS, REFPOOL]);
  const extra = s.names.filter(n => !defsOf(part.given).has(n));
  const ref = given + extra.map(n => (GIVENS.get(n) || REFPOOL.get(n)).text).join(' ') + '\n' + REF[part.name];
  const spec = { id: cfg.id + '-' + part.id, kind: 'write', isl: true, level: 23, title: part.name, fns: [{ name: part.name }], ref, tests: part.tests, same: part.same, valid: part.valid, shrink: part.shrink,
    rules: part.noRec ? 'none' : 'any', bans: BANS, banWhy: 'it isn\'t on this exam\'s list of allowed constructs.' };
  specs.set(part.id, spec);
  return spec;
}
// Tests the code in the starter already passes earn nothing either ("find the mistake" questions).
const bases = new Map();
function testFraction(part, tests) {
  if (!bases.has(part.id)) bases.set(part.id, part.fix ? new Set(runCode(part, part.starter, []).tests.filter(x => x.pass).map(x => x.call)) : null);
  const base = bases.get(part.id), free = Math.max(freeTests(tests), base ? base.size : 0), passed = tests.filter(x => x.pass).length;
  return Math.max(0, (passed - free) / (tests.length - free));
}
// Other answers this one may call: not from other questions when recursion is off, as the exam says.
function otherAnswers(part, answers) {
  const pool = new Map();
  PARTS.forEach(p => {
    if (p.kind !== 'code' || p.id === part.id || (part.noRec && p.q !== part.q)) return;
    const src = answers[p.id]; if (!src) return;
    defsOf(tryRead(src) ? src : fixBrackets(src) || '').forEach((d, n) => { if (!pool.has(n)) pool.set(n, d); });
  });
  return pool;
}
function runCode(part, src, pools) {
  const spec = specFor(part), given = defsOf(part.given), own = defsOf(src);
  const sup = supportFor(src, [given].concat(pools, part.noRec ? [] : [GIVENS]));
  // the question's own definitions are always there, unless the answer repeats them
  const missing = Array.from(given).filter(([n]) => !own.has(n) && !sup.names.includes(n)).map(([, d]) => d.text).join(' ');
  const before = [missing, sup.text].filter(Boolean).join(' ');
  const full = before ? before + ' ' + src : src, shift = full.length - src.length;
  const r = CS.grade.gradeWrite(Object.assign({}, spec, { from: shift }), full, { recipe: false });
  (r.marks || []).forEach(m => { if (m.s !== undefined) { m.s -= shift; m.e -= shift; } });
  r.marks = (r.marks || []).filter(m => m.kind !== 'uncovered' && !(m.s < 0));
  r.borrowed = sup.names.filter(n => !given.has(n) && !GIVENS.has(n));
  return r;
}
function markPurpose(part, src) {
  const said = commentLines(src).filter(l => !/(->|→)/.test(l) && !/^requires?\b/i.test(l)).join(' ');
  const words = said.split(/\s+/).filter(Boolean).length;
  if (!words) return { got: 0, msg: 'No purpose found. The question asks for one in bold.' };
  if (words < 4) return { got: part.purpose / 2, msg: 'The purpose is too short to say what the function produces.' };
  return { got: part.purpose, msg: 'Purpose included. Compare its wording with the model answer.' };
}
function markContract(part, src) {
  const c = part.contract, line = commentLines(src).find(l => /(->|→)/.test(l));
  if (!line) return { got: 0, msg: 'No contract found. The question asks for one in bold.' };
  const pc = CS.parseContract(line, c.types);
  if (pc.error) return { got: 0, msg: 'The contract can\'t be read: ' + pc.error };
  const cmp = CS.compareContract(pc, c.accept, c.types, c.params);
  if (cmp.ok && !pc.notes.length) return { got: c.marks, msg: 'The contract is right.' };
  return { got: c.marks / 2, msg: cmp.ok ? pc.notes[0] : 'The contract isn\'t quite right. A precise one is `' + part.name + ': ' + c.accept[0] + '`.' };
}

function markCode(part, answers) {
  const raw = answers[part.id] || '';
  const bonus = (part.purpose || 0) + (part.contract ? part.contract.marks : 0), max = part.marks - bonus;
  const out = { got: 0, max: part.marks, lost: [], notes: [], code: { got: 0, max } };
  if (untouched(part, raw)) out.blank = true;
  if (bonus) {
    const m = out.blank && !commentLines(raw).length ? { got: 0, msg: '' } : part.purpose ? markPurpose(part, raw) : markContract(part, raw);
    out.recipe = { got: m.got, max: bonus, msg: m.msg };
    if (m.got < bonus) out.lost.push({ why: out.blank ? 'blank' : 'recipe', marks: bonus - m.got });
  }
  if (out.blank) { out.lost.push({ why: 'blank', marks: max }); out.got = out.recipe ? out.recipe.got : 0; out.summary = isBlank(raw) ? 'No answer.' : 'Not changed.'; return out; }
  let src = raw, off = 0;
  const fixed = fixBrackets(raw);
  if (fixed) { src = fixed; off = 1; }
  // first with the functions you wrote elsewhere, then with correct ones: a mistake is only paid for once
  const mine = otherAnswers(part, answers), model = new Map(Array.from(REFPOOL).filter(([n]) => n !== part.name && (!part.noRec || (HOME[n] && PARTS.get(HOME[n]).q === part.q))));
  const score = r => r.tests && r.tests.length ? testFraction(part, r.tests) : 0;
  let r = runCode(part, src, [mine]);
  // also when yours calls something you didn't write (the first run then only says that it's missing), or when a
  // broken definition in another answer gets in the way (so the last try leaves your other answers out)
  for (const pools of [[model, mine], [model]]) {
    if (score(r) === 1) break;
    const r2 = runCode(part, src, pools);
    if (score(r2) > score(r) || (r2.tests.length && !r.tests.length)) r = Object.assign(r2, { ours: r2.borrowed.filter(n => model.has(n) && REF[n]) });
  }
  if (r.ours && r.ours.length) out.notes.push('Marked using our ' + listing(r.ours.map(n => '`' + n + '`')) + ', so a problem there isn\'t counted twice.');
  const f = score(r);
  out.result = r;
  let got = max * f, why = null;
  if (!r.tests.length) { why = r.verdict === 'syntax' ? 'syntax' : r.verdict === 'missing' ? 'missing' : 'crash'; }
  else if (f < 1) { const bad = r.tests.filter(x => !x.pass); why = bad.filter(x => x.error).length * 2 > bad.length ? 'crash' : 'wrong'; got = Math.min(half(got), max - 0.5); }
  if (why) out.lost.push({ why, marks: max - got });
  const stray = part.noRec && r.error && /^(\S+): this (function|variable) is not defined/.exec(r.error.msg);
  if (stray && PARTS.get(HOME[stray[1]])) out.notes.push('`' + stray[1] + '` is from another question. Question ' + part.q + ' doesn\'t let you reuse those.');
  const rules = (r.issues || []).filter(i => i.sev === 'error' && (i.cat === 'restriction' || (i.cat === 'rules' && part.noRec)));
  if (got && rules.length) {
    const cut = rules.some(i => i.cat === 'rules') ? 0 : half(got / 2);
    out.lost.push({ why: 'rules', marks: got - cut }); got = cut;
  }
  rules.forEach(i => out.notes.push(i.msg));
  if (off) { const cut = Math.min(off, got); if (cut) out.lost.push({ why: 'syntax', marks: cut }); got -= cut; out.notes.push(bracketNote(cut)); }
  (r.issues || []).filter(i => i.cat === 'efficiency' && i.sev === 'error').forEach(i => out.notes.push(i.msg + ' (No marks off: the question doesn\'t ask for speed.)'));
  out.code = { got, max };
  out.got = got + (out.recipe ? out.recipe.got : 0);
  const n = r.tests.length, k = r.tests.filter(x => x.pass).length;
  out.summary = n ? (k === n ? 'All ' + n + ' tests pass.' : k + ' of ' + n + ' tests pass' + (k && !f ? (part.fix ? ', no more than before you changed it.' : ', no more than one fixed answer would.') : '.')) : r.summary + '.';
  return out;
}

function markExpr(part, answers) {
  const raw = (answers[part.id] || '').trim(), out = { got: 0, max: part.marks, lost: [], notes: [] };
  const lose = (why, msg, marks) => { out.lost.push({ why, marks: marks || part.marks }); out.summary = msg; return out; };
  if (isBlank(raw)) { out.blank = true; return lose('blank', 'No answer.'); }
  if (part.value) {
    const g = CS.grade.gradeValue({ defs: part.defs, isl: true, parts: [{ expr: part.want }] }, [raw]).parts[0];
    if (!g.ok) return lose('wrong', g.msg || 'Not the right value.');
    out.got = part.marks; out.summary = 'Correct.'; return out;
  }
  let src = raw, off = 0;
  const fixed = fixBrackets(raw); if (fixed) { src = fixed; off = part.marks / 2; }
  const forms = tryRead(src);
  if (!forms) return lose('syntax', 'This can\'t be read as an expression.');
  if (forms.length !== 1) return lose('wrong', 'Give exactly one expression.');
  let bad = null;
  (function go(n) {
    if (bad) return;
    if (n.type === 'id' && !part.only.includes(n.name)) bad = '`' + n.name + '` isn\'t allowed here.';
    else if (n.type === 'quote' && (part.noQuote === 'all' || n.datum.type !== 'id')) bad = 'Quote notation isn\'t allowed here.';
    else if (part.noLiterals && ['num', 'str', 'char', 'bool'].includes(n.type)) bad = 'Use only ' + part.only.map(x => '`' + x + '`').join(', ') + '.';
    else if (n.type === 'list') n.items.forEach(go);
  })(forms[0]);
  if (bad) return lose('rules', bad);
  const L = CS.loadProgram(part.defs, { isl: true });
  const ev = s => { try { L.I.resetBudget(1e5); return L.I.evalSource(s); } catch (e) { return e; } };
  const v = ev(src), want = ev(part.want);
  if (v instanceof Error) return lose('crash', 'This causes an error: ' + v.message);
  if (!CS.sameResult(v, want)) return lose('wrong', 'This produces `' + show(v) + '`, not `' + show(want) + '`.');
  if (off) { out.got = part.marks - off; return lose('syntax', 'Right, but the brackets don\'t match.', off); }
  out.got = part.marks; out.summary = 'Correct.'; return out;
}

/* Random answers: run the code many times and judge the results. part.judge(run) gives {got, msgs, good}, where
   run(call, n) is n values of the call, or of the answer itself when call is null. */
function markSim(part, answers) {
  const raw = answers[part.id] || '', out = { got: 0, max: part.marks, lost: [], notes: [] };
  const lose = (why, msg, got) => { out.got = got || 0; out.lost.push({ why, marks: part.marks - out.got }); out.summary = msg; return out; };
  if (untouched(part, raw)) { out.blank = true; return lose('blank', 'No answer.'); }
  let src = raw, off = 0;
  const fixed = fixBrackets(raw); if (fixed) { src = fixed; off = 1; }
  if (part.given) src = oneLine(part.given) + ' ' + src;
  let broke = null, checked = false;
  const load = () => {
    const I = new CS.Interp({ isl: true }); let last;
    I.load(src); I.resetBudget(2e5); I.runProgram((n, v) => { last = v; });
    if (!checked) {
      checked = true;
      const spec = { isl: true, level: 23, bans: BANS, rules: part.noRec ? 'none' : 'any', fns: [] };
      const hit = CS.grade.lintRestrictions(src, I.an, spec).concat(part.noRec ? CS.grade.lintRecursion(src, I.an, spec) : []).find(i => i.sev === 'error');
      if (hit) { out.notes.push(hit.msg); broke = hit.cat; }
    }
    return { I, last };
  };
  const run = (call, n) => {
    const got = []; let P = null;
    for (let k = 0; k < n; k++) {
      if (call === null || !P) P = load();
      let v;
      if (call === null) { v = P.last; if (v === undefined) P.I.vals.forEach(x => { v = x; }); if (v === undefined) throw new CS.BSLError('NOTHING'); }
      else { P.I.resetBudget(2e5); v = P.I.evalSource(call); }
      got.push(v);
    }
    return got;
  };
  let J;
  try { J = part.judge(run); }
  catch (e) {
    const x = e instanceof CS.BSLError ? e : CS.wrapJsError(e);
    if (x.message === 'NOTHING') return lose('wrong', 'This doesn\'t produce a value.');
    if (part.name && new RegExp('^' + part.name.replace(/[?*+]/g, '\\$&') + ': this (function|variable) is not defined').test(x.message)) return lose('missing', 'There\'s no function named `' + part.name + '`.');
    return lose(x.kind === 'runtime' ? 'crash' : 'syntax', 'This causes an error: ' + x.message);
  }
  let got = J.got;
  if (broke) got = broke === 'rules' ? 0 : half(got / 2);
  if (off && got) { got = Math.max(0, got - off); out.notes.push(bracketNote(1)); }
  if (got === part.marks) { out.got = got; out.summary = J.good; return out; }
  return lose(broke ? 'rules' : J.msgs.length ? 'wrong' : 'syntax', J.msgs.length ? 'Not quite: ' + J.msgs.join(', and ') + '.' : 'Right, with a problem below.', got);
}

/* ---------------- several boxes: values, contracts, steps ---------------- */
// the part's boxes: [{marks, label}]. Every step in one box is a single item.
const itemMarks = p => p.items ? p.items.map(x => x.marks) : p.ask.map(() => p.marks / p.ask.length);
function fromItems(part, items) {   // items: [{ok, got, max, blank, ...}]
  const out = { got: 0, max: part.marks, lost: [], notes: [], items };
  items.forEach(x => { out.got += x.got; if (x.got < x.max) out.lost.push({ why: x.blank ? 'blank' : 'wrong', marks: x.max - x.got }); });
  const n = items.length, k = items.filter(x => x.got === x.max).length;
  out.blank = items.every(x => x.blank);
  out.summary = out.blank ? 'No answer.' : n === 1 ? (k ? 'Correct.' : items[0].got ? 'Partly right.' : 'Not right.') : k === n ? 'All ' + n + ' correct.' : k + ' of ' + n + ' correct.';
  return out;
}
function markValue(part, answers) {
  const a = answers[part.id] || [];
  return fromItems(part, part.items.map((it, i) => {
    const ans = (a[i] || '').trim(), o = { label: it.expr || it.q, given: ans, max: it.marks, got: 0, blank: !ans, why: it.why };
    let g;
    if (it.check) {   // any value with the right property: check gives a message if it's wrong
      g = { want: it.model, ok: false, msg: 'No answer.' };
      const forms = ans ? tryRead(ans) : null;
      if (ans && (!forms || forms.length !== 1 || !CS.grade.isValueForm(forms[0]))) g.msg = 'Give one value, such as a list of numbers.';
      else if (ans) { const I = new CS.Interp({ isl: true }); I.load(''); const msg = it.check(I.evalSource(ans)); g.ok = !msg; g.msg = msg; }
    } else g = CS.grade.gradeValue({ defs: part.defs, isl: true, parts: [{ expr: it.want || it.expr }] }, [ans]).parts[0];
    o.want = g.want;
    if (g.ok) { o.ok = true; o.got = it.marks; }
    else if (ans) o.msg = g.msg || '';
    return o;
  }));
}
function markContracts(part, answers) {
  const a = answers[part.id] || [];
  return fromItems(part, part.items.map((it, i) => {
    let ans = (a[i] || '').trim().replace(/^;+\s*/, ''); const o = { label: it.code, given: ans, max: it.marks, got: 0, blank: !ans, why: it.why, want: it.name + ': ' + it.accept[0] };
    if (!ans) return o;
    if (!/^[^\s()]+\s*:/.test(ans)) ans = it.name + ': ' + ans;
    const g = CS.grade.gradeContract({ fname: it.name, accept: it.accept, types: {}, paramNames: it.params }, ans);
    if (g.verdict === 'accepted') { o.ok = true; o.got = it.marks; return o; }
    // right shape, one type wrong: half
    const pc = CS.parseContract(ans, {}), best = CS.parseContract(it.accept[0], {}), can = p => p.params.concat([p.result]).map(x => CS.contractCanon({ params: [], result: x }));
    if (!pc.error && pc.params.length === best.params.length) { const x = can(pc), y = can(best); if (x.filter((c, k) => c !== y[k]).length <= 1) o.got = it.marks / 2; }
    o.msg = g.msgs.join(' ');
    return o;
  }));
}
function markSteps(part, answers) {
  const S = CS.steps, o = { lambda: part.lambda };
  if (part.ask !== 'all') {
    const a = answers[part.id] || [];
    return fromItems(part, part.ask.map((k, i) => {
      const g = S.markOne(part.defs, part.expr, o, k, a[i]), m = part.marks / part.ask.length;
      return { label: askLabel(part, i), given: (a[i] || '').trim(), max: m, got: g.ok ? m : 0, ok: g.ok, blank: g.blank, want: g.want, why: g.rule, msg: g.ok || g.blank ? '' : g.why };
    }));
  }
  const text = answers[part.id] || '', out = { got: 0, max: part.marks, lost: [], notes: [] };
  if (!text.trim()) { out.blank = true; out.lost.push({ why: 'blank', marks: part.marks }); out.summary = 'No answer.'; }
  const r = S.markAll(part.defs, part.expr, o, text);
  out.steps = []; r.extra.filter(x => x.after === 0).forEach(x => out.steps.push({ extra: true, given: S.givenText(x.g), msg: x.why }));
  r.tr.forEach((s, k) => {
    if (k) out.steps.push({ n: k, ok: !!r.hit[k], want: S.stateText(s, r.W) + (s.error ? ': ' + s.error : ''), rule: s.rule || '' });
    if (k) r.extra.filter(x => x.after === k).forEach(x => out.steps.push({ extra: true, given: S.givenText(x.g), msg: x.why }));
  });
  if (out.blank) return out;
  const f = r.right / r.total;
  out.got = f === 1 ? Math.max(half(part.marks - r.extra.length * 0.5), part.marks / 2) : Math.min(half(part.marks * f), part.marks - 0.5);
  if (out.got < part.marks) out.lost.push({ why: 'wrong', marks: part.marks - out.got });
  out.summary = f === 1 && !r.extra.length ? 'All ' + r.total + ' steps right.' : r.right + ' of ' + r.total + ' steps' + (r.extra.length ? ', and ' + r.extra.length + (r.extra.length === 1 ? ' line that isn\'t a step' : ' lines that aren\'t steps') : '') + '.';
  if (f < 1 && r.hit.some((h, k) => k && !h && /is replaced by its lambda/.test(r.tr[k].rule || '') && r.hit[k + 1])) out.notes.push('With lambda, replacing a function\'s name with its lambda is a step of its own. Write it before you substitute the arguments.');
  return out;
}
const NTH = ['Start', 'First step', 'Second step', 'Third step', 'Fourth step', 'Fifth step'];
const askLabel = (p, i) => p.gaps ? 'Line ' + 'ABCDEF'[i] : p.ask[i] === 'last' ? 'Final value' : NTH[p.ask[i]];
// the trace printed in the question, with the asked lines taken out
function gapText(p) {
  const tr = CS.steps.trace(p.defs, p.expr, { lambda: p.lambda });
  return tr.map((s, k) => { const i = p.ask.indexOf(k), txt = i >= 0 ? '________ ; line ' + 'ABCDEF'[i] : CS.steps.stateText(s, tr.W); return (k ? '⇒ ' : '  ') + txt.replace(/\n/g, '\n  '); }).join('\n');
}

function markPick(part, answers) {
  const a = answers[part.id] || [], right = a.filter(i => part.answer.includes(i)).length, wrong = a.length - right, each = part.marks / part.answer.length;
  const got = Math.max(0, right - wrong) * each, out = { got, max: part.marks, lost: [], notes: [] }, what = part.what || 'true statement';
  if (!a.length) out.blank = true;
  if (got < part.marks) out.lost.push({ why: a.length ? 'wrong' : 'blank', marks: part.marks - got });
  out.summary = !a.length ? 'No answer.' : right + ' ' + what + (right === 1 ? '' : 's') + ' chosen' + (wrong ? ', minus ' + wrong + ' for a ' + (part.what ? 'wrong' : 'false') + ' one' + (wrong > 1 ? ' each' : '') : '') + '.';
  if (a.length && !wrong && right === part.answer.length) out.summary = 'Correct.';
  return out;
}
function markMatch(part, answers) {
  const a = answers[part.id] || [], each = part.marks / part.answer.length;
  const filled = part.answer.filter((x, i) => a[i] !== undefined && a[i] !== null).length;
  const right = part.answer.filter((x, i) => a[i] === x).length;
  const out = { got: right * each, max: part.marks, lost: [], notes: [], blank: !filled };
  const empty = part.answer.length - filled, wrong = filled - right;
  if (empty) out.lost.push({ why: 'blank', marks: empty * each });
  if (wrong) out.lost.push({ why: 'wrong', marks: wrong * each });
  out.summary = filled ? right + ' of ' + part.answer.length + ' matched.' : 'No answer.';
  return out;
}

function mark(id, answers) {
  const part = PARTS.get(id);
  try {
    return { code: markCode, expr: markExpr, sim: markSim, value: markValue, contract: markContracts, step: markSteps, pick: markPick, match: markMatch }[part.kind](part, answers);
  } catch (e) {
    if (G.console) console.error(e);
    return { got: 0, max: part.marks, lost: [{ why: 'syntax', marks: part.marks }], notes: [], summary: 'This couldn\'t be marked automatically (' + e.message + '). Set the mark yourself.' };
  }
}
// nothing written, or a "find the mistake" starter left as it was
function untouched(p, src) { return isBlank(src) || (!!p.fix && oneLine(src) === oneLine(p.starter)); }
const given = x => x !== undefined && x !== null && x !== '' && !(typeof x === 'string' && isBlank(x));
const boxes = p => p.kind === 'match' ? p.answer.length : p.items ? p.items.length : Array.isArray(p.ask) ? p.ask.length : 1;
// 0 not started, 1 partly, 2 answered
function progress(id, answers) {
  const p = PARTS.get(id), a = answers[id];
  if (p.kind === 'pick') return a && a.length ? 2 : 0;
  if (typeof a === 'string') return untouched(p, a) ? 0 : 2;
  const n = (a || []).filter(given).length;
  return n === 0 ? 0 : n < boxes(p) ? 1 : 2;
}
const model = p => p.kind === 'code' ? REF[p.name] : p.model;

return Object.assign({}, cfg, { total: QUESTIONS.reduce((s, q) => s + q.marks, 0), PARTS, mark, progress, model, specFor, gapText, askLabel, itemMarks });
}

G.EXAMS = [];
G.addExam = cfg => { const E = makeExam(cfg); G.EXAMS.push(E); return E; };
G.ExamKit = { t, key, norm, sameBag, noEmpty, treePicture, graphPicture, oneLine, fixBrackets, isBlank, TOPICS, READS, LABS, CONSTRUCTS,
  code: (id, marks, name, text, o) => Object.assign({ id, marks, kind: 'code', name, text, starter: '', given: '', uses: [] }, o) };
})(typeof window !== 'undefined' ? window : globalThis);
