/* Shared by practice.html, abstract.html and exam.html: the interpreter, the stepper and the grader. */
/* A Beginning Student (with List Abbreviations) interpreter for the CS135 practice lab, with an
   Intermediate Student with lambda mode ({isl: true}) for the problems from L16 on.
   Exact rationals use BigInt. Error messages follow Racket 9.3's htdp/bsl+ wording. */
(function (G) {
'use strict';
const CS = G.CS || (G.CS = {});

/* ---------------- errors ---------------- */
class BSLError extends Error {
  constructor(msg, node, kind) { super(msg); this.node = node || null; this.kind = kind || 'runtime'; }
}
CS.BSLError = BSLError;

/* ---------------- values ---------------- */
function bgcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { const t = a % b; a = b; b = t; } return a; }
class Rat {
  constructor(n, d) {
    if (d === undefined) d = 1n;
    if (d < 0n) { n = -n; d = -d; }
    const g = bgcd(n, d);
    if (g > 1n) { n /= g; d /= g; }
    this.n = n; this.d = d;
  }
}
class Flo { constructor(f) { this.f = f; } }
class Sym { constructor(name) { this.name = name; } }
class Char { constructor(c) { this.c = c; } }
class Pair { constructor(car, cdr) { this.car = car; this.cdr = cdr; } }
class Prim { constructor(name, min, max, fn) { this.name = name; this.min = min; this.max = max; this.fn = fn; } }
class Closure { constructor(name, params, body, node, env) { this.name = name; this.params = params; this.body = body; this.node = node; this.env = env || null; } }
const isFn = v => v instanceof Prim || v instanceof Closure;
const EMPTY = Object.freeze({ empty: true });
const symtab = new Map();
function sym(name) { let s = symtab.get(name); if (!s) { s = new Sym(name); symtab.set(name, s); } return s; }
const chartab = new Map();
function chr(c) { let s = chartab.get(c); if (!s) { s = new Char(c); chartab.set(c, s); } return s; }
const isNum = v => v instanceof Rat || v instanceof Flo;
const isList = v => v === EMPTY || v instanceof Pair;
function listToArray(v) { const out = []; while (v instanceof Pair) { out.push(v.car); v = v.cdr; } return out; }
function arrayToList(a) { let v = EMPTY; for (let i = a.length - 1; i >= 0; i--) v = new Pair(a[i], v); return v; }
const R = (n, d) => new Rat(BigInt(n), BigInt(d === undefined ? 1 : d));
Object.assign(CS, { isFn, Rat, Flo, Sym, Char, Pair, Prim, Closure, EMPTY, sym, chr, isNum, isList, listToArray, arrayToList, R });

/* ---------------- numbers ---------------- */
const toF = v => v instanceof Flo ? v.f : Number(v.n) / Number(v.d);
function isZero(v) { return v instanceof Rat ? v.n === 0n : v.f === 0; }
function isInt(v) { return v instanceof Rat ? v.d === 1n : Number.isInteger(v.f); }
function add(a, b) { return (a instanceof Rat && b instanceof Rat) ? new Rat(a.n * b.d + b.n * a.d, a.d * b.d) : new Flo(toF(a) + toF(b)); }
function sub(a, b) { return (a instanceof Rat && b instanceof Rat) ? new Rat(a.n * b.d - b.n * a.d, a.d * b.d) : new Flo(toF(a) - toF(b)); }
function mul(a, b) { return (a instanceof Rat && b instanceof Rat) ? new Rat(a.n * b.n, a.d * b.d) : new Flo(toF(a) * toF(b)); }
function cmp(a, b) {
  if (a instanceof Rat && b instanceof Rat) { const l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
  const x = toF(a), y = toF(b); return x < y ? -1 : x > y ? 1 : 0;
}
function toInexact(v) { return v instanceof Flo ? v : new Flo(toF(v)); }
function isqrtBig(n) { if (n < 0n) return -1n; if (n < 2n) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
function fmtNum(v) {
  if (v instanceof Flo) {
    const f = v.f;
    if (Number.isNaN(f)) return '+nan.0';
    if (f === Infinity) return '+inf.0';
    if (f === -Infinity) return '-inf.0';
    let s = String(f);
    if (/e/.test(s)) s = s.replace('e+', 'e');
    else if (!/\./.test(s)) s += '.0';
    return '#i' + s;
  }
  if (v.d === 1n) return v.n.toString();
  // terminating decimal?
  let d = v.d, k = 0, twos = 0, fives = 0;
  while (d % 2n === 0n) { d /= 2n; twos++; }
  while (d % 5n === 0n) { d /= 5n; fives++; }
  if (d === 1n) {
    k = Math.max(twos, fives);
    const scaled = v.n * (10n ** BigInt(k)) / v.d;
    const neg = scaled < 0n; let digits = (neg ? -scaled : scaled).toString();
    while (digits.length <= k) digits = '0' + digits;
    let s = digits.slice(0, digits.length - k) + '.' + digits.slice(digits.length - k);
    s = s.replace(/0+$/, '').replace(/\.$/, '');
    return (neg ? '-' : '') + s;
  }
  return v.n.toString() + '/' + v.d.toString();
}
CS.num = { toF, isZero, isInt, add, sub, mul, cmp, fmtNum, toInexact };

/* ---------------- printing ---------------- */
function show(v) {
  if (isNum(v)) return fmtNum(v);
  if (v === true) return 'true';
  if (v === false) return 'false';
  if (v instanceof Sym) return "'" + v.name;
  if (typeof v === 'string') return JSON.stringify(v);
  if (v instanceof Char) return '#\\' + ({ ' ': 'space', '\n': 'newline', '\t': 'tab' }[v.c] || v.c);
  if (v === EMPTY) return 'empty';
  if (v instanceof Pair) return '(list ' + listToArray(v).map(show).join(' ') + ')';
  if (v instanceof Closure && !v.name) return '(lambda (' + v.params.join(' ') + ') ...)';
  if (isFn(v)) return v.name;
  return String(v);
}
// how Racket itself would print it (used in error messages that quote values)
function rshow(v) {
  if (v === true) return '#true';
  if (v === false) return '#false';
  if (v === EMPTY) return "'()";
  if (v instanceof Pair) return '(list ' + listToArray(v).map(rshow).join(' ') + ')';
  return show(v);
}
CS.show = show; CS.rshow = rshow;

/* ---------------- reader ---------------- */
let NODE_ID = 0;
function lineStarts(src) { const a = [0]; for (let i = 0; i < src.length; i++) if (src[i] === '\n') a.push(i + 1); return a; }
function posOf(starts, off) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= off) lo = mid; else hi = mid - 1; }
  return { line: lo + 1, col: off - starts[lo] };
}
const DELIM = /[\s()\[\]{}";']/;
const CLOSE = { '(': ')', '[': ']', '{': '}' };
const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
const FRAC_RE = /^([+-]?\d+)\/(\d+)$/;
function parseNumber(tok) {
  let m = FRAC_RE.exec(tok);
  if (m) { if (BigInt(m[2]) === 0n) return null; return new Rat(BigInt(m[1]), BigInt(m[2])); }
  if (!NUM_RE.test(tok)) return null;
  // exact decimal: mantissa and exponent
  const mm = /^([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(tok);
  const sign = mm[1] === '-' ? -1n : 1n;
  const intp = mm[2] || '', frac = mm[3] || '', ex = mm[4] ? parseInt(mm[4], 10) : 0;
  let n = BigInt((intp + frac) || '0') * sign, d = 10n ** BigInt(frac.length);
  if (ex > 0) n *= 10n ** BigInt(ex); else if (ex < 0) d *= 10n ** BigInt(-ex);
  return new Rat(n, d);
}
function read(src) {
  const starts = lineStarts(src);
  const comments = [];
  let i = 0;
  const N = src.length;
  const mk = (o) => { o.id = ++NODE_ID; const p = posOf(starts, o.s); o.line = p.line; o.col = p.col; return o; };
  const err = (msg, s, e) => { const n = mk({ type: 'err', s, e: e || s + 1 }); throw new BSLError(msg, n, 'read'); };
  function skip() {
    for (;;) {
      while (i < N && /\s/.test(src[i])) i++;
      if (i >= N) return;
      if (src[i] === ';') {
        const s = i; while (i < N && src[i] !== '\n') i++;
        const p = posOf(starts, s);
        comments.push({ text: src.slice(s, i), line: p.line, col: p.col, s, e: i });
        continue;
      }
      if (src[i] === '#' && src[i + 1] === '|') {
        const s = i; let depth = 1; i += 2;
        while (i < N && depth) {
          if (src[i] === '|' && src[i + 1] === '#') { depth--; i += 2; }
          else if (src[i] === '#' && src[i + 1] === '|') { depth++; i += 2; }
          else i++;
        }
        if (depth) err('read-syntax: end of file in `#|` comment', s);
        continue;
      }
      if (src[i] === '#' && src[i + 1] === ';') { i += 2; datum(); continue; }
      return;
    }
  }
  function datum() {
    skip();
    if (i >= N) err('read-syntax: expected an element after `#;`', N - 1);
    const s = i, c = src[i];
    if (c === '(' || c === '[' || c === '{') {
      i++;
      const items = [];
      for (;;) {
        skip();
        if (i >= N) err('read-syntax: expected a `' + CLOSE[c] + '` to close `' + c + '`', s);
        const d = src[i];
        if (d === ')' || d === ']' || d === '}') {
          if (d !== CLOSE[c]) err('read-syntax: expected `' + CLOSE[c] + '` to close preceding `' + c + '`, found instead `' + d + '`', i);
          i++;
          return mk({ type: 'list', br: c === '{' ? '(' : c, items, s, e: i });
        }
        items.push(datum());
      }
    }
    if (c === ')' || c === ']' || c === '}') err('read-syntax: unexpected `' + c + '`', i);
    if (c === "'") {
      i++; skip();
      if (i >= N) err("read-syntax: expected an element for quoting \"'\", found end-of-file", s);
      const q = datum();
      return mk({ type: 'quote', datum: q, s, e: i });
    }
    if (c === '"') {
      i++; let out = '';
      for (;;) {
        if (i >= N) err('read-syntax: expected a closing `"`', s);
        const d = src[i++];
        if (d === '"') break;
        if (d === '\\') {
          const e2 = src[i++];
          out += e2 === 'n' ? '\n' : e2 === 't' ? '\t' : e2 === '\\' ? '\\' : e2 === '"' ? '"' : e2;
        } else out += d;
      }
      return mk({ type: 'str', v: out, s, e: i });
    }
    if (c === '#' && src[i + 1] === '\\') {
      i += 2;
      let j = i + 1;
      while (j < N && /[A-Za-z]/.test(src[j]) && /[A-Za-z]/.test(src[i])) j++;
      const name = src.slice(i, j);
      let ch;
      if (name.length === 1) ch = name;
      else {
        const map = { space: ' ', newline: '\n', tab: '\t', nul: '\0', linefeed: '\n', return: '\r' };
        if (!(name.toLowerCase() in map)) err('read-syntax: bad character constant `#\\' + name + '`', s, j);
        ch = map[name.toLowerCase()];
      }
      i = j;
      return mk({ type: 'char', v: chr(ch), s, e: i });
    }
    // atom
    let j = i;
    if (src[j] === '#') j++;
    while (j < N && !DELIM.test(src[j])) j++;
    const tok = src.slice(i, j);
    i = j;
    if (tok === '#t' || tok === '#true') return mk({ type: 'bool', v: true, s, e: i });
    if (tok === '#f' || tok === '#false') return mk({ type: 'bool', v: false, s, e: i });
    if (/^#i/i.test(tok)) {
      const n = parseNumber(tok.slice(2));
      if (!n) err('read-syntax: bad number `' + tok + '`', s, i);
      return mk({ type: 'num', v: toInexact(n), s, e: i });
    }
    if (tok[0] === '#') err('read-syntax: bad syntax `' + tok + '`', s, i);
    const n = parseNumber(tok);
    if (n) return mk({ type: 'num', v: n, s, e: i });
    if (FRAC_RE.test(tok)) err('/: division by zero', s, i);
    if (tok === 'true') return mk({ type: 'bool', v: true, s, e: i, word: true });
    if (tok === 'false') return mk({ type: 'bool', v: false, s, e: i, word: true });
    return mk({ type: 'id', name: tok, s, e: i });
  }
  const forms = [];
  for (;;) { skip(); if (i >= N) break; forms.push(datum()); }
  return { forms, comments, starts, src };
}
CS.read = read;

/* quoted data -> value */
function quoteValue(node) {
  switch (node.type) {
    case 'num': case 'str': case 'char': case 'bool': return node.v;
    case 'id': return sym(node.name);
    case 'list': return arrayToList(node.items.map(quoteValue));
    case 'quote': return arrayToList([sym('quote'), quoteValue(node.datum)]);
  }
  throw new BSLError('quote: bad syntax', node, 'syntax');
}

/* ---------------- built-in functions ---------------- */
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const PRIMS = new Map();
const CONSTS = new Map([['true', true], ['false', false], ['empty', EMPTY], ['pi', new Flo(Math.PI)], ['e', new Flo(Math.E)]]);
function defprim(name, min, max, fn) { PRIMS.set(name, new Prim(name, min, max, fn)); }
function needNum(name, v, i, n) { if (!isNum(v)) throw new BSLError(name + ': expects a number' + (n > 2 ? ' as ' + ORD[i] + ' argument' : '') + ', given ' + rshow(v)); return v; }
function needReal(name, v) { if (!isNum(v)) throw new BSLError(name + ': expects a real, given ' + rshow(v)); return v; }
function needInt(name, v) { if (!isNum(v) || !isInt(v)) throw new BSLError(name + ': expects an integer, given ' + rshow(v)); return v; }
function needSym(name, v, i, n) { if (!(v instanceof Sym)) throw new BSLError(name + ': expects a symbol' + (n >= 2 ? ' as ' + ORD[i] + ' argument' : '') + ', given ' + rshow(v)); return v; }
function needStr(name, v) { if (typeof v !== 'string') throw new BSLError(name + ': expects a string, given ' + rshow(v)); return v; }
function needChar(name, v) { if (!(v instanceof Char)) throw new BSLError(name + ': expects a char, given ' + rshow(v)); return v; }
function needList(name, v) { if (!isList(v)) throw new BSLError(name + ': expects a list, given ' + rshow(v)); return v; }
function needBool(name, v) { if (typeof v !== 'boolean') throw new BSLError(name + ': expects a boolean, given ' + rshow(v)); return v; }
function numFold(name, f) {
  return (args) => { args.forEach((a, i) => needNum(name, a, i, args.length)); let acc = args[0]; for (let i = 1; i < args.length; i++) acc = f(acc, args[i]); return acc; };
}
defprim('+', 2, Infinity, (a) => { a.forEach((x, i) => needNum('+', x, i, a.length)); return a.reduce(add, R(0)); });
defprim('*', 2, Infinity, (a) => { a.forEach((x, i) => needNum('*', x, i, a.length)); return a.reduce(mul, R(1)); });
defprim('-', 1, Infinity, (a) => { a.forEach((x, i) => needNum('-', x, i, a.length)); return a.length === 1 ? sub(R(0), a[0]) : a.slice(1).reduce(sub, a[0]); });
function divide(x, y) {
  if (y instanceof Rat && y.n === 0n) throw new BSLError('/: division by zero');
  if (x instanceof Rat && y instanceof Rat) return new Rat(x.n * y.d, x.d * y.n);
  return new Flo(toF(x) / toF(y));
}
defprim('/', 2, Infinity, (a) => { a.forEach((x, i) => needNum('/', x, i, a.length)); return a.length === 1 ? divide(R(1), a[0]) : a.slice(1).reduce(divide, a[0]); });
function cmpChain(name, test) {
  return (a) => { a.forEach((x, i) => needReal(name, x, i)); for (let i = 0; i + 1 < a.length; i++) if (!test(cmp(a[i], a[i + 1]))) return false; return true; };
}
defprim('=', 2, Infinity, (a) => { a.forEach((x, i) => needNum('=', x, i, a.length)); for (let i = 0; i + 1 < a.length; i++) if (cmp(a[i], a[i + 1]) !== 0) return false; return true; });
defprim('<', 2, Infinity, cmpChain('<', c => c < 0));
defprim('>', 2, Infinity, cmpChain('>', c => c > 0));
defprim('<=', 2, Infinity, cmpChain('<=', c => c <= 0));
defprim('>=', 2, Infinity, cmpChain('>=', c => c >= 0));
defprim('add1', 1, 1, ([x]) => add(needNum('add1', x), R(1)));
defprim('sub1', 1, 1, ([x]) => sub(needNum('sub1', x), R(1)));
defprim('sqr', 1, 1, ([x]) => mul(needNum('sqr', x), x));
defprim('abs', 1, 1, ([x]) => { needReal('abs', x); return cmp(x, R(0)) < 0 ? sub(R(0), x) : x; });
function maxmin(name, pick) {
  return (a) => { a.forEach(x => needReal(name, x)); let best = a[0]; for (const x of a) if (pick(cmp(x, best))) best = x; return a.some(x => x instanceof Flo) ? toInexact(best) : best; };
}
defprim('max', 1, Infinity, maxmin('max', c => c > 0));
defprim('min', 1, Infinity, maxmin('min', c => c < 0));
function intDiv(name, kind) {
  return ([x, y]) => {
    needInt(name, x); needInt(name, y);
    if (isZero(y)) throw new BSLError(name + ': undefined for 0');
    if (x instanceof Rat && y instanceof Rat) {
      const q = x.n / y.n, r = x.n % y.n;
      if (kind === 'q') return new Rat(q);
      if (kind === 'r') return new Rat(r);
      return new Rat(((r % y.n) + y.n) % y.n);
    }
    const fx = toF(x), fy = toF(y);
    if (kind === 'q') return new Flo(Math.trunc(fx / fy));
    if (kind === 'r') return new Flo(fx % fy);
    return new Flo(((fx % fy) + fy) % fy);
  };
}
defprim('quotient', 2, 2, intDiv('quotient', 'q'));
defprim('remainder', 2, 2, intDiv('remainder', 'r'));
defprim('modulo', 2, 2, intDiv('modulo', 'm'));
defprim('sqrt', 1, 1, ([x]) => {
  needNum('sqrt', x);
  if (cmp(x, R(0)) < 0) throw new BSLError('sqrt: this practice checker does not support complex numbers, given ' + rshow(x));
  if (x instanceof Rat) { const a = isqrtBig(x.n), b = isqrtBig(x.d); if (a * a === x.n && b * b === x.d) return new Rat(a, b); }
  return new Flo(Math.sqrt(toF(x)));
});
defprim('expt', 2, 2, ([b, e]) => {
  needNum('expt', b, 0, 2); needNum('expt', e, 1, 2);
  if (b instanceof Rat && e instanceof Rat && e.d === 1n) {
    if (e.n >= 0n) return new Rat(b.n ** e.n, b.d ** e.n);
    if (b.n === 0n) throw new BSLError('expt: undefined for 0 and a negative power');
    return new Rat(b.d ** -e.n, b.n ** -e.n);
  }
  return new Flo(Math.pow(toF(b), toF(e)));
});
function trig(name, f, exactAt) {
  defprim(name, 1, 1, ([x]) => { needNum(name, x); if (x instanceof Rat && exactAt && x.n === exactAt[0]) return R(exactAt[1]); return new Flo(f(toF(x))); });
}
trig('sin', Math.sin, [0n, 0]); trig('cos', Math.cos, [0n, 1]); trig('tan', Math.tan, [0n, 0]);
trig('asin', Math.asin, [0n, 0]); trig('acos', Math.acos, [1n, 0]); trig('atan', Math.atan, [0n, 0]);
trig('exp', Math.exp, [0n, 1]);
defprim('log', 1, 1, ([x]) => { needNum('log', x); if (x instanceof Rat && x.n === 1n && x.d === 1n) return R(0); if (x instanceof Rat && x.n === 0n) throw new BSLError('log: undefined for 0'); return new Flo(Math.log(toF(x))); });
function rounding(name, f) { defprim(name, 1, 1, ([x]) => { needReal(name, x); if (x instanceof Flo) return new Flo(f(x.f)); return new Rat(BigInt(f(Number(x.n) / Number(x.d)))); }); }
rounding('floor', Math.floor); rounding('ceiling', Math.ceil);
rounding('round', v => { const r = Math.round(v); return (Math.abs(v % 1) === 0.5 && r % 2 !== 0) ? r - 1 : r; });
defprim('zero?', 1, 1, ([x]) => isZero(needNum('zero?', x)));
defprim('positive?', 1, 1, ([x]) => cmp(needReal('positive?', x), R(0)) > 0);
defprim('negative?', 1, 1, ([x]) => cmp(needReal('negative?', x), R(0)) < 0);
defprim('even?', 1, 1, ([x]) => { needInt('even?', x); return x instanceof Rat ? x.n % 2n === 0n : x.f % 2 === 0; });
defprim('odd?', 1, 1, ([x]) => { needInt('odd?', x); return x instanceof Rat ? x.n % 2n !== 0n : Math.abs(x.f % 2) === 1; });
defprim('number?', 1, 1, ([x]) => isNum(x));
defprim('integer?', 1, 1, ([x]) => isNum(x) && isInt(x));
defprim('rational?', 1, 1, ([x]) => x instanceof Rat || (x instanceof Flo && Number.isFinite(x.f)));
defprim('inexact?', 1, 1, ([x]) => needNum('inexact?', x) instanceof Flo);
defprim('exact?', 1, 1, ([x]) => needNum('exact?', x) instanceof Rat);
defprim('exact->inexact', 1, 1, ([x]) => toInexact(needNum('exact->inexact', x)));
defprim('not', 1, 1, ([x]) => { if (typeof x !== 'boolean') throw new BSLError('not: expected either #true or #false; given ' + rshow(x)); return !x; });
defprim('boolean?', 1, 1, ([x]) => typeof x === 'boolean');
defprim('boolean=?', 2, 2, ([a, b]) => needBool('boolean=?', a) === needBool('boolean=?', b));
defprim('symbol?', 1, 1, ([x]) => x instanceof Sym);
defprim('symbol=?', 2, 2, (a) => { a.forEach((x, i) => needSym('symbol=?', x, i, a.length)); return a.every(x => x === a[0]); });
defprim('symbol->string', 1, 1, ([x]) => needSym('symbol->string', x, 0, 1).name);
defprim('cons', 2, 2, ([a, d]) => { if (!isList(d)) throw new BSLError('cons: second argument must be a list, but received ' + rshow(a) + ' and ' + rshow(d)); return new Pair(a, d); });
defprim('list', 0, Infinity, (a) => arrayToList(a));
function nth(name, k, word) {
  defprim(name, 1, 1, ([l]) => {
    let v = l, ok = isList(l);
    for (let i = 0; ok && i < k; i++) { if (!(v instanceof Pair)) ok = false; else v = v.cdr; }
    if (!ok || !(v instanceof Pair)) {
      if (k === 0) throw new BSLError(name + ': expects a non-empty list; given: ' + rshow(l));
      throw new BSLError(name + ': expects a list with ' + word + ' or more items; given: ' + rshow(l));
    }
    return v.car;
  });
}
nth('first', 0); nth('second', 1, '2'); nth('third', 2, '3'); nth('fourth', 3, '4'); nth('fifth', 4, '5');
defprim('rest', 1, 1, ([l]) => { if (!(l instanceof Pair)) throw new BSLError('rest: expects a non-empty list; given: ' + rshow(l)); return l.cdr; });
defprim('empty?', 1, 1, ([x]) => x === EMPTY);
defprim('cons?', 1, 1, ([x]) => x instanceof Pair);
defprim('list?', 1, 1, ([x]) => isList(x));
defprim('length', 1, 1, ([l]) => R(listToArray(needList('length', l)).length));
defprim('append', 2, Infinity, (a) => {
  if (!a.length) return EMPTY;
  for (let i = 0; i < a.length; i++) if (!isList(a[i])) throw new BSLError(i === a.length - 1 ? 'append: last argument must be a list, but received ' + rshow(a[i]) : 'append: expects a list, given ' + rshow(a[i]));
  return arrayToList([].concat(...a.map(listToArray)));
});
defprim('reverse', 1, 1, ([l]) => arrayToList(listToArray(needList('reverse', l)).reverse()));
defprim('list-ref', 2, 2, ([l, k]) => { const a = listToArray(needList('list-ref', l)); const i = Number(needInt('list-ref', k).n); if (i >= a.length) throw new BSLError('list-ref: index too large for list'); return a[i]; });
defprim('member?', 2, 2, ([x, l]) => listToArray(needList('member?', l)).some(y => equalish(x, y)));
defprim('member', 2, 2, ([x, l]) => listToArray(needList('member', l)).some(y => equalish(x, y)));
defprim('equal?', 2, 2, ([a, b]) => equalish(a, b));
defprim('char?', 1, 1, ([x]) => x instanceof Char);
defprim('string?', 1, 1, ([x]) => typeof x === 'string');
function charCmp(name, test) { defprim(name, 2, Infinity, (a) => { a.forEach(x => needChar(name, x)); for (let i = 0; i + 1 < a.length; i++) { const x = a[i].c.codePointAt(0), y = a[i + 1].c.codePointAt(0); if (!test(x < y ? -1 : x > y ? 1 : 0)) return false; } return true; }); }
charCmp('char=?', c => c === 0); charCmp('char<?', c => c < 0); charCmp('char>?', c => c > 0); charCmp('char<=?', c => c <= 0); charCmp('char>=?', c => c >= 0);
function codeCmp(x, y) { const a = Array.from(x), b = Array.from(y); for (let i = 0; i < Math.min(a.length, b.length); i++) { const p = a[i].codePointAt(0), q = b[i].codePointAt(0); if (p !== q) return p < q ? -1 : 1; } return a.length === b.length ? 0 : a.length < b.length ? -1 : 1; }
function strCmp(name, test) { defprim(name, 2, 2, (a) => { a.forEach(x => needStr(name, x)); for (let i = 0; i + 1 < a.length; i++) if (!test(codeCmp(a[i], a[i + 1]))) return false; return true; }); }
strCmp('string=?', c => c === 0); strCmp('string<?', c => c < 0); strCmp('string>?', c => c > 0); strCmp('string<=?', c => c <= 0); strCmp('string>=?', c => c >= 0);
defprim('string->list', 1, 1, ([s]) => arrayToList(Array.from(needStr('string->list', s)).map(chr)));
defprim('list->string', 1, 1, ([l]) => { needList('list->string', l); return listToArray(l).map(c => needChar('list->string', c).c).join(''); });
defprim('string-length', 1, 1, ([s]) => R(Array.from(needStr('string-length', s)).length));
defprim('string-append', 0, Infinity, (a) => a.map(s => needStr('string-append', s)).join(''));
defprim('substring', 2, 3, ([s, a, b]) => { const arr = Array.from(needStr('substring', s)); return arr.slice(Number(a.n), b ? Number(b.n) : arr.length).join(''); });
defprim('string-ref', 2, 2, ([s, k]) => chr(Array.from(needStr('string-ref', s))[Number(k.n)]));
defprim('char-upcase', 1, 1, ([c]) => chr(needChar('char-upcase', c).c.toUpperCase()));
defprim('char-downcase', 1, 1, ([c]) => chr(needChar('char-downcase', c).c.toLowerCase()));
defprim('char-alphabetic?', 1, 1, ([c]) => /\p{L}/u.test(needChar('char-alphabetic?', c).c));
defprim('char-numeric?', 1, 1, ([c]) => /\p{Nd}/u.test(needChar('char-numeric?', c).c));
defprim('char-whitespace?', 1, 1, ([c]) => /\s/.test(needChar('char-whitespace?', c).c));
defprim('char->integer', 1, 1, ([c]) => R(needChar('char->integer', c).c.codePointAt(0)));
defprim('integer->char', 1, 1, ([k]) => chr(String.fromCodePoint(Number(needInt('integer->char', k).n))));
defprim('string-upcase', 1, 1, ([s]) => needStr('string-upcase', s).toUpperCase());
defprim('string-downcase', 1, 1, ([s]) => needStr('string-downcase', s).toLowerCase());
defprim('number->string', 1, 1, ([x]) => fmtNum(needNum('number->string', x)));
CS.PRIMS = PRIMS; CS.CONSTS = CONSTS;

/* ---------------- Intermediate Student with lambda: functions that consume functions ---------------- */
const ISL_PRIMS = new Map(PRIMS);
function defisl(name, min, max, fn) { ISL_PRIMS.set(name, new Prim(name, min, max, fn)); }
['+', '*'].forEach(n => defisl(n, 0, Infinity, PRIMS.get(n).fn));
['-', '/'].forEach(n => defisl(n, 1, Infinity, PRIMS.get(n).fn));
const COUNT = ['no arguments', 'one argument', 'two arguments', 'three arguments', 'four arguments'];
const accepts = (f, n) => f instanceof Closure ? f.params.length === n : n >= f.min && n <= f.max;
function needFn(name, which, f, n) { if (!isFn(f) || !accepts(f, n)) throw new BSLError(name + ': ' + which + ' argument must be a function that expects ' + (COUNT[n] || n + ' arguments') + ', given ' + rshow(f)); return f; }
function needListAt(name, i, v) { if (!isList(v)) throw new BSLError(name + ': ' + ORD[i] + ' argument must be a list, given ' + rshow(v)); return listToArray(v); }
function boolFrom(name, f, v) { if (typeof v !== 'boolean') throw new BSLError(name + ': expected a boolean from ' + rshow(f) + ' (the function given to ' + name + '), but received ' + rshow(v)); return v; }
function sameSize(name, ls) { if (ls.some(l => l.length !== ls[0].length)) throw new BSLError(name + ': all lists must have same size'); }
defisl('filter', 2, 2, ([f, l], I) => {
  needFn('filter', 'first', f, 1);
  return arrayToList(needListAt('filter', 1, l).filter(x => boolFrom('filter', f, I.applyValue(f, [x]))));
});
defisl('map', 2, Infinity, (a, I) => {
  const f = needFn('map', 'first', a[0], a.length - 1), ls = a.slice(1).map((l, i) => needListAt('map', i + 1, l));
  sameSize('map', ls);
  return arrayToList(ls[0].map((x, k) => I.applyValue(f, ls.map(l => l[k]))));
});
function fold(name, right) {
  defisl(name, 3, Infinity, (a, I) => {
    const f = needFn(name, 'first', a[0], a.length - 1), ls = a.slice(2).map((l, i) => needListAt(name, i + 2, l));
    sameSize(name, ls);
    let acc = a[1];
    const n = ls[0].length;
    for (let j = 0; j < n; j++) { const k = right ? n - 1 - j : j; acc = I.applyValue(f, ls.map(l => l[k]).concat([acc])); }
    return acc;
  });
}
fold('foldr', true); fold('foldl', false);
defisl('build-list', 2, 2, ([n, f], I) => {
  if (!(n instanceof Rat) || n.d !== 1n || n.n < 0n) throw new BSLError('build-list: expects an exact-nonnegative-integer, given ' + rshow(n));
  needFn('build-list', 'second', f, 1);
  const out = [];
  for (let k = 0n; k < n.n; k++) out.push(I.applyValue(f, [new Rat(k)]));
  return arrayToList(out);
});
defisl('sort', 2, 2, ([l, f], I) => {
  if (!isList(l)) throw new BSLError('sort: expected a list for the first argument, given ' + rshow(l));
  needFn('sort', 'second', f, 2);
  const less = (x, y) => boolFrom('sort', f, I.applyValue(f, [x, y]));
  // a stable merge sort: on a tie the earlier element goes first
  const go = a => {
    if (a.length < 2) return a;
    const m = a.length >> 1, p = go(a.slice(0, m)), q = go(a.slice(m)), out = [];
    let i = 0, j = 0;
    while (i < p.length && j < q.length) out.push(less(q[j], p[i]) ? q[j++] : p[i++]);
    return out.concat(p.slice(i), q.slice(j));
  };
  return arrayToList(go(listToArray(l)));
});
defisl('random', 1, 1, ([k]) => {
  if (!(k instanceof Rat) || k.d !== 1n || k.n < 1n) throw new BSLError('random: expected a positive integer; given ' + rshow(k));
  return new Rat(BigInt(Math.floor(Math.random() * Number(k.n))));
});
// taken in DrRacket too, even though the course never uses them
const ISL_TAKEN = new Set(['andmap', 'ormap', 'apply', 'argmax', 'argmin', 'assoc', 'assq', 'compose', 'eq?', 'explode', 'identity', 'implode', 'make-list', 'memf', 'memq', 'procedure?', 'quicksort', 'range', 'remove', 'remove-all', 'replicate', 'string', 'string-contains?', 'void']);
CS.ISL_PRIMS = ISL_PRIMS;

/* ---------------- equality ---------------- */
function equalish(a, b) {
  for (;;) {
    if (a === b) return true;
    if (isNum(a) && isNum(b)) return a instanceof Rat && b instanceof Rat ? cmp(a, b) === 0 : (a instanceof Flo && b instanceof Flo && a.f === b.f);
    if (typeof a === 'string' && typeof b === 'string') return a === b;
    if (a instanceof Pair && b instanceof Pair) { if (!equalish(a.car, b.car)) return false; a = a.cdr; b = b.cdr; continue; }
    return false;
  }
}
function hasInexact(v) {
  for (;;) {
    if (v instanceof Flo) return v;
    if (v instanceof Pair) { const h = hasInexact(v.car); if (h) return h; v = v.cdr; continue; }
    return null;
  }
}
function within(a, b, delta) {
  for (;;) {
    if (isNum(a) && isNum(b)) return Math.abs(toF(a) - toF(b)) <= delta;
    if (a instanceof Pair && b instanceof Pair) { if (!within(a.car, b.car, delta)) return false; a = a.cdr; b = b.cdr; continue; }
    return equalish(a, b);
  }
}
CS.equalish = equalish; CS.hasInexact = hasInexact; CS.within = within;

/* ---------------- static analysis ---------------- */
const SPECIAL = new Set(['define', 'cond', 'else', 'and', 'or', 'if', 'quote', 'check-expect', 'check-within', 'check-error', 'local', 'lambda', 'λ', 'let', 'let*', 'letrec', 'begin', 'set!', 'define-struct', 'require']);
const NOT_BSL = new Set(['local', 'lambda', 'λ', 'let', 'let*', 'letrec', 'begin', 'set!', 'define-struct', 'require']);

const ISL_FORMS = new Set(['local', 'lambda', 'λ']);
function analyze(prog, isl) {
  // returns { globals: Map(name -> info), order: [...top-level items] } or throws BSLError(kind 'syntax')
  const globals = new Map();
  const items = [];
  const S = (msg, node) => new BSLError(msg, node, 'syntax');
  // pass 1: definitions
  for (const f of prog.forms) {
    if (f.type === 'list' && f.items.length && f.items[0].type === 'id' && f.items[0].name === 'define') {
      const parts = f.items;
      if (parts.length < 2) throw S('define: expected a variable name, or a function name and its variables (in parentheses), but nothing\'s there', f);
      const hd = parts[1];
      if (hd.type === 'id') {
        if (parts.length < 3) throw S('define: expected an expression after the variable name ' + hd.name + ', but nothing\'s there', f);
        if (parts.length > 3) throw S('define: expected only one expression after the variable name ' + hd.name + ', but found ' + (parts.length - 3) + ' extra part' + (parts.length > 4 ? 's' : ''), parts[3]);
        checkName(hd, globals, S, isl);
        const lam = isl ? lambdaParts(parts[2]) : null;   // (define f (lambda (x) ...)) is a function definition too
        const info = lam ? { kind: 'fn', name: hd.name, node: f, params: lam.params, body: lam.body, arity: lam.params.length, lam: parts[2] }
          : { kind: 'const', name: hd.name, node: f, expr: parts[2] };
        globals.set(hd.name, info); items.push({ kind: 'define', info });
      } else if (hd.type === 'list') {
        if (!hd.items.length || hd.items[0].type !== 'id') throw S('define: expected the name of the function, but found ' + describe(hd.items[0]), hd.items[0] || hd);
        const fn = hd.items[0];
        checkName(fn, globals, S, isl);
        const params = hd.items.slice(1);
        if (!params.length) throw S('define: expected at least one variable after the function name, but found none', hd);
        const seen = new Set();
        for (const p of params) {
          if (p.type !== 'id') throw S('define: expected a variable, but found ' + describe(p), p);
          if (SPECIAL.has(p.name)) throw S('define: expected a variable, but found a keyword', p);
          if (seen.has(p.name)) throw S('define: found a variable that is used more than once: ' + p.name, p);
          seen.add(p.name);
        }
        if (parts.length < 3) throw S('define: expected an expression for the function body, but nothing\'s there', f);
        if (parts.length > 3) throw S('define: expected only one expression for the function body, but found ' + (parts.length - 3) + ' extra part' + (parts.length > 4 ? 's' : ''), parts[3]);
        const info = { kind: 'fn', name: fn.name, node: f, params: params.map(p => p.name), body: parts[2], arity: params.length };
        globals.set(fn.name, info); items.push({ kind: 'define', info });
      } else throw S('define: expected a variable name, or a function name and its variables (in parentheses), but found ' + describe(hd), hd);
    } else if (f.type === 'list' && f.items.length && f.items[0].type === 'id' && (f.items[0].name === 'check-expect' || f.items[0].name === 'check-within' || f.items[0].name === 'check-error')) {
      const name = f.items[0].name, n = f.items.length - 1, want = name === 'check-within' ? 3 : name === 'check-error' ? null : 2;
      if (want !== null && n !== want) throw S(name + ': expects ' + want + ' arguments, but found ' + (n < want ? (n ? 'only ' + n : 'none') : n), f);
      if (name === 'check-error' && (n < 1 || n > 2)) throw S('check-error: expects 1 or 2 arguments, but found ' + n, f);
      items.push({ kind: 'test', node: f, which: name });
    } else items.push({ kind: 'expr', node: f });
  }
  // pass 2: resolve expressions
  const ctx = { globals, S, isl: !!isl, prims: isl ? ISL_PRIMS : PRIMS };
  for (const it of items) {
    if (it.kind === 'define') {
      if (it.info.kind === 'const') resolve(it.info.expr, null, ctx);
      else if (it.info.lam) resolve(it.info.lam, null, ctx);
      else resolve(it.info.body, new Set(it.info.params), ctx);
    } else if (it.kind === 'test') it.node.items.slice(1).forEach(x => resolve(x, null, ctx));
    else resolve(it.node, null, ctx);
  }
  return { globals, items, ctx };
}
function describe(n) {
  if (!n) return 'nothing';
  return { num: 'a number', str: 'a string', char: 'a character', bool: 'a boolean', id: 'a name', list: 'a part', quote: 'a quoted value' }[n.type] || 'something else';
}
function checkName(id, globals, S, isl) {
  if (SPECIAL.has(id.name)) throw S('define: expected a variable name, but found a keyword', id);
  if ((isl ? ISL_PRIMS.has(id.name) || ISL_TAKEN.has(id.name) : PRIMS.has(id.name)) || CONSTS.has(id.name)) throw S(id.name + ': this name was defined in the language or a required library and cannot be re-defined', id);
  if (globals.has(id.name)) throw S(id.name + ': this name was defined previously and cannot be re-defined', id);
}
const plus = (params, names) => { const s = new Set(params || []); names.forEach(n => s.add(n)); return s; };
function lambdaParts(n) {
  if (!n || n.type !== 'list' || n.items.length !== 3 || n.items[0].type !== 'id' || (n.items[0].name !== 'lambda' && n.items[0].name !== 'λ')) return null;
  const ps = n.items[1];
  if (ps.type !== 'list' || ps.items.some(p => p.type !== 'id')) return null;
  return { params: ps.items.map(p => p.name), body: n.items[2] };
}
function checkParams(who, ps, S) {
  const seen = new Set();
  for (const p of ps) {
    if (p.type !== 'id') throw S(who + ': expected a variable, but found ' + describe(p), p);
    if (SPECIAL.has(p.name)) throw S(who + ': expected a variable, but found a keyword', p);
    if (seen.has(p.name)) throw S(who + ': found a variable that is used more than once: ' + p.name, p);
    seen.add(p.name);
  }
  return ps.map(p => p.name);
}
function resolveLambda(node, params, ctx) {
  const it = node.items, S = ctx.S;
  if (it.length < 2 || it[1].type !== 'list') throw S('lambda: expected (lambda (variable more-variable ...) expression), but found something else', node);
  if (it.length < 3) throw S('lambda: expected an expression for the function body, but nothing\'s there', node);
  if (it.length > 3) throw S('lambda: expected only one expression for the function body, but found ' + (it.length - 3) + ' extra part' + (it.length > 4 ? 's' : ''), it[3]);
  it[1].k = 'params';
  node.k = 'lambda'; node.params = checkParams('lambda', it[1].items, S); node.body = it[2];
  resolve(node.body, plus(params, node.params), ctx);
}
function resolveLocal(node, params, ctx) {
  const it = node.items, S = ctx.S;
  if (it.length < 2 || it[1].type !== 'list') throw S('local: expected at least one definition (in square brackets) after local, but found none', node);
  const ds = it[1].items;
  if (ds.length && ds[0].type === 'id' && ds[0].name === 'define') throw S('define: expected an open parenthesis before define, but found none', ds[0]);
  const defs = [];
  for (const f of ds) {
    if (f.type !== 'list' || !f.items.length || f.items[0].type !== 'id' || f.items[0].name !== 'define') throw S('local: expected a definition, but found ' + describe(f), f);
    const hd = f.items[1], what = hd && hd.type === 'list' ? 'for the function body' : 'after the variable name';
    if (!hd || (hd.type !== 'id' && hd.type !== 'list')) throw S('define: expected a variable name, or a function name and its variables (in parentheses), but found ' + describe(hd), hd || f);
    if (hd.type === 'list' && (!hd.items.length || hd.items[0].type !== 'id')) throw S('define: expected the name of the function, but found ' + describe(hd.items[0]), hd);
    if (hd.type === 'list' && hd.items.length === 1) throw S('define: expected at least one variable after the function name, but found none', hd);
    if (f.items.length < 3) throw S('define: expected an expression ' + what + ', but nothing\'s there', f);
    if (f.items.length > 3) throw S('define: expected only one expression ' + what + ', but found ' + (f.items.length - 3) + ' extra part' + (f.items.length > 4 ? 's' : ''), f.items[3]);
    const id = hd.type === 'id' ? hd : hd.items[0];
    if (SPECIAL.has(id.name)) throw S('define: expected a variable name, but found a keyword', id);
    if (defs.some(d => d.name === id.name)) throw S(id.name + ': this name was defined previously and cannot be re-defined', id);
    f.k = 'ldef';
    defs.push(hd.type === 'id' ? { name: id.name, expr: f.items[2], node: f } : { name: id.name, params: checkParams('define', hd.items.slice(1), S), body: f.items[2], node: f });
  }
  if (it.length < 3) throw S('local: expected an expression after the local definitions, but nothing\'s there', node);
  if (it.length > 3) throw S('local: expected only one expression after the local definitions, but found ' + (it.length - 3) + ' extra part' + (it.length > 4 ? 's' : ''), it[3]);
  const inner = plus(params, defs.map(d => d.name));
  defs.forEach(d => resolve(d.params ? d.body : d.expr, d.params ? plus(inner, d.params) : inner, ctx));
  it[1].k = 'defs';
  node.k = 'local'; node.defs = defs; node.body = it[2];
  resolve(node.body, inner, ctx);
}
function resolve(node, params, ctx) {
  const { globals, S, isl, prims } = ctx;
  switch (node.type) {
    case 'num': case 'str': case 'char': case 'bool': node.k = 'lit'; return;
    case 'quote': {
      const d = node.datum;
      if (d.type === 'list' && d.items.length) {
        node.qv = quoteValue(d);
      } else node.qv = quoteValue(d);
      node.k = 'lit'; node.v = node.qv; return;
    }
    case 'id': {
      const n = node.name;
      if (params && params.has(n)) { node.k = 'param'; return; }
      if (n === '...') { node.k = 'template'; return; }
      if (n === 'else') throw S('else: not allowed here, because this is not a question in a clause', node);
      if (SPECIAL.has(n)) {
        if (NOT_BSL.has(n) && !(isl && ISL_FORMS.has(n))) throw S(n + ': this variable is not defined', node);
        throw S(n + ': expected an open parenthesis before ' + n + ', but found none', node);
      }
      if (globals.has(n)) {
        const g = globals.get(n);
        if (g.kind === 'fn' && !isl) throw S(n + ': expected a function call, but there is no open parenthesis before this function', node);
        node.k = 'global'; return;
      }
      if (CONSTS.has(n)) { node.k = 'const'; node.v = CONSTS.get(n); return; }
      if (isl && prims.has(n)) { node.k = 'const'; node.v = prims.get(n); return; }
      if (PRIMS.has(n)) throw S(n + ': expected a function call, but there is no open parenthesis before this function', node);
      throw S(n + ': this variable is not defined', node);
    }
    case 'list': {
      const it = node.items;
      if (!it.length) throw S('function call: expected a function after the open parenthesis, but nothing\'s there', node);
      const h = it[0];
      if (isl && h.type === 'list') { it.forEach(x => resolve(x, params, ctx)); node.k = 'app'; return; }
      if (h.type !== 'id') throw S('function call: expected a function after the open parenthesis, but found ' + describe(h), h);
      const n = h.name;
      if (isl && params && params.has(n)) { it.forEach(x => resolve(x, params, ctx)); node.k = 'app'; return; }
      if (params && params.has(n)) throw S('function call: expected a function after the open parenthesis, but found a variable', h);
      switch (n) {
        case 'define': throw S('define: found a definition that is not at the top level', node);
        case 'check-expect': case 'check-within': case 'check-error': throw S(n + ': found a test that is not at the top level', node);
        case 'else': throw S('else: not allowed here, because this is not a question in a clause', h);
        case 'quote': {
          if (it.length !== 2) throw S('quote: expected exactly one part', node);
          node.k = 'lit'; node.v = quoteValue(it[1]); return;
        }
        case 'cond': {
          if (it.length < 2) throw S('cond: expected a clause after cond, but nothing\'s there', node);
          for (let i = 1; i < it.length; i++) {
            const c = it[i];
            if (c.type !== 'list') throw S('cond: expected a clause with a question and an answer, but found ' + describe(c), c);
            if (c.items.length === 0) throw S('cond: expected a clause with a question and an answer, but found an empty part', c);
            if (c.items.length === 1) throw S('cond: expected a clause with a question and an answer, but found a clause with only one part', c);
            if (c.items.length > 2) throw S('cond: expected a clause with a question and an answer, but found a clause with ' + c.items.length + ' parts', c);
            const q = c.items[0];
            if (q.type === 'id' && q.name === 'else') {
              if (i !== it.length - 1) throw S("cond: found an else clause that isn't the last clause in its cond expression", c);
              q.k = 'else'; c.isElse = true;
            } else resolve(q, params, ctx);
            resolve(c.items[1], params, ctx);
            c.k = 'clause';
          }
          node.k = 'cond'; return;
        }
        case 'and': case 'or': {
          if (it.length < 3) throw S(n + ': expects at least 2 arguments, but found ' + (it.length === 2 ? 'only 1' : 'none'), node);
          for (let i = 1; i < it.length; i++) resolve(it[i], params, ctx);
          node.k = n; return;
        }
        case 'if': {
          if (it.length !== 4) throw S('if: expected a question and two answers, but found ' + (it.length < 4 ? 'only ' : '') + (it.length - 1) + ' part' + (it.length === 2 ? '' : 's'), node);
          for (let i = 1; i < 4; i++) resolve(it[i], params, ctx);
          node.k = 'if'; return;
        }
      }
      if (isl && n === 'local') return resolveLocal(node, params, ctx);
      if (isl && ISL_FORMS.has(n)) return resolveLambda(node, params, ctx);
      if (n === 'lambda' || n === 'λ') throw S(n + ': found a lambda that is not a function definition', h);
      if (NOT_BSL.has(n)) throw S(n + ': this function is not defined', h);
      for (let i = 1; i < it.length; i++) resolve(it[i], params, ctx);
      if (globals.has(n)) {
        const g = globals.get(n);
        if (isl && g.kind === 'const') { resolve(h, params, ctx); node.k = 'app'; return; }
        if (g.kind === 'const') throw S('function call: expected a function after the open parenthesis, but found a variable', h);
        const got = it.length - 1;
        if (got !== g.arity) {
          throw S(n + ': expects ' + (got > g.arity ? 'only ' : '') + g.arity + ' argument' + (g.arity === 1 ? '' : 's') + ', but found ' + (got === 0 ? 'none' : (got < g.arity ? 'only ' : '') + got), node);
        }
        node.k = 'call'; return;
      }
      if (prims.has(n)) { node.k = 'prim'; node.prim = prims.get(n); return; }
      if (CONSTS.has(n)) throw S('function call: expected a function after the open parenthesis, but found ' + n, h);
      throw S(n + ': this function is not defined', h);
    }
  }
}
CS.analyze = analyze;

/* ---------------- evaluator ---------------- */
const UNSET = Symbol('unset');   // a local name whose definition hasn't been reached
function primArity(p, n, node) {
  if (n >= p.min && n <= p.max) return;
  const want = p.min === p.max ? (n > p.max ? 'only ' : '') + p.min : (n < p.min ? 'at least ' + p.min : 'at most ' + p.max);
  throw new BSLError(p.name + ': expects ' + want + ' argument' + ((p.min === 1 && p.max === 1) ? '' : 's') + ', but found ' + (n === 0 ? 'none' : (n < p.min ? 'only ' : '') + n), node);
}
class Interp {
  constructor(opts) {
    opts = opts || {};
    this.isl = !!opts.isl;
    this.stepLimit = opts.stepLimit || 3e6;
    this.maxDepth = opts.maxDepth || 2500;
    this.steps = 0; this.depth = 0;
    this.cov = null; this.frames = null; this.calls = null;
    this.vals = new Map();     // global constant values
    this.fns = new Map();      // name -> Closure
    this.pending = new Set();  // constants not yet evaluated
    this.fnPending = new Set(); // functions whose define has not been reached yet
  }
  load(src) {
    const prog = read(src);
    const an = analyze(prog, this.isl);
    this.prog = prog; this.an = an;
    return prog;
  }
  // run definitions and top-level expressions; queue tests. Throws BSLError on first runtime error.
  runProgram(onExpr) {
    const an = this.an;
    for (const [name, g] of an.globals) if (g.kind === 'const') this.pending.add(name);
    for (const [name, g] of an.globals) if (g.kind === 'fn') { this.fns.set(name, new Closure(name, g.params, g.body, g.node)); this.fnPending.add(name); }
    const tests = [];
    for (const it of an.items) {
      if (it.kind === 'define') {
        if (it.info.kind === 'fn') this.fnPending.delete(it.info.name);
        if (it.info.kind === 'const') {
          const v = this.eval(it.info.expr, null);
          this.vals.set(it.info.name, v); this.pending.delete(it.info.name);
        }
      } else if (it.kind === 'test') tests.push(it);
      else { const v = this.eval(it.node, null); if (onExpr) onExpr(it.node, v); }
    }
    return tests;
  }
  eval(node, env) { this.steps = this.steps || 0; return this.ev(node, env); }
  resetBudget(limit) { this.steps = 0; this.depth = 0; if (limit) this.stepLimit = limit; }
  ev(node, env) {
    if (++this.steps > this.stepLimit) throw new BSLError('this took too many steps (over ' + this.stepLimit.toLocaleString('en-US') + '), so it was stopped', node, 'limit');
    if (this.cov) this.cov.add(node.id);
    switch (node.k) {
      case 'lit': return node.v;
      case 'const': return node.v;
      case 'template': throw new BSLError('...: expected a finished expression, but found a template', node);
      case 'param': {
        const v = env[node.name];
        if (v === UNSET) throw new BSLError('local variable used before its definition: ' + node.name, node);
        return v;
      }
      case 'global': {
        if (this.pending.has(node.name)) throw new BSLError(node.name + ' is used here before its definition', node);
        if (this.fnPending.has(node.name)) throw new BSLError(node.name + ' is used here before its definition', node);
        return this.fns.has(node.name) ? this.fns.get(node.name) : this.vals.get(node.name);
      }
      case 'prim': {
        const it = node.items, p = node.prim, n = it.length - 1;
        const args = new Array(n);
        for (let i = 0; i < n; i++) args[i] = this.ev(it[i + 1], env);
        primArity(p, n, node);
        try { return p.fn(args, this); } catch (e) { if (e instanceof BSLError && !e.node) e.node = node; throw e; }
      }
      case 'call': {
        const it = node.items, n = it.length - 1;
        const fn = this.fns.get(it[0].name);
        if (this.fnPending.has(it[0].name)) throw new BSLError(it[0].name + ' is used here before its definition', it[0]);
        const args = new Array(n);
        for (let i = 0; i < n; i++) args[i] = this.ev(it[i + 1], env);
        return this.apply(fn, args, node);
      }
      case 'lambda': return new Closure('', node.params, node.body, node, env);
      case 'local': {
        const inner = Object.create(env || null);
        node.defs.forEach(d => { inner[d.name] = UNSET; });
        for (const d of node.defs) {
          const v = d.params ? new Closure(d.name, d.params, d.body, d.node, inner) : this.ev(d.expr, inner);
          inner[d.name] = v;
        }
        return this.ev(node.body, inner);
      }
      case 'app': {
        const it = node.items, f = this.ev(it[0], env), args = [];
        if (!isFn(f)) throw new BSLError('function call: expected a function after the open parenthesis, but received ' + rshow(f), it[0]);
        for (let i = 1; i < it.length; i++) args.push(this.ev(it[i], env));
        return this.applyValue(f, args, node);
      }
      case 'cond': {
        const it = node.items;
        for (let i = 1; i < it.length; i++) {
          const c = it[i];
          if (c.isElse) { this.note(node, c, i); return this.ev(c.items[1], env); }
          const q = this.ev(c.items[0], env);
          if (q === true) { this.note(node, c, i); return this.ev(c.items[1], env); }
          if (q !== false) throw new BSLError('cond: question result is not true or false: ' + rshow(q), c.items[0]);
        }
        throw new BSLError('cond: all question results were false', node);
      }
      case 'and': case 'or': {
        const it = node.items, isAnd = node.k === 'and';
        for (let i = 1; i < it.length; i++) {
          const v = this.ev(it[i], env);
          if (v !== true && v !== false) throw new BSLError(node.k + ': question result is not true or false: ' + rshow(v), it[i]);
          if (isAnd && !v) return false;
          if (!isAnd && v) return true;
        }
        return isAnd;
      }
      case 'if': {
        const q = this.ev(node.items[1], env);
        if (q !== true && q !== false) throw new BSLError('if: question result is not true or false: ' + rshow(q), node.items[1]);
        return this.ev(node.items[q ? 2 : 3], env);
      }
    }
    throw new BSLError('internal: cannot evaluate this expression', node);
  }
  note(condNode, clause, idx) {
    if (this.frames && this.frames.length) {
      const f = this.frames[this.frames.length - 1];
      f.chosen.push({ cond: condNode, clause, idx });
    }
  }
  // apply any function value: a built-in, a defined function or a lambda
  applyValue(f, args, node) {
    if (f instanceof Prim) {
      primArity(f, args.length, node);
      try { return f.fn(args, this); } catch (e) { if (e instanceof BSLError && !e.node) e.node = node; throw e; }
    }
    if (!isFn(f)) throw new BSLError('function call: expected a function after the open parenthesis, but received ' + rshow(f), node);
    const n = args.length, want = f.params.length;
    if (n !== want) throw new BSLError((f.name || 'lambda') + ': expects ' + (n > want ? 'only ' : '') + want + ' argument' + (want === 1 ? '' : 's') + ', but found ' + (n === 0 ? 'none' : (n < want ? 'only ' : '') + n), node);
    return this.apply(f, args, node);
  }
  apply(fn, args, node) {
    if (++this.depth > this.maxDepth) { this.depth = 0; throw new BSLError('the recursion went more than ' + this.maxDepth + ' calls deep, so it was stopped (does every recursive call get closer to a base case?)', node, 'depth'); }
    const env = Object.create(fn.env || null);
    for (let i = 0; i < fn.params.length; i++) env[fn.params[i]] = args[i];
    if (this.calls) this.calls.push({ fn: fn.name, args, depth: this.depth });
    let frame = null;
    if (this.frames) { frame = { fn: fn.name, args, chosen: [], depth: this.depth }; this.frames.push(frame); if (this.allFrames) this.allFrames.push(frame); }
    try { return this.ev(fn.body, env); }
    finally { this.depth--; if (frame) this.frames.pop(); }
  }
  // call a global function by name with JS values
  callByName(name, args) {
    const fn = this.fns.get(name) || (isFn(this.vals.get(name)) ? this.vals.get(name) : null);
    if (!fn) throw new BSLError(name + ': this function is not defined');
    if (fn instanceof Prim || fn.params.length !== args.length) { if (this.isl) return this.applyValue(fn, args, null); throw new BSLError(name + ': expects ' + fn.params.length + ' arguments, but found ' + args.length); }
    return this.apply(fn, args, fn.node);
  }
  // evaluate a source expression in this program's global environment
  evalSource(src) {
    const p = read(src);
    if (p.forms.length !== 1) throw new BSLError('expected exactly one expression', null, 'syntax');
    resolve(p.forms[0], null, this.an.ctx);
    return this.ev(p.forms[0], null);
  }
  // run one queued test
  runTest(t) {
    const it = t.node.items;
    const res = { node: t.node, which: t.which, line: t.node.line };
    try {
      const actual = this.ev(it[1], null);
      res.actual = actual;
      if (t.which === 'check-error') {
        res.pass = false; res.msg = 'check-error: expected an error, but got the value ' + show(actual); return res;
      }
      const expected = this.ev(it[2], null);
      res.expected = expected;
      if (t.which === 'check-within') {
        const d = this.ev(it[3], null);
        if (!isNum(d)) throw new BSLError('check-within: expects a number for the range, given ' + rshow(d), it[3]);
        res.pass = within(actual, expected, toF(d));
        if (!res.pass) res.msg = 'Actual value ' + show(actual) + ' is not within ' + show(d) + ' of expected value ' + show(expected) + '.';
      } else {
        const fnAt = isFn(actual) ? 0 : isFn(expected) ? 1 : -1;
        if (fnAt >= 0) { res.pass = false; res.msg = 'check-expect: cannot compare functions, but the ' + (fnAt ? 'second' : 'first') + ' argument ' + show(fnAt ? expected : actual) + ' is a function.'; return res; }
        const inex = hasInexact(actual) || hasInexact(expected);
        if (inex) { res.pass = false; res.inexact = true; res.msg = 'check-expect can\'t compare inexact numbers (got ' + show(inex) + '). Use check-within instead.'; return res; }
        res.pass = equalish(actual, expected);
        if (!res.pass) res.msg = 'Actual value ' + show(actual) + ' differs from ' + show(expected) + ', the expected value.';
      }
    } catch (e) {
      if (!(e instanceof BSLError)) e = wrapJsError(e, it[1]);
      if (t.which === 'check-error') { res.pass = true; res.errored = e; return res; }
      res.pass = false; res.error = e; res.msg = e.message;
    }
    return res;
  }
}
function wrapJsError(e, node) {
  if (e instanceof RangeError) return new BSLError('the recursion went too deep for the browser, so it was stopped (does every recursive call get closer to a base case?)', node, 'depth');
  return new BSLError('internal error: ' + e.message, node, 'internal');
}
CS.wrapJsError = wrapJsError;
CS.Interp = Interp;

/* run a whole program the way DrRacket's Run button does */
CS.runAll = function (src, opts) {
  opts = opts || {};
  const I = new Interp(opts);
  const out = { interp: I, outputs: [], tests: [], error: null };
  try { I.load(src); }
  catch (e) { out.error = e instanceof BSLError ? e : wrapJsError(e); return out; }
  if (opts.coverage) I.cov = new Set();
  let queued;
  try { queued = I.runProgram((node, v) => out.outputs.push({ node, value: v })); }
  catch (e) { out.error = e instanceof BSLError ? e : wrapJsError(e); return out; }
  for (const t of queued) { I.resetBudget(); out.tests.push(I.runTest(t)); }
  return out;
};

/* collect expression nodes eligible for coverage (DrRacket-style highlighting) */
CS.coverable = function (an) {
  const out = [];
  function walk(n, parent) {
    if (!n) return;
    if (n.type === 'list') {
      if (n.k === 'clause') { if (!n.isElse) walk(n.items[0], n); walk(n.items[1], n); return; }
      out.push(n);
      if (n.k === 'lit') return;
      const start = (n.k === 'cond') ? 1 : 1;
      for (let i = start; i < n.items.length; i++) walk(n.items[i], n);
      return;
    }
    if (n.k === 'else') return;
    out.push(n);
  }
  for (const it of an.items) {
    if (it.kind === 'define') walk(it.info.kind === 'fn' ? it.info.body : it.info.expr, null);
  }
  return out;
};

})(typeof window !== 'undefined' ? window : globalThis);

/* Course-rule stepper: one substitution step at a time (L01-L03 rules). */
(function (G) {
'use strict';
const CS = G.CS;
const { BSLError, EMPTY, Pair, Sym, Char, isNum, show, PRIMS, CONSTS, sym } = CS;

/* term forms:
   {t:'v', v}                 value
   {t:'id', name}             constant or builtin constant
   {t:'app', f, args, br}     function application (builtin or user)
   {t:'cond', cl:[{q|null(else), a, br}], br}
   {t:'and'|'or', args, br}
   {t:'if', q, a, b, br}
*/
const V = v => ({ t: 'v', v });
function isVal(t) { return t.t === 'v'; }

// convert a reader node to a term. ctx: {fns:Set, consts:Map(name->value), params:Set}
function toTerm(n, ctx) {
  switch (n.type) {
    case 'num': case 'str': case 'char': case 'bool': return V(n.v);
    case 'quote': {
      const d = n.datum;
      if (d.type === 'id') return V(sym(d.name));
      if (d.type === 'list' && !d.items.length) return V(EMPTY);
      return V(quoteVal(d));
    }
    case 'id':
      if (n.name === 'empty') return V(EMPTY);
      if (ctx.params && ctx.params.has(n.name)) return { t: 'id', name: n.name, param: true };
      return { t: 'id', name: n.name };
    case 'list': {
      if (!n.items.length) throw new BSLError('function call: expected a function after the open parenthesis, but nothing\'s there', n, 'syntax');
      const h = n.items[0];
      if (h.type !== 'id') throw new BSLError('function call: expected a function after the open parenthesis', n, 'syntax');
      const rest = n.items.slice(1);
      if (h.name === 'cond') {
        return { t: 'cond', br: n.br, cl: rest.map(c => {
          if (c.type !== 'list' || c.items.length !== 2) throw new BSLError('cond: expected a clause with a question and an answer', c, 'syntax');
          const q = c.items[0];
          return { q: (q.type === 'id' && q.name === 'else') ? null : toTerm(q, ctx), a: toTerm(c.items[1], ctx), br: c.br };
        }) };
      }
      if (h.name === 'and' || h.name === 'or') return { t: h.name, br: n.br, args: rest.map(x => toTerm(x, ctx)) };
      if (h.name === 'if') return { t: 'if', br: n.br, q: toTerm(rest[0], ctx), a: toTerm(rest[1], ctx), b: toTerm(rest[2], ctx) };
      if (h.name === 'quote') return V(quoteVal(rest[0]));
      const t = { t: 'app', f: h.name, br: n.br, args: rest.map(x => toTerm(x, ctx)) };
      return valueize(t);
    }
  }
  throw new BSLError('cannot step this expression', n, 'syntax');
}
function quoteVal(d) {
  if (d.type === 'id') return sym(d.name);
  if (d.type === 'list') return CS.arrayToList(d.items.map(quoteVal));
  return d.v;
}
// (list v ...) and (cons v list-value) with value args are values already
function valueize(t) {
  if (t.t === 'app' && (t.f === 'list' || t.f === 'cons') && t.args.every(isVal)) {
    if (t.f === 'list') return V(CS.arrayToList(t.args.map(a => a.v)));
    if (t.args.length === 2 && CS.isList(t.args[1].v)) return V(new Pair(t.args[0].v, t.args[1].v));
  }
  return t;
}

function subst(t, env) {
  switch (t.t) {
    case 'v': return t;
    case 'id': return (t.param && env.has(t.name)) ? env.get(t.name) : t;
    case 'app': return valueize({ t: 'app', f: t.f, br: t.br, args: t.args.map(a => subst(a, env)) });
    case 'cond': return { t: 'cond', br: t.br, cl: t.cl.map(c => ({ q: c.q && subst(c.q, env), a: subst(c.a, env), br: c.br })) };
    case 'and': case 'or': return { t: t.t, br: t.br, args: t.args.map(a => subst(a, env)) };
    case 'if': return { t: 'if', br: t.br, q: subst(t.q, env), a: subst(t.a, env), b: subst(t.b, env) };
  }
  return t;
}

class StepError { constructor(msg) { this.msg = msg; } }

/* world: {fns: Map(name -> {params, body(term)}), consts: Map(name -> value)} */
function step(t, W) {
  switch (t.t) {
    case 'v': return null;
    case 'id': {
      if (W.consts.has(t.name)) return { term: V(W.consts.get(t.name)), rule: 'constant ' + t.name };
      if (CONSTS.has(t.name)) return { term: V(CONSTS.get(t.name)), rule: 'constant ' + t.name };
      if (W.fns.has(t.name) || PRIMS.has(t.name)) return { error: t.name + ': expected a function call, but there is no open parenthesis before this function' };
      return { error: t.name + ': this variable is not defined' };
    }
    case 'app': {
      for (let i = 0; i < t.args.length; i++) {
        if (!isVal(t.args[i])) {
          const r = step(t.args[i], W);
          if (!r || r.error) return r;
          const args = t.args.slice(); args[i] = r.term;
          return { term: valueize({ t: 'app', f: t.f, br: t.br, args }), rule: r.rule };
        }
      }
      const vals = t.args.map(a => a.v);
      if (W.fns.has(t.f)) {
        const fn = W.fns.get(t.f);
        if (fn.params.length !== vals.length) return { error: t.f + ': expects ' + fn.params.length + ' argument' + (fn.params.length === 1 ? '' : 's') + ', but found ' + (vals.length < fn.params.length ? 'only ' : '') + vals.length };
        const env = new Map(); fn.params.forEach((p, i) => env.set(p, t.args[i]));
        return { term: subst(fn.body, env), rule: 'apply ' + t.f + ' (Rule 2: substitute the arguments into the body)' };
      }
      const p = PRIMS.get(t.f);
      if (!p) return { error: t.f + ': this function is not defined' };
      if (vals.length < p.min || vals.length > p.max) return { error: t.f + ': expects ' + (p.min === p.max ? p.min : 'at least ' + p.min) + ' argument' + (p.min === 1 ? '' : 's') + ', but found ' + vals.length };
      try { return { term: V(p.fn(vals)), rule: t.f + ' (Rule 0: built-in function)' }; }
      catch (e) { if (e instanceof BSLError) return { error: e.message }; throw e; }
    }
    case 'cond': {
      if (!t.cl.length) return { error: 'cond: all question results were false' };
      const c = t.cl[0];
      if (c.q === null) return { term: c.a, rule: 'cond: [else answer] ⇒ answer' };
      if (isVal(c.q)) {
        if (c.q.v === true) return { term: c.a, rule: 'cond: first question is true ⇒ its answer' };
        if (c.q.v === false) {
          if (t.cl.length === 1) return { error: 'cond: all question results were false' };
          return { term: { t: 'cond', br: t.br, cl: t.cl.slice(1) }, rule: 'cond: drop the clause whose question is false' };
        }
        return { error: 'cond: question result is not true or false: ' + CS.rshow(c.q.v) };
      }
      const r = step(c.q, W);
      if (!r || r.error) return r;
      return { term: { t: 'cond', br: t.br, cl: [{ q: r.term, a: c.a, br: c.br }].concat(t.cl.slice(1)) }, rule: r.rule };
    }
    case 'and': case 'or': {
      const isAnd = t.t === 'and';
      for (let i = 0; i < t.args.length; i++) {
        const a = t.args[i];
        if (isVal(a)) {
          if (a.v !== true && a.v !== false) return { error: t.t + ': question result is not true or false: ' + CS.rshow(a.v) };
          if (isAnd && a.v === false) return { term: V(false), rule: 'and: a false argument ⇒ false' };
          if (!isAnd && a.v === true) return { term: V(true), rule: 'or: a true argument ⇒ true' };
          continue;
        }
        const r = step(a, W);
        if (!r || r.error) return r;
        const args = t.args.slice(); args[i] = r.term;
        return { term: { t: t.t, br: t.br, args }, rule: r.rule };
      }
      return { term: V(isAnd), rule: isAnd ? 'and: every argument is true ⇒ true' : 'or: every argument is false ⇒ false' };
    }
    case 'if': {
      if (isVal(t.q)) {
        if (t.q.v === true) return { term: t.a, rule: 'if: true ⇒ first answer' };
        if (t.q.v === false) return { term: t.b, rule: 'if: false ⇒ second answer' };
        return { error: 'if: question result is not true or false: ' + CS.rshow(t.q.v) };
      }
      const r = step(t.q, W);
      if (!r || r.error) return r;
      return { term: { t: 'if', br: t.br, q: r.term, a: t.a, b: t.b }, rule: r.rule };
    }
  }
  return null;
}

function printTerm(t) {
  switch (t.t) {
    case 'v': return show(t.v);
    case 'id': return t.name;
    case 'app': return '(' + [t.f].concat(t.args.map(printTerm)).join(' ') + ')';
    case 'cond': return '(cond ' + t.cl.map(c => '[' + (c.q ? printTerm(c.q) : 'else') + ' ' + printTerm(c.a) + ']').join(' ') + ')';
    case 'and': case 'or': return '(' + t.t + ' ' + t.args.map(printTerm).join(' ') + ')';
    case 'if': return '(if ' + printTerm(t.q) + ' ' + printTerm(t.a) + ' ' + printTerm(t.b) + ')';
  }
  return '?';
}

function termEq(a, b) {
  if (a.t !== b.t) return false;
  switch (a.t) {
    case 'v': {
      if (isNum(a.v) && isNum(b.v)) return CS.num.cmp(a.v, b.v) === 0 && ((a.v instanceof CS.Flo) === (b.v instanceof CS.Flo));
      return CS.equalish(a.v, b.v);
    }
    case 'id': return a.name === b.name;
    case 'app': return a.f === b.f && a.args.length === b.args.length && a.args.every((x, i) => termEq(x, b.args[i]));
    case 'cond': return a.cl.length === b.cl.length && a.cl.every((c, i) => ((c.q === null) === (b.cl[i].q === null)) && (c.q === null || termEq(c.q, b.cl[i].q)) && termEq(c.a, b.cl[i].a));
    case 'and': case 'or': return a.args.length === b.args.length && a.args.every((x, i) => termEq(x, b.args[i]));
    case 'if': return termEq(a.q, b.q) && termEq(a.a, b.a) && termEq(a.b, b.b);
  }
  return false;
}

/* Build a stepping world from definitions source; constants are pre-evaluated ("already simplified"). */
function makeWorld(defsSrc) {
  const I = new CS.Interp();
  I.load(defsSrc || '');
  I.runProgram();
  const fns = new Map(), consts = new Map();
  for (const [name, g] of I.an.globals) {
    if (g.kind === 'fn') fns.set(name, { params: g.params, body: toTerm(g.body, { params: new Set(g.params) }) });
    else consts.set(name, I.vals.get(name));
  }
  return { fns, consts };
}

/* full trace: [{term, rule}] ending with a value or {error} */
function trace(exprSrc, W, maxSteps) {
  const p = CS.read(exprSrc);
  let t = toTerm(p.forms[0], {});
  const out = [{ term: t, text: printTerm(t) }];
  for (let k = 0; k < (maxSteps || 400); k++) {
    const r = step(t, W);
    if (!r) break;
    if (r.error) { out.push({ error: r.error }); break; }
    t = r.term;
    out.push({ term: t, text: printTerm(t), rule: r.rule });
  }
  return out;
}

/* parse a student's step answer into a term (or {error:true} if they wrote ERROR) */
function parseAnswer(text) {
  const s = (text || '').trim();
  if (!s) return { blank: true };
  if (/^error\b/i.test(s)) return { error: true };
  try {
    const p = CS.read(s);
    if (p.forms.length !== 1) return { bad: 'Write exactly one expression.' };
    return { term: toTerm(p.forms[0], {}) };
  } catch (e) {
    return { bad: e.message || String(e) };
  }
}

CS.stepper = { toTerm, step, trace, printTerm, termEq, makeWorld, parseAnswer, isVal };
})(typeof window !== 'undefined' ? window : globalThis);

/* Grading for the CS135 practice lab: hidden tests, pinpointing, mutants, lints. */
(function (G) {
'use strict';
const CS = G.CS;
const { BSLError, Interp, read, analyze, show, equalish, within, hasInexact, EMPTY, Pair, Rat, isNum } = CS;

/* ---------------- allowed constructs by lecture ---------------- */
const LEVEL_ADDS = {
  1: '+ - * / = < > <= >= and define expt false max min not or quotient remainder sqr true',
  2: 'abs acos asin atan cos e exp inexact? log number? boolean? pi sin sqrt tan',
  3: 'check-expect check-within cond else symbol? symbol=? zero?',
  4: 'sub1', 5: 'cons cons? empty empty? first list? rest', 6: 'add1 length', 7: 'even? odd? second third',
  8: 'list', 9: 'append', 10: 'reverse', 11: '',
  12: 'char? char=? char<? char<=? char>? char>=? string? string=? string<? string<=? string>? string>=? string->list list->string',
  13: '', 14: '', 15: '', 16: 'local', 17: 'filter lambda', 18: 'sort', 19: 'build-list foldl foldr map string-append', 20: '', 21: 'random', 22: '', 23: ''
};
const LAST_LEVEL = 23;
const FIRST_LEVEL = {};
for (let l = 1; l <= LAST_LEVEL; l++) for (const w of LEVEL_ADDS[l].split(/\s+/).filter(Boolean)) FIRST_LEVEL[w] = l;
function allowedSet(level, extra) {
  const s = new Set();
  for (let l = 1; l <= level; l++) for (const w of LEVEL_ADDS[l].split(/\s+/).filter(Boolean)) s.add(w);
  (extra || []).forEach(w => s.add(w));
  return s;
}
CS.allowedSet = allowedSet; CS.FIRST_LEVEL = FIRST_LEVEL;

/* ---------------- helpers ---------------- */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const text = (src, n) => src.slice(n.s, n.e);
const clip = (s, n) => { s = s.replace(/\s+/g, ' '); return s.length > (n || 70) ? s.slice(0, (n || 70) - 1) + '…' : s; };
function walk(n, f, parent) {
  if (!n) return;
  if (f(n, parent) === false) return;
  if (n.type === 'list') for (const c of n.items) walk(c, f, n);
  if (n.type === 'quote') { /* quoted data: skip */ }
}
function fnNodes(an) { const out = []; for (const [name, g] of an.globals) if (g.kind === 'fn') out.push(g); return out; }
function valueShow(v) { return v instanceof Error ? 'error: ' + v.message : show(v); }
function sameResult(a, b) {
  const ae = a instanceof Error, be = b instanceof Error;
  if (ae || be) return ae && be;
  if (hasInexact(a) || hasInexact(b)) return within(a, b, 1e-6) && !!hasInexact(a) === !!hasInexact(b);
  return equalish(a, b);
}
CS.sameResult = sameResult;
// a problem can supply its own comparison, for answers whose order doesn't matter
const sameFor = p => p.same ? (a, b) => a instanceof Error || b instanceof Error ? sameResult(a, b) : p.same(a, b) : sameResult;

/* evaluate a call string; returns value or BSLError */
function evalIn(I, src, limit) {
  I.resetBudget(limit || 2e6);
  try { return I.evalSource(src); }
  catch (e) { return e instanceof BSLError ? e : CS.wrapJsError(e); }
}
function callIn(I, name, args, limit) {
  I.resetBudget(limit || 2e6);
  try { return I.callByName(name, args); }
  catch (e) { return e instanceof BSLError ? e : CS.wrapJsError(e); }
}

/* load a program; returns {I, error} where error is a BSLError (syntax or top-level runtime) */
function loadProgram(src, opts) {
  const I = new Interp(opts || {});
  try { I.load(src); } catch (e) { return { I, error: e instanceof BSLError ? e : CS.wrapJsError(e), stage: 'load' }; }
  if (opts && opts.coverage) I.cov = new Set();
  let tests;
  try { I.resetBudget(5e6); tests = I.runProgram(); }
  catch (e) { return { I, error: e instanceof BSLError ? e : CS.wrapJsError(e), stage: 'run' }; }
  return { I, tests };
}
CS.loadProgram = loadProgram;

/* ---------------- problem preparation ---------------- */
const refCache = new Map();
function refProgram(p) {
  const key = p.id + '|' + p.ref;
  if (refCache.has(key)) return refCache.get(key);
  const r = loadProgram(p.ref, { isl: p.isl });
  if (r.error) throw new Error('reference solution for ' + p.id + ' failed: ' + r.error.message);
  refCache.set(key, r.I);
  return r.I;
}
function expectedFor(p) {
  if (p._expected) return p._expected;
  const I = refProgram(p);
  p._expected = p.tests.map(t => evalIn(I, t.call));
  return p._expected;
}
CS.refProgram = refProgram; CS.expectedFor = expectedFor;

/* ---------------- types / contracts ---------------- */
const BASE = new Set(['Nat', 'Int', 'Rat', 'Num', 'Bool', 'Sym', 'Str', 'Char', 'Any', 'Atom']);
const ALIAS = { Number: 'Num', Natural: 'Nat', Integer: 'Int', Boolean: 'Bool', Symbol: 'Sym', String: 'Str', Character: 'Char', Real: 'Num', Rational: 'Rat', Float: 'Num', bool: 'Bool', num: 'Num', nat: 'Nat', int: 'Int', sym: 'Sym', str: 'Str', char: 'Char', any: 'Any' };
function typeOf(node, named, notes, depth) {
  depth = depth || 0;
  if (depth > 20) return { k: 'name', name: '…' };
  switch (node.type) {
    case 'id': {
      if (node.name === 'empty') return { k: 'lit', v: 'empty' };
      if (BASE.has(node.name)) return { k: 'base', name: node.name };
      if (ALIAS[node.name]) { notes && notes.push('Write `' + ALIAS[node.name] + '`, not `' + node.name + '`: the course uses the short type names.'); return { k: 'base', name: ALIAS[node.name] }; }
      if (named && named[node.name]) return typeOf(read(named[node.name]).forms[0], named, notes, depth + 1);
      return { k: 'name', name: node.name };
    }
    case 'quote': return { k: 'lit', v: "'" + (node.datum.type === 'id' ? node.datum.name : text(node.datum._src || '', node.datum)) };
    case 'num': return { k: 'lit', v: CS.num.fmtNum(node.v) };
    case 'bool': return { k: 'lit', v: String(node.v) };
    case 'str': return { k: 'lit', v: JSON.stringify(node.v) };
    case 'list': {
      const arrow = node.items.findIndex(x => x.type === 'id' && x.name === '->');
      if (arrow >= 0) {
        if (arrow !== node.items.length - 2) return { k: 'bad' };
        return { k: 'fn', params: node.items.slice(0, arrow).map(x => typeOf(x, named, notes, depth + 1)), result: typeOf(node.items[arrow + 1], named, notes, depth + 1) };
      }
      const h = node.items[0];
      if (!h || h.type !== 'id') return { k: 'bad' };
      const args = node.items.slice(1).map(x => typeOf(x, named, notes, depth + 1));
      if (h.name === 'listof' && args.length === 1) return { k: 'listof', t: args[0] };
      if (h.name === 'anyof') {
        const flat = [];
        for (const a of args) { if (a.k === 'anyof') flat.push(...a.items); else flat.push(a); }
        return { k: 'anyof', items: flat };
      }
      if (h.name === 'list') return { k: 'tuple', items: args };
      if (h.name === 'cons' && args.length === 2) {
        const tail = args[1];
        if (tail.k === 'lit' && tail.v === 'empty') return { k: 'tuple', items: [args[0]] };
        if (tail.k === 'tuple') return { k: 'tuple', items: [args[0]].concat(tail.items) };
        if (tail.k === 'listof') return { k: 'listof', t: tail.t, consFirst: args[0] };
      }
      return { k: 'bad', head: h.name };
    }
  }
  return { k: 'bad' };
}
function canon(t) {
  switch (t.k) {
    case 'base': return t.name;
    case 'name': return t.name;
    case 'lit': return t.v;
    case 'listof': return '(listof ' + canon(t.t) + ')';
    case 'fn': return '(' + t.params.concat([null]).map(x => x ? canon(x) : '->').join(' ') + ' ' + canon(t.result) + ')';
    case 'tuple': return '(list ' + t.items.map(canon).join(' ') + ')';
    case 'anyof': {
      const s = Array.from(new Set(t.items.map(canon))).sort();
      return s.length === 1 ? s[0] : '(anyof ' + s.join(' ') + ')';
    }
  }
  return '?';
}
function parseContract(str, named) {
  // "name: T1 T2 -> R" or "T1 T2 -> R"
  const notes = [];
  let s = str.replace(/^\s*;+\s*/, '').trim();
  let name = null;
  const m = /^([^\s:()]+)\s*:\s*(.*)$/.exec(s);
  if (m) { name = m[1]; s = m[2]; }
  s = s.replace(/→/g, '->');
  let p;
  try { p = read(s); } catch (e) { return { error: 'Could not read the contract: ' + e.message }; }
  const forms = p.forms;
  forms.forEach(f => attachSrc(f, s));
  const arrows = forms.map((f, i) => (f.type === 'id' && f.name === '->') ? i : -1).filter(i => i >= 0);
  if (arrows.length !== 1) return { name, error: arrows.length ? 'A contract has exactly one `->`.' : 'A contract needs `->` between the parameter types and the result type.' };
  const a = arrows[0];
  const params = forms.slice(0, a).map(f => typeOf(f, named, notes));
  const res = forms.slice(a + 1);
  if (res.length !== 1) return { name, error: res.length ? 'There should be exactly one result type after `->` (use (anyof …) for several).' : 'Missing the result type after `->`.' };
  const result = typeOf(res[0], named, notes);
  const bad = params.concat([result]).find(t => t.k === 'bad');
  if (bad) return { name, error: 'Unrecognized type' + (bad.head ? ' form `(' + bad.head + ' …)`' : '') + '. Use Nat Int Rat Num Bool Sym Str Char Any, (listof X), (anyof …), (list X Y …), a function type such as (X -> Bool), or a data-definition name.' };
  return { name, params, result, notes, text: forms.map(f => s.slice(f.s, f.e)).join(' ') };
}
function attachSrc(n, s) { n._src = s; if (n.type === 'list') n.items.forEach(c => attachSrc(c, s)); if (n.type === 'quote') attachSrc(n.datum, s); }
function contractCanon(c) {
  // type variables are the same up to renaming: (A -> B) matches (X -> Y)
  const vars = new Map();
  return (c.params.map(canon).join(' ') + ' -> ' + canon(c.result)).replace(/[^\s()]+/g, w => {
    if (!/^[A-Z]$/.test(w)) return w;
    if (!vars.has(w)) vars.set(w, '?' + vars.size);
    return vars.get(w);
  });
}
CS.parseContract = parseContract; CS.contractCanon = contractCanon;

function compareContract(user, accepted, named, paramNames) {
  // accepted: array of strings without name; returns {ok, msgs}
  const accs = accepted.map(a => parseContract(a, named)).filter(a => !a.error);
  const uc = contractCanon(user);
  if (accs.some(a => contractCanon(a) === uc)) return { ok: true, msgs: [] };
  const best = accs[0];
  const msgs = [];
  if (user.params.length !== best.params.length) {
    msgs.push('The function has ' + best.params.length + ' parameter' + (best.params.length === 1 ? '' : 's') + ' but the contract lists ' + user.params.length + ' type' + (user.params.length === 1 ? '' : 's') + '.');
    return { ok: false, msgs };
  }
  const hasUnknown = t => canon(t).split(/[\s()]+/).some(w => /^[A-Z]/.test(w) && !BASE.has(w));
  user.params.forEach((t, i) => {
    const ok = accs.some(a => canon(a.params[i]) === canon(t));
    if (!ok) msgs.push((paramNames && paramNames[i] ? 'Parameter `' + paramNames[i] + '`' : 'Parameter ' + (i + 1)) + ': you wrote `' + canon(t) + '`' + typeHint(t, best.params[i]) + (hasUnknown(t) ? ' (if this is your own data-definition name, make sure it matches the problem\'s data)' : ''));
  });
  if (!accs.some(a => canon(a.result) === canon(user.result))) msgs.push('Result: you wrote `' + canon(user.result) + '`' + typeHint(user.result, best.result));
  return { ok: false, msgs };
}
function typeHint(got, want) {
  const g = canon(got), w = canon(want);
  const order = ['Nat', 'Int', 'Rat', 'Num'];
  if (order.includes(g) && order.includes(w)) {
    return order.indexOf(g) < order.indexOf(w) ? ', which is too narrow: the values can be any `' + w + '`.' : ', which is too broad: the values are always `' + w + '`.';
  }
  if (g === 'Any' && w !== 'Any') return ', which is too broad: give the most precise type, `' + w + '`.';
  if (w === 'Any' && g !== 'Any') return ', but the function works on anything here, so it consumes `Any`.';
  if (/^\(listof/.test(w) && !/^\(listof/.test(g)) return ', but this is a list: `' + w + '`.';
  if (/^\(anyof/.test(w)) return ', but it can be one of several kinds: `' + w + '`.';
  return '; expected `' + w + '`.';
}
CS.compareContract = compareContract;

/* ---------------- DrRacket-style indentation ---------------- */
const DEFINE_LIKE = new Set(['define', 'lambda', 'local', 'define-struct', 'λ', 'let', 'let*', 'letrec']);
const BEGIN_LIKE = new Set(['cond', 'begin', 'case']);
function computeIndents(src) {
  const lines = src.split('\n');
  const res = new Array(lines.length).fill(null);
  const stack = [];
  let inStr = false, blockDepth = 0;
  for (let L = 0; L < lines.length; L++) {
    const ln = lines[L];
    if (L > 0 && !inStr && blockDepth === 0) {
      const S = stack[stack.length - 1];
      let ind = 0;
      if (S) {
        if (!S.first) ind = S.col + 1;
        else if (S.first.line !== S.line) ind = S.first.col;
        else if (S.first.atom && DEFINE_LIKE.has(S.first.atom)) ind = S.col + 2;
        else if (S.first.atom && BEGIN_LIKE.has(S.first.atom)) ind = (S.second && S.second.line === S.line) ? S.second.col : S.col + 2;
        else if (S.first.atom) ind = (S.second && S.second.line === S.line) ? S.second.col : S.first.col;
        else ind = S.first.col;
      }
      res[L] = ind;
    }
    let i = 0;
    while (i < ln.length) {
      const c = ln[i];
      if (inStr) { if (c === '\\') i += 2; else { if (c === '"') inStr = false; i++; } continue; }
      if (blockDepth) { if (c === '|' && ln[i + 1] === '#') { blockDepth--; i += 2; } else if (c === '#' && ln[i + 1] === '|') { blockDepth++; i += 2; } else i++; continue; }
      if (c === ';') break;
      if (c === '#' && ln[i + 1] === '|') { blockDepth++; i += 2; continue; }
      if (/\s/.test(c)) { i++; continue; }
      const top = stack[stack.length - 1];
      const elemStart = (atom) => { if (top) { const e = { col: i, line: L, atom }; if (!top.first) top.first = e; else if (!top.second) top.second = e; } };
      if (c === '(' || c === '[' || c === '{') { elemStart(null); stack.push({ col: i, line: L, first: null, second: null }); i++; continue; }
      if (c === ')' || c === ']' || c === '}') { stack.pop(); i++; continue; }
      if (c === '"') { elemStart('"'); inStr = true; i++; continue; }
      if (c === "'") { i++; continue; }
      if (c === '#' && ln[i + 1] === '\\') { elemStart('#\\'); i += 3; while (i < ln.length && /[A-Za-z]/.test(ln[i]) && /[A-Za-z]/.test(ln[i - 1])) i++; continue; }
      let j = i; while (j < ln.length && !/[\s()\[\]{}";]/.test(ln[j])) j++;
      elemStart(ln.slice(i, j)); i = j;
    }
  }
  return res;
}
function reindent(src) {
  const lines = src.split('\n');
  // indent progressively: each line's indentation depends on previous lines as reindented
  const out = [];
  for (let L = 0; L < lines.length; L++) {
    const body = lines[L].replace(/^[ \t]+/, '');
    if (L === 0) { out.push(lines[L].replace(/^[ \t]+/, '') === lines[L] ? lines[L] : body); continue; }
    const ind = computeIndents(out.concat([body]).join('\n'))[L];
    out.push(ind === null || body === '' ? (ind === null ? lines[L] : '') : ' '.repeat(ind) + body);
  }
  return out.join('\n');
}
CS.computeIndents = computeIndents; CS.reindent = reindent;

/* ---------------- lints ---------------- */
function lintRecursion(src, an, p) {
  const issues = [];
  const rules = p.rules || 'v2';
  if (rules === 'none' && p.isl) return lintNoRecursion(an, givenNames(p));
  for (const g of fnNodes(an)) {
    const params = g.params;
    const calls = [];
    walk(g.body, (n) => { if (n.type === 'list' && n.k === 'call' && n.items[0].name === g.name) calls.push(n); });
    if (!calls.length) continue;
    if (rules === 'none') { issues.push({ sev: 'error', cat: 'rules', line: calls[0].line, msg: '`' + g.name + '` is recursive, but this problem allows no recursion.' }); continue; }
    let usesSub1 = new Set(), usesRest = new Set();
    for (const c of calls) {
      const kinds = c.items.slice(1).map((a, i) => {
        if (a.type === 'id' && a.name === params[i]) return 'same';
        if (a.type === 'list' && a.items[0].type === 'id' && a.items.length === 2 && a.items[1].type === 'id' && a.items[1].name === params[i]) {
          if (a.items[0].name === 'rest') { usesRest.add(params[i]); return 'rest'; }
          if (a.items[0].name === 'sub1') { usesSub1.add(params[i]); return 'sub1'; }
        }
        return 'other';
      });
      if (rules === 'any') {
        if (kinds.every(k => k === 'same')) issues.push({ sev: 'error', cat: 'rules', line: c.line, msg: '`' + clip(text(src, c), 60) + '` calls `' + g.name + '` with exactly the same arguments, so it never stops.' });
        continue;
      }
      const smaller = kinds.filter(k => k === 'rest' || k === 'sub1').length;
      const other = kinds.map((k, i) => k === 'other' ? i : -1).filter(i => i >= 0);
      const where = 'In `' + clip(text(src, c), 60) + '`';
      // specific diagnoses for "other" arguments
      for (const i of other) {
        const a = c.items[i + 1], t = text(src, a).replace(/\s+/g, ' ');
        const pn = params[i];
        let why = null;
        if (new RegExp('^\\(rest \\(rest ' + escRe(pn) + '\\)\\)$').test(t)) why = '`' + t + '` skips two elements at once. The Rules for Recursion only allow `(rest ' + pn + ')`; look at `(second ' + pn + ')` instead, or keep the previous element in a parameter.';
        else if (new RegExp('^\\(- ' + escRe(pn) + ' 1\\)$').test(t)) why = 'Write `(sub1 ' + pn + ')`, not `' + t + '`: the rules say to recur with sub1.';
        else if (new RegExp('^\\((- ' + escRe(pn) + ' \\d+|quotient ' + escRe(pn) + ' \\d+|sub1 \\(sub1 ' + escRe(pn) + '\\))\\)$').test(t)) why = '`' + t + '` doesn\'t follow the Rules for Recursion: a Nat argument may only change by `(sub1 ' + pn + ')`.';
        else if (new RegExp('^\\(add1 ' + escRe(pn) + '\\)$').test(t) && rules !== 'acc') why = '`' + t + '` moves away from the base case. To count up, use an accumulator (L10) or count down and compute with arithmetic.';
        if (!why && rules !== 'acc' && a.type === 'id' && params.includes(a.name)) why = 'it passes `' + a.name + '` where `' + pn + '` goes, swapping the arguments. Under the Rules for Recursion each argument must stay in its own position, either unchanged or made smaller (`(rest ' + pn + ')`). Handle the two lists with separate clauses instead.';
        if (why) issues.push({ sev: 'error', cat: 'rules', line: a.line, msg: where + ': ' + why });
        else if (rules !== 'acc') issues.push({ sev: 'error', cat: 'rules', line: a.line, msg: where + ': the argument `' + clip(t, 40) + '` for `' + pn + '` changes, but isn\'t `(rest ' + pn + ')` or `(sub1 ' + pn + ')`. Changing an argument freely is accumulative recursion (L10)' + (rules === 'final' || rules === 'v2' || rules === 'v1' ? ', which this problem doesn\'t allow.' : '.') });
      }
      if (!smaller && !other.length) issues.push({ sev: 'error', cat: 'rules', line: c.line, msg: where + ': no argument gets closer to a base case (no `(rest …)` or `(sub1 …)`), so the recursion may never stop.' });
      else if ((rules === 'v1' || rules === 'v2') && smaller > 1) issues.push({ sev: 'error', cat: 'rules', line: c.line, msg: where + ': two arguments change at once. The second version of the Rules for Recursion allows only one; recursing on several arguments is L09\'s final version.' });
    }
    // termination tests
    if (rules === 'any') { usesSub1 = new Set(); usesRest = new Set(); }
    const bodyText = text(src, g.body);
    const terminates = pn => new RegExp('\\(zero\\? ' + escRe(pn) + '\\)').test(bodyText) || new RegExp('\\((empty\\?|cons\\?) (\\(rest )?' + escRe(pn) + '\\)?\\)').test(bodyText);
    const anyOk = Array.from(usesSub1).concat(Array.from(usesRest)).some(terminates);
    if (anyOk) { usesSub1 = new Set(Array.from(usesSub1).filter(terminates)); usesRest = new Set(Array.from(usesRest).filter(terminates)); }
    for (const pn of usesSub1) if (!new RegExp('\\(zero\\? ' + escRe(pn) + '\\)').test(bodyText)) issues.push({ sev: 'warn', cat: 'rules', line: g.node.line, msg: '`' + g.name + '` recurs with `(sub1 ' + pn + ')`, so test termination with `(zero? ' + pn + ')` (rule 2).' });
    for (const pn of usesRest) if (!new RegExp('\\((empty\\?|cons\\?) (\\(rest )?' + escRe(pn) + '\\)?\\)').test(bodyText)) issues.push({ sev: 'warn', cat: 'rules', line: g.node.line, msg: '`' + g.name + '` recurs with `(rest ' + pn + ')`, so test termination with `(empty? ' + pn + ')` (rule 3).' });
    // exponential: same recursive call evaluated twice in one call
    const callTexts = calls.map(c => text(src, c).replace(/\s+/g, ' '));
    const dup = callTexts.find((t, i) => callTexts.indexOf(t) !== i && twiceReachable(calls.filter((c, k) => callTexts[k] === t), g.body));
    if (dup) issues.push({ sev: 'error', cat: 'efficiency', line: calls[callTexts.lastIndexOf(dup)].line, msg: '`' + clip(dup, 50) + '` can be evaluated twice in one call (e.g. once in a cond question and again in its answer). That makes the function exponential (L08). Compute it once: ' + (p.isl ? 'give it a name with `local`.' : 'pass it to a helper, or use `max`/`min`.') });
    // costly built-ins in recursive bodies
    const costly = [];
    if (rules !== 'any') walk(g.body, (n) => { if (n.type === 'list' && n.k === 'prim' && ['length', 'reverse', 'append'].includes(n.items[0].name)) costly.push(n); });
    for (const n of costly) {
      const nm = n.items[0].name;
      if (nm === 'append' && n.items.length === 3 && n.items[2].type === 'list' && n.items[2].items[0].type === 'id' && n.items[2].items[0].name === 'list' && n.items[2].items.length === 2)
        issues.push({ sev: 'warn', cat: 'efficiency', line: n.line, msg: '`' + clip(text(src, n), 50) + '` inside a recursive function adds one element at the end each time, which makes it quadratic. Build the list with `cons` instead (reverse once in a wrapper if you need the other order).' });
      else issues.push({ sev: 'info', cat: 'efficiency', line: n.line, msg: '`' + nm + '` takes linear time, and here it runs on every recursive call of `' + g.name + '`, so the function is probably quadratic. That\'s fine unless the problem asks for linear time.' });
    }
  }
  return issues;
}
// "without recursion": no function, global or local, may reach itself
// functions the question supplies may be recursive
function givenNames(p) { return new Set(p.prelude ? Array.from(p.prelude.matchAll(/\(define \(([^\s)]+)/g), m => m[1]) : []); }
function lintNoRecursion(an, given) {
  const fns = new Map();   // name -> { line, uses }
  const addFn = (name, body, line) => { const uses = new Set(); walk(body, n => { if (n.type === 'id') uses.add(n.name); }); fns.set(name, { line, uses }); };
  const locals = root => walk(root, n => { if (n.k === 'local') n.defs.forEach(d => { if (d.params) addFn(d.name, d.body, d.node.line); else if (d.expr.k === 'lambda') addFn(d.name, d.expr.body, d.node.line); }); });
  for (const [name, g] of an.globals) { if (g.kind === 'fn') { addFn(name, g.body, g.node.line); locals(g.body); } else locals(g.expr); }
  const issues = [];
  for (const [name, f] of fns) {
    const seen = new Set(), todo = Array.from(f.uses);
    while (todo.length) { const u = todo.pop(); if (seen.has(u) || !fns.has(u)) continue; seen.add(u); todo.push(...fns.get(u).uses); }
    if (seen.has(name) && !(given && given.has(name))) issues.push({ sev: 'error', cat: 'rules', line: f.line, msg: '`' + name + '` is recursive, but this problem allows no recursion. Use the abstract list functions instead.' });
  }
  return issues;
}
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// are two occurrences of a call reachable in the same evaluation? (a question + anything after it in that cond, or two in the same answer)
// the innermost local function or lambda on a path
const fnOf = p => { for (let i = p.length - 1; i >= 0; i--) { const it = p[i].items; if (it && it[0] && (it[0].name === 'lambda' || (it[0].name === 'define' && it[1] && it[1].type === 'list'))) return p[i]; } return null; };
function twiceReachable(occ, body) {
  if (occ.length < 2) return false;
  const paths = occ.map(o => pathTo(body, o));
  for (let a = 0; a < occ.length; a++) for (let b = a + 1; b < occ.length; b++) {
    const pa = paths[a], pb = paths[b];
    if (fnOf(pa) !== fnOf(pb)) continue;         // in two different local functions: nothing says both run
    let k = 0; while (k < pa.length && k < pb.length && pa[k] === pb[k]) k++;
    const parent = pa[k - 1];
    if (!parent) return true;
    if (parent.k === 'cond') {
      const ca = pa[k], cb = pb[k];               // the two clauses
      const ia = parent.items.indexOf(ca), ib = parent.items.indexOf(cb);
      const first = ia < ib ? { c: ca, p: pa } : { c: cb, p: pb };
      if (ia === ib) return true;
      // the earlier clause's occurrence must be in its question
      if (first.p[k + 1] === first.c.items[0]) return true;
      continue;
    }
    if (parent.k === 'if') { const ia = parent.items.indexOf(pa[k]), ib = parent.items.indexOf(pb[k]); if (ia === 1 || ib === 1) return true; continue; }
    if (parent.k === 'clause') { return true; }
    return true;
  }
  return false;
}
function pathTo(root, target) {
  const path = [];
  function go(n) { path.push(n); if (n === target) return true; if (n.type === 'list') for (const c of n.items) if (go(c)) return true; path.pop(); return false; }
  go(root); return path;
}

function lintRestrictions(src, an, p) {
  const issues = [];
  const level = p.level || (p.isl ? LAST_LEVEL : 12);
  const allowed = allowedSet(level, p.allow);
  (p.bans || []).forEach(b => allowed.delete(b));
  const seen = new Set();
  const flag = (name, node, msg) => { if (seen.has(name)) return; seen.add(name); issues.push({ sev: 'error', cat: 'restriction', line: node.line, msg }); };
  function check(name, node) {
    if (allowed.has(name)) return;
    if ((p.bans || []).includes(name)) return flag(name, node, '`' + name + '` is not allowed in this problem' + (p.banWhy ? ': ' + p.banWhy : '.'));
    const lv = FIRST_LEVEL[name];
    if (name === 'if') return flag(name, node, '`if` isn\'t one of the course\'s allowed constructs. Use `cond`.');
    if (lv) return flag(name, node, '`' + name + '` isn\'t allowed until L' + String(lv).padStart(2, '0') + '; this problem is at the L' + String(level).padStart(2, '0') + ' level.');
    return flag(name, node, '`' + name + '` isn\'t on the course\'s list of allowed constructs' + (name === 'member?' || name === 'equal?' ? ' (L06: "No, you can\'t use member? or equal?")' : '') + '.');
  }
  for (const it of an.items) {
    const root = it.kind === 'define' ? it.info.node : it.node;
    if (p.from && root.s < p.from) continue;   // code the page added in front of the answer
    walk(root, (n) => {
      if (n.type === 'list' && n.items[0] && n.items[0].type === 'id') {
        const h = n.items[0].name;
        if (n.k === 'prim' || n.k === 'cond' || n.k === 'and' || n.k === 'or' || n.k === 'if') check(h, n);
        if (n.k === 'local' || n.k === 'lambda') check(n.k, n);
        if (h === 'check-expect' || h === 'check-within') check(h, n);
      }
      if (n.type === 'id' && n.k === 'const' && !['true', 'false'].includes(n.name)) check(n.name, n);
    });
  }
  if (p.noCond) {
    for (const g of fnNodes(an)) if ((p.noCondFns || [p.fns[0].name]).includes(g.name)) walk(g.body, n => { if (n.type === 'list' && n.k === 'cond') flag('cond-' + g.name, n, 'The body of `' + g.name + '` must be a single Boolean expression: no `cond`.'); });
  }
  if (p.mustAcc) {
    let found = false;
    for (const g of fnNodes(an)) walk(g.body, n => {
      if (n.type === 'list' && n.k === 'call' && n.items[0].name === g.name) {
        const kinds = n.items.slice(1).map((a, i) => (a.type === 'id' && a.name === g.params[i]) ? 'same' : (a.type === 'list' && a.items[0].type === 'id' && ['rest', 'sub1'].includes(a.items[0].name) && a.items[1] && a.items[1].type === 'id' && a.items[1].name === g.params[i]) ? 'smaller' : 'other');
        if (kinds.includes('other') && kinds.includes('smaller')) found = true;
      }
    });
    if (!found) issues.push({ sev: 'error', cat: 'restriction', line: 1, msg: 'This problem asks for accumulative recursion: at least one helper should carry an accumulator argument that changes on each recursive call.' });
  }
  if (p.oneDefine) {
    for (const g of fnNodes(an)) if (!p.fns.some(f => f.name === g.name)) issues.push({ sev: 'error', cat: 'restriction', line: g.node.line, msg: 'Only `' + p.fns[0].name + '` uses the helper `' + g.name + '`, so define it inside a `local` in `' + p.fns[0].name + '`.' });
  }
  if (p.noHelpers) {
    for (const g of fnNodes(an)) if (!p.fns.some(f => f.name === g.name)) issues.push({ sev: 'error', cat: 'restriction', line: g.node.line, msg: 'No named helper functions here: write `' + g.name + '` as a `lambda` where it is used.' });
    for (const it of an.items) if (it.kind === 'define') walk(it.info.node, n => { if (n.k === 'local') flag('no-local', n, 'No `local` in this problem: use `lambda`.'); });
  }
  for (const req of (p.mustCall || [])) {
    let used = false;
    for (const g of fnNodes(an)) if (g.name !== req) walk(g.body, n => { if (n.type === 'id' && n.name === req) used = true; });
    if (!used) issues.push({ sev: 'error', cat: 'restriction', line: 1, msg: 'Your solution must use `' + req + '`.' });
  }
  return issues;
}

function lintStyle(src, prog, an, p) {
  const issues = [];
  const lines = src.split('\n');
  lines.forEach((l, i) => { if (l.length > 102) issues.push({ sev: 'warn', cat: 'style', line: i + 1, msg: 'Line ' + (i + 1) + ' is ' + l.length + ' characters long; keep lines to 102 or fewer.' }); });
  const lonely = [];
  lines.forEach((l, i) => { if (/^\s*[)\]]+\s*$/.test(l)) lonely.push(i + 1); });
  if (lonely.length) issues.push({ sev: 'info', cat: 'style', line: lonely[0], msg: 'Closing brackets sit on their own line' + (lonely.length > 1 ? 's' : '') + ' (' + lonely.join(', ') + '). Racket style stacks them at the end of the previous line.' });
  for (const g of fnNodes(an)) {
    walk(g.body, (n) => {
      if (n.type !== 'list') return;
      if (n.k === 'cond') {
        n.items.slice(1).forEach(c => { if (c.br === '(') issues.push({ sev: 'info', cat: 'style', line: c.line, msg: 'Use square brackets around cond clauses: `[question answer]`.' }); });
        const last = n.items[n.items.length - 1];
        if (last.isElse && last.items[1].type === 'list' && last.items[1].k === 'cond') issues.push({ sev: 'warn', cat: 'style', line: last.line, msg: '`[else (cond …)]`: flatten the inner cond\'s clauses into the outer cond.' });
        if (n.items.length === 3) {
          const a1 = n.items[1].items[1], a2 = n.items[2].items[1];
          if (a1.type === 'bool' && a2.type === 'bool' && a1.v !== a2.v && n.items[2].isElse) issues.push({ sev: 'info', cat: 'style', line: n.line, msg: '`' + clip(text(src, n), 50) + '` is just ' + (a1.v ? 'the question itself' : '`(not question)`') + '; no cond needed.' });
        }
      }
      if (n.k === 'prim' && n.items[0].name === 'append' && n.items.length === 3 && n.items[1].type === 'list' && n.items[1].items[0].type === 'id' && n.items[1].items[0].name === 'list' && n.items[1].items.length === 2)
        issues.push({ sev: 'info', cat: 'style', line: n.line, msg: '`' + clip(text(src, n), 50) + '` is just `(cons ' + clip(text(src, n.items[1].items[1]), 20) + ' …)`.' });
      if (n.k === 'prim' && n.items[0].name === '=' && n.items.some(x => x.type === 'bool')) issues.push({ sev: 'warn', cat: 'style', line: n.line, msg: 'Don\'t compare with true/false using `=`; use the Boolean directly.' });
    });
    if (p.isl) walk(g.body, (n) => {
      if (n.k !== 'lambda') return;
      const b = n.body;
      if (b.type === 'list' && (b.k === 'prim' || b.k === 'call' || b.k === 'app') && b.items[0].type === 'id' && !n.params.includes(b.items[0].name) && b.items.length === n.params.length + 1 && n.params.length && b.items.slice(1).every((a, i) => a.type === 'id' && a.name === n.params[i]))
        issues.push({ sev: 'info', cat: 'style', line: n.line, msg: '`' + clip(text(src, n), 50) + '` is just `' + b.items[0].name + '`.' });
    });
    if (/[A-Z_]/.test(g.name)) issues.push({ sev: 'info', cat: 'style', line: g.node.line, msg: 'Name functions with lowercase words joined by hyphens (`' + g.name + '`).' });
    g.params.forEach(pn => { if (pn === 'list') issues.push({ sev: 'info', cat: 'style', line: g.node.line, msg: 'A parameter named `list` hides the built-in `list` inside `' + g.name + '`; use `lst`.' }); });
  }
  // indentation
  const want = computeIndents(src);
  const off = [];
  lines.forEach((l, i) => {
    if (want[i] === null || !l.trim() || /^\s*;/.test(l)) return;
    const have = l.length - l.replace(/^ +/, '').length;
    if (have !== want[i]) off.push(i + 1);
  });
  if (off.length) issues.push({ sev: 'info', cat: 'style', line: off[0], msg: 'Indentation differs from DrRacket\'s on line' + (off.length > 1 ? 's ' : ' ') + off.slice(0, 8).join(', ') + (off.length > 8 ? ', …' : '') + '. Press Reindent (or Ctrl/Cmd-I in DrRacket) to fix it.' });
  return issues;
}

/* design recipe for each required function */
function lintRecipe(src, prog, an, p, ownResults) {
  const issues = [];
  const byLine = new Map();
  prog.comments.forEach(c => byLine.set(c.line, c));
  for (const spec of p.fns) {
    const g = an.globals.get(spec.name);
    if (!g || g.kind !== 'fn') continue;
    // comment block directly above the define (blank lines allowed between)
    const block = [];
    let L = g.node.line - 1;
    while (L >= 1) {
      const c = byLine.get(L);
      const lineText = src.split('\n')[L - 1] || '';
      if (c && c.col === lineText.search(/\S/)) { block.unshift(c); L--; continue; }
      if (!lineText.trim() && block.length === 0) { L--; continue; }
      break;
    }
    const body = block.map(c => c.text.replace(/^;+\s?/, ''));
    const contractRe = new RegExp('^\\s*' + escRe(spec.name) + '\\s*:');
    const anyContract = body.findIndex(t => /^\s*[^\s:()]+\s*:.*(->|→)/.test(t));
    const cIdx = body.findIndex(t => contractRe.test(t));
    const reqIdx = body.findIndex(t => /^\s*requires?\b/i.test(t));
    const purpose = body.filter((t, i) => i !== cIdx && i !== anyContract && !/^\s*requires?\b/i.test(t) && !/^\s*(an?|the)\s+[A-Z][\w-]*\s+is\b/.test(t) && t.trim().length);
    const where = { line: g.node.line };
    if (!purpose.length) issues.push({ sev: 'warn', cat: 'recipe', line: g.node.line, msg: 'No purpose for `' + spec.name + '`. Add a `;;` line above it saying what it produces from its inputs.' });
    else if (purpose.join(' ').split(/\s+/).filter(Boolean).length < 4) issues.push({ sev: 'info', cat: 'recipe', line: block[0] ? block[0].line : g.node.line, msg: 'The purpose for `' + spec.name + '` is very short. Say what it produces, in terms of the parameter names (' + g.params.map(x => '`' + x + '`').join(', ') + ').' });
    else if (/\b(recurs\w*|cond|helper function)\b/i.test(purpose.join(' '))) issues.push({ sev: 'info', cat: 'recipe', line: block[0].line, msg: 'The purpose should say what `' + spec.name + '` produces, not how it works (avoid "recursion", "cond").' });
    if (cIdx < 0) {
      if (anyContract >= 0) issues.push({ sev: 'warn', cat: 'recipe', line: block[anyContract].line, msg: 'The contract above `' + spec.name + '` names a different function. It should start with `;; ' + spec.name + ':`.' });
      else issues.push({ sev: 'warn', cat: 'recipe', line: g.node.line, msg: 'No contract for `' + spec.name + '`. Add `;; ' + spec.name + ': Type … -> Type` above the define.' });
    } else {
      const pc = parseContract(body[cIdx], p.types);
      const cl = block[cIdx].line;
      if (pc.error) issues.push({ sev: 'warn', cat: 'recipe', line: cl, msg: 'Contract for `' + spec.name + '`: ' + pc.error });
      else {
        pc.notes.forEach(n => issues.push({ sev: 'warn', cat: 'recipe', line: cl, msg: n }));
        if (pc.params.length !== g.params.length) issues.push({ sev: 'warn', cat: 'recipe', line: cl, msg: '`' + spec.name + '` has ' + g.params.length + ' parameter' + (g.params.length === 1 ? '' : 's') + ', but its contract lists ' + pc.params.length + ' type' + (pc.params.length === 1 ? '' : 's') + ' before `->`.' });
        else if (spec.contract) {
          const cmp = compareContract(pc, [spec.contract].concat(spec.alts || []), p.types, g.params);
          cmp.msgs.forEach(m => issues.push({ sev: 'warn', cat: 'recipe', line: cl, msg: 'Contract: ' + m }));
          if (canon(pc.result) === 'Bool' && !/\?$/.test(spec.name)) issues.push({ sev: 'info', cat: 'style', line: g.node.line, msg: 'A function that produces a Bool is a predicate; its name should end in `?`.' });
        }
      }
    }
    if (spec.requires && reqIdx < 0) issues.push({ sev: 'warn', cat: 'recipe', line: g.node.line, msg: '`' + spec.name + '` needs a `;; Requires:` line under its contract: ' + spec.requires + '.' });
  }
  // tests
  if (ownResults) {
    for (const spec of p.fns) {
      if (!an.globals.has(spec.name)) continue;
      const n = ownResults.filter(t => mentions(t.node, spec.name)).length;
      if (!n) issues.push({ sev: 'warn', cat: 'recipe', line: an.globals.get(spec.name).node.line, msg: 'No `check-expect` tests call `' + spec.name + '`. Write examples first, then add tests for every case.' });
    }
  }
  return issues;
}
function mentions(node, name) { let f = false; walk(node, n => { if (n.type === 'id' && n.name === name) f = true; }); return f; }

/* coverage: maximal unevaluated expressions in function bodies and constants */
function uncovered(src, an, cov, given) {
  const out = [];
  function go(n, parentDone) {
    if (!n) return;
    if (n.type === 'list' && n.k === 'clause') { if (!n.isElse) go(n.items[0], parentDone); go(n.items[1], parentDone); return; }
    if (n.k === 'else') return;
    const done = cov.has(n.id);
    if (!done && parentDone) { out.push({ line: n.line, s: n.s, e: n.e, text: clip(text(src, n), 60) }); return; }
    if (n.k === 'lambda') { go(n.body, done); return; }
    if (n.k === 'local') { n.defs.forEach(d => go(d.params ? d.body : d.expr, done)); go(n.body, done); return; }
    if (n.k === 'app' && n.items[0].type === 'list') go(n.items[0], done);
    if (n.type === 'list' && n.k !== 'lit') for (let i = 1; i < n.items.length; i++) go(n.items[i], done);
  }
  for (const g of fnNodes(an)) {
    if (given && given.has(g.name)) continue;   // helpers the problem supplied
    // the body itself counts as "reached" only if the function was called
    go(g.body, true);
  }
  return out;
}
CS.uncovered = uncovered;

/* ---------------- mutants of the reference ---------------- */
const FLIP = { '<': '<=', '<=': '<', '>': '>=', '>=': '>', 'string<?': 'string<=?', 'string<=?': 'string<?', 'string>?': 'string>=?', 'string>=?': 'string>?', 'char<?': 'char<=?', 'char<=?': 'char<?', 'char>?': 'char>=?', 'char>=?': 'char>?' };
const REVERSE = { '<': '>', '>': '<', '<=': '>=', '>=': '<=' };
function mutantsOf(ref, isl) {
  let prog, an;
  try { prog = read(ref); an = analyze(prog, isl); } catch (e) { return []; }
  const out = [];
  const edit = (n, rep, desc, prio, s, e) => out.push({ s: s === undefined ? n.s : s, e: e === undefined ? n.e : e, rep, desc, prio, line: n.line });
  for (const g of fnNodes(an)) {
    walk(g.body, (n, parent) => {
      if (n.type !== 'list') return;
      const h = n.items[0];
      if (n.k === 'prim' && FLIP[h.name] && n.items.length === 3) {
        const t = text(ref, n);
        edit(h, FLIP[h.name], 'Your answers match a solution that uses `' + FLIP[h.name] + '` instead of `' + h.name + '` in `' + clip(t, 50) + '`. Check the boundary: what should happen when the two values are equal?', 1);
        if (REVERSE[h.name]) edit(h, REVERSE[h.name], 'Your answers match a solution with the comparison reversed (`' + REVERSE[h.name] + '` instead of `' + h.name + '` in `' + clip(t, 50) + '`).', 5);
      }
      if ((n.k === 'and' || n.k === 'or') && n.items.length >= 3) edit(h, n.k === 'and' ? 'or' : 'and', 'Your answers match a solution that uses `' + (n.k === 'and' ? 'or' : 'and') + '` where `' + n.k + '` is needed in `' + clip(text(ref, n), 50) + '`.', 4);
      if (n.k === 'prim' && h.name === 'not') edit(n, text(ref, n.items[1]), 'Your answers match a solution that is missing a `not` (the condition is reversed) in `' + clip(text(ref, n), 50) + '`.', 4);
      if (n.k === 'cond') {
        const cl = n.items.slice(1);
        cl.forEach((c, i) => {
          const q = c.items[0], a = c.items[1];
          const isBase = q.type === 'list' && q.items[0].type === 'id' && ['empty?', 'zero?'].includes(q.items[0].name);
          if (isBase && (a.type === 'num' || a.type === 'bool' || (a.type === 'id' && a.name === 'empty'))) {
            const at = text(ref, a);
            const alts = a.type === 'bool' ? [String(!a.v)] : a.type === 'num' ? (at === '0' ? ['1'] : at === '1' ? ['0'] : []) : [];
            alts.forEach(alt => edit(a, alt, 'Your answers match a solution whose base case `' + clip(text(ref, q), 30) + '` produces `' + alt + '` instead of the right value. Work out by hand what the smallest input should give.', 2));
          }
          if (!c.isElse && cl.length >= 3 && !isBase) edit(c, '', 'Your answers match a solution that is missing the case `' + clip(text(ref, q), 50) + '`. Is there a situation your cond never handles separately?', 6, c.s, c.e);
        });
      }
      if (n.k === 'prim' && h.name === 'add1' && n.items[1].type === 'list' && mentions(n.items[1], g.name)) edit(n, text(ref, n.items[1]), 'Your answers match a solution that forgets to count the current element (`' + clip(text(ref, n), 40) + '` without `add1`).', 3);
    });
    walk(g.body, (n) => {
      if (n.type === 'num' && n.v instanceof Rat && n.v.d === 1n && n.v.n >= -100n && n.v.n <= 100n) {
        const v = n.v.n;
        [v + 1n, v - 1n].forEach(w => edit(n, w.toString(), 'Your answers are off by one compared to the model solution: it uses ' + v + ' where yours behaves like ' + w + ' (on line ' + n.line + ' of the model). Check where counting starts and whether the end is included.', 7));
      }
    });
  }
  // flip every occurrence of one comparison operator at once (e.g. all <= become <)
  const multi = [];
  const byOp = new Map();
  for (const g of fnNodes(an)) walk(g.body, (n) => { if (n.type === 'list' && n.k === 'prim' && FLIP[n.items[0].name] && n.items.length === 3) { const h = n.items[0]; if (!byOp.has(h.name)) byOp.set(h.name, []); byOp.get(h.name).push(h); } });
  for (const [op, hs] of byOp) if (hs.length > 1) {
    let src = ref;
    hs.slice().sort((a, b) => b.s - a.s).forEach(h => { src = src.slice(0, h.s) + FLIP[op] + src.slice(h.e); });
    multi.push({ src, desc: 'Your answers match a solution that uses `' + FLIP[op] + '` everywhere the model uses `' + op + '`. Check the boundaries: should values equal to the limits count?', prio: 1 });
  }
  out.sort((a, b) => a.prio - b.prio);
  return multi.concat(out.slice(0, 40).map(m => ({ src: ref.slice(0, m.s) + m.rep + ref.slice(m.e), desc: m.desc, prio: m.prio })));
}
CS.mutantsOf = mutantsOf;

function mutantOutputs(p, calls) {
  if (p._mutants) return p._mutants;
  const ms = mutantsOf(p.ref, p.isl);
  const res = [];
  for (const m of ms) {
    const r = loadProgram(m.src, { isl: p.isl });
    if (r.error) continue;
    const outs = calls.map(c => evalIn(r.I, c, 3e5));
    res.push({ desc: m.desc, prio: m.prio, outs, I: r.I });
  }
  p._mutants = res;
  return res;
}

/* ---------------- shrinking to the smallest failing input ---------------- */
function smaller(v, how) {
  const out = [];
  // a binary tree gets smaller by taking one of its subtrees
  if (how === 'bt') { const a = v instanceof Pair ? CS.listToArray(v) : []; return a.length === 3 && CS.isList(a[1]) && CS.isList(a[2]) ? [a[1], a[2]] : out; }
  if (v instanceof Pair) out.push(v.cdr);
  else if (typeof v === 'string' && v.length) out.push(Array.from(v).slice(1).join(''));
  else if (v instanceof Rat && v.d === 1n && v.n > 0n && v.n <= 100000n) out.push(new Rat(v.n - 1n));
  return out;
}
function argValues(Iref, call) {
  const p = read(call).forms[0];
  if (!p || p.type !== 'list') return null;
  const args = [];
  for (const a of p.items.slice(1)) {
    const v = evalIn(Iref, call.slice(a.s, a.e));
    if (v instanceof Error) return null;
    args.push(v);
  }
  return { fname: p.items[0].name, args };
}
function shrinkFailure(p, Iref, Iuser, call) {
  const av = argValues(Iref, call);
  if (!av || p.shrink === 'off') return null;
  const sameResult = sameFor(p);
  let cur = av.args, curExp = callIn(Iref, av.fname, cur), curAct = callIn(Iuser, av.fname, cur);
  if (sameResult(curExp, curAct)) return null;
  for (let iter = 0; iter < 300; iter++) {
    let moved = false;
    const cands = [];
    if (p.shrink === 'together') {
      const allSm = cur.map(v => smaller(v));
      if (allSm.every(s => s.length)) cands.push(allSm.map(s => s[0]));
    }
    const structural = cur.some(v => v instanceof Pair || typeof v === 'string');
    cur.forEach((v, j) => { if (structural && !(v instanceof Pair || typeof v === 'string')) return; smaller(v, p.shrink).forEach(s => { const c = cur.slice(); c[j] = s; cands.push(c); }); });
    for (const c of cands) {
      const e = callIn(Iref, av.fname, c);
      if (e instanceof Error) continue;
      if (p.valid && !p.valid(c)) continue;
      const a = callIn(Iuser, av.fname, c);
      if (!sameResult(e, a)) { cur = c; curExp = e; curAct = a; moved = true; break; }
    }
    if (!moved) break;
  }
  return { fname: av.fname, args: cur, expected: curExp, actual: curAct, original: av.args };
}

/* what the user's function did on an input: top-level cond clause chosen */
function traceTop(Iuser, fname, args) {
  Iuser.frames = []; Iuser.allFrames = [];
  let v;
  try { Iuser.resetBudget(2e6); v = Iuser.callByName(fname, args); } catch (e) { v = e; }
  const top = Iuser.allFrames[0];
  Iuser.frames = null; Iuser.allFrames = null;
  return { value: v, chosen: top ? top.chosen : [] };
}

function callText(fname, args) { return '(' + fname + ' ' + args.map(show).join(' ') + ')'; }
function isBaseInput(args) { return args.some(v => v === EMPTY || v === '' || (v instanceof Rat && v.n === 0n)); }

/* ---------------- grade a "write" problem ---------------- */
function gradeWrite(p, src, opts) {
  opts = opts || {};
  const R = { kind: 'write', issues: [], tests: [], own: null, marks: [] };
  const L = loadProgram(src, { coverage: true, isl: p.isl });
  if (L.error) {
    const e = L.error;
    R.verdict = e.kind === 'read' || e.kind === 'syntax' ? 'syntax' : 'error';
    R.error = { msg: e.message, line: e.node ? e.node.line : null, col: e.node ? e.node.col : null, kind: e.kind, hint: errorHint(e.message) };
    if (e.node) R.marks.push({ kind: 'error', s: e.node.s, e: e.node.e, line: e.node.line });
    R.summary = R.verdict === 'syntax' ? 'Your code doesn\'t run yet' : 'Your program stopped with an error';
    return R;
  }
  const I = L.I, an = I.an, prog = I.prog;
  // own tests (with coverage)
  const own = L.tests.map(t => { I.resetBudget(2e6); return I.runTest(t); });
  const unc = uncovered(src, an, I.cov, p.prelude ? new Set(Array.from(p.prelude.matchAll(/\(define \(([^\s)]+)/g), m => m[1])) : null);
  I.cov = null;
  R.own = { total: own.length, passed: own.filter(t => t.pass).length, results: own.map(t => ({ line: t.line, pass: t.pass, msg: t.msg, src: clip(text(src, t.node), 90) })), uncovered: unc };
  unc.forEach(u => R.marks.push({ kind: 'uncovered', s: u.s, e: u.e, line: u.line }));
  // required functions present?
  const missing = [];
  for (const spec of p.fns) {
    const g = an.globals.get(spec.name);
    const want = refProgram(p).an.globals.get(spec.name);
    if (!g) missing.push('Define a function named `' + spec.name + '`' + (want ? ' that consumes ' + want.arity + ' argument' + (want.arity === 1 ? '' : 's') : '') + '.');
    else if (g.kind !== 'fn' && CS.isFn(I.vals.get(spec.name))) continue;   // defined as the result of a function that produces functions
    else if (g.kind !== 'fn') missing.push('`' + spec.name + '` should be a function, not a constant.');
    else if (want && g.arity !== want.arity) missing.push('`' + spec.name + '` should consume ' + want.arity + ' argument' + (want.arity === 1 ? '' : 's') + ', but yours consumes ' + g.arity + '.');
  }
  if (missing.length) { R.verdict = 'missing'; R.summary = 'Something required is missing'; R.missing = missing; return R; }
  // hidden tests
  const Iref = refProgram(p);
  const exp = expectedFor(p);
  const acts = p.tests.map(t => evalIn(I, t.call));
  const sameResult = sameFor(p);
  let firstFail = -1;
  p.tests.forEach((t, k) => {
    // a test can accept any answer with the right property: t.ok(answer, model answer)
    const pass = !(acts[k] instanceof Error) && (t.ok ? t.ok(acts[k], exp[k]) : sameResult(exp[k], acts[k]));
    if (!pass && firstFail < 0) firstFail = k;
    R.tests.push({ label: t.label, call: t.call, expected: valueShow(exp[k]), actual: valueShow(acts[k]), pass, error: acts[k] instanceof Error ? { msg: acts[k].message, line: acts[k].node && acts[k].node.line ? acts[k].node.line : null } : null });
  });
  const passed = R.tests.filter(t => t.pass).length;
  // perf
  if (p.perf && firstFail < 0) {
    const r = evalIn(I, p.perf.call, p.perf.limit || 4e5);
    if (r instanceof Error && r.kind === 'limit') R.issues.push({ sev: 'error', cat: 'efficiency', line: null, msg: 'Too slow on a longer input: `' + clip(p.perf.call, 60) + '` needs far more steps than it should. ' + (p.perf.why || 'Look for a recursive call that is evaluated twice (exponential blow-up, L08).') });
  }
  // diagnosis of the first failure
  if (firstFail >= 0) {
    R.diagnosis = diagnose(p, Iref, I, src, firstFail, exp, acts);
    if (R.diagnosis && R.diagnosis.line) R.marks.push({ kind: 'diag', line: R.diagnosis.line, s: R.diagnosis.s, e: R.diagnosis.e });
    const errAct = acts.find(a => a instanceof Error && a.node && a.node.line);
    if (errAct) R.marks.push({ kind: 'error', s: errAct.node.s, e: errAct.node.e, line: errAct.node.line });
  }
  // lints
  R.issues = R.issues
    .concat(lintRestrictions(src, an, p))
    .concat(lintRecursion(src, an, p))
    .concat(lintRecipe(src, prog, an, p, own).map(i => opts.recipe === false && i.sev !== 'error' ? Object.assign(i, { sev: 'info' }) : i))
    .concat(lintStyle(src, prog, an, p));
  // own-test checks: wrong expectations and failures
  own.forEach(t => {
    if (!t.pass) R.issues.push({ sev: 'warn', cat: 'tests', line: t.line, msg: 'Your test on line ' + t.line + ' fails: ' + t.msg });
    else {
      const chk = checkOwnTestAgainstRef(p, Iref, src, t);
      if (chk) R.issues.push(chk);
    }
  });
  if (own.length && unc.length) R.issues.push({ sev: opts.recipe === false ? 'info' : 'warn', cat: 'coverage', line: unc[0].line, msg: 'Your tests never run ' + unc.length + ' part' + (unc.length === 1 ? '' : 's') + ' of your code (highlighted), starting with `' + unc[0].text + '` on line ' + unc[0].line + '. Add a test that reaches ' + (unc.length === 1 ? 'it' : 'each one') + '.' });
  const hard = R.issues.filter(i => i.sev === 'error');
  R.passed = passed; R.total = p.tests.length;
  if (firstFail >= 0) { R.verdict = acts[firstFail] instanceof Error ? 'error' : 'wrong'; R.summary = (R.verdict === 'error' ? 'Runtime error' : 'Wrong answer') + ': passed ' + passed + ' of ' + p.tests.length + ' tests'; }
  else if (hard.length) { R.verdict = 'rules'; R.summary = 'All ' + p.tests.length + ' tests pass, but the code breaks a rule'; }
  else { R.verdict = 'accepted'; R.summary = 'Accepted: all ' + p.tests.length + ' tests pass'; }
  return R;
}

function checkOwnTestAgainstRef(p, Iref, src, t) {
  if (t.which !== 'check-expect') return null;
  const actualNode = t.node.items[1];
  const names = new Set();
  walk(actualNode, n => { if (n.type === 'id' && n.k !== 'param') names.add(n.name); });
  // only check tests built from built-ins and the required functions
  for (const n of names) if (!(p.isl ? CS.ISL_PRIMS : CS.PRIMS).has(n) && !CS.CONSTS.has(n) && !p.fns.some(f => f.name === n)) return null;
  const truth = evalIn(Iref, text(src, actualNode));
  if (truth instanceof Error) return null;
  if (!sameFor(p)(truth, t.expected)) return { sev: 'warn', cat: 'tests', line: t.line, msg: 'Your test on line ' + t.line + ' expects `' + clip(show(t.expected), 50) + '`, but `' + clip(text(src, actualNode), 50) + '` should produce `' + clip(show(truth), 50) + '`. Your test and your code agree with each other, but both are wrong here.' };
  return null;
}

function diagnose(p, Iref, I, src, k, exp, acts) {
  const t = p.tests[k];
  const sameResult = sameFor(p);
  const D = { test: t.label, call: t.call };
  const act = acts[k];
  if (act instanceof Error) {
    D.kind = 'error';
    D.msg = act.message; D.hint = errorHint(act.message);
    if (act.node && act.node.line) { D.line = act.node.line; D.s = act.node.s; D.e = act.node.e; D.where = clip(text(src, act.node), 60); }
  }
  const sh = shrinkFailure(p, Iref, I, t.call);
  if (sh && (sh.args !== sh.original)) {
    D.smallest = { call: callText(sh.fname, sh.args), expected: valueShow(sh.expected), actual: valueShow(sh.actual) };
  } else if (sh) D.smallest = { call: callText(sh.fname, sh.args), expected: valueShow(sh.expected), actual: valueShow(sh.actual), same: true };
  if (sh) {
    const tr = traceTop(I, sh.fname, sh.args);
    const ch = tr.chosen[0];
    if (ch) {
      const c = ch.clause;
      D.clause = { line: c.line, text: clip(text(src, c), 80), question: c.isElse ? 'else' : clip(text(src, c.items[0]), 60) };
      if (!D.line) { D.line = c.line; D.s = c.s; D.e = c.e; }
      const base = isBaseInput(sh.args) && !(sh.args.some(v => v instanceof Pair));
      const recursive = mentions(c.items[1], sh.fname);
      const listArg = sh.args.find(v => v instanceof Pair);
      if (listArg && D.kind !== 'error') D.element = show(listArg.car);
      if (D.kind !== 'error') {
        if (base || (sh.args.every(v => !(v instanceof Pair) || v.cdr === EMPTY) && sh.args.some(v => v === EMPTY))) D.explain = 'This is the smallest input, so the base case is where it goes wrong.';
        else if (recursive) D.explain = 'Your function is right on every smaller input (we checked), so the recursive call on line ' + c.line + ' already gives the right answer for the rest. So either ' + (c.isElse ? 'one of the questions above this else should have been true here' : 'the question on line ' + c.line + ' shouldn\'t be true here (or an earlier one should be)') + ', or this clause combines the current element with the recursive result incorrectly.';
        else D.explain = 'On this input your function stops at the clause on line ' + c.line + ' without recursing. Either this question shouldn\'t be true here, or its answer is wrong.';
      }
    }
  }
  // mutant match
  if (D.kind !== 'error' || true) {
    const calls = p.tests.map(x => x.call);
    const ms = mutantOutputs(p, calls);
    const hit = ms.find(m => calls.every((c, i) => sameResult(m.outs[i], acts[i]) || (m.outs[i] instanceof Error && acts[i] instanceof Error)) && calls.some((c, i) => !sameResult(m.outs[i], exp[i])));
    if (hit) D.mutant = hit.desc;
  }
  return D;
}

function errorHint(msg) {
  const H = [
    [/^(first|rest|second|third): expects a (non-empty list|list with)/, 'You took `first`/`rest` of a list that was too short (often `empty`). Check `(empty? lst)` first, and make sure the base case comes before the clauses that use `first`.'],
    [/all question results were false/, 'None of your cond questions were true. Add the missing case or end the cond with `else`.'],
    [/question result is not true or false/, 'A cond/and/or question produced something that isn\'t a Boolean. Questions must be predicates such as `(empty? lst)` or `(> x 0)`.'],
    [/this variable is not defined|this function is not defined/, 'Check the spelling, and that you defined it (helpers from other problems aren\'t available here).'],
    [/expects (only )?\d+ arguments?, but found/, 'The number of arguments in this call doesn\'t match the function\'s definition.'],
    [/cons: second argument must be a list/, '`cons` puts one value on the front of a list. To make a pair of two values use `(list a b)`.'],
    [/symbol=\?: expects a symbol/, '`symbol=?` only accepts symbols. With mixed data, check `(symbol? x)` first (and/or short-circuits).'],
    [/expects a number, given/, 'An arithmetic function got something that isn\'t a number. With mixed data, check `(number? x)` first.'],
    [/string=\?: expects a string|string<\?: expects a string/, 'String comparisons need strings on both sides.'],
    [/char.*: expects a char/, 'Character functions need characters: `(string->list s)` turns a string into a list of characters.'],
    [/too many steps/, 'Your code ran far longer than it should. Look for a recursive call that is evaluated twice (exponential blow-up, L08), or one that never reaches a base case.'],
    [/recursion went/, 'Your recursion never reaches a base case. Every recursive call must move closer to it: `(rest lst)` or `(sub1 n)`, tested with `empty?` or `zero?`.'],
    [/local variable used before its definition/, 'Inside a `local`, a constant can only use the definitions above it.'],
    [/^(map|filter|foldr|foldl|sort|build-list): (first|second) argument must be a function/, 'The abstract list functions need a function in that spot: a name such as `add1`, or a `lambda`. Check the order of the arguments, and how many parameters the function takes (`foldr` and `foldl` need two, `map` and `filter` one).'],
    [/^(map|foldr|foldl|filter|sort): .*(argument must be a list|expected a list)/, 'The list is in the wrong place. The order is `(map f lst)`, `(filter p? lst)`, `(foldr f base lst)` and `(sort lst less?)`.'],
    [/expected a boolean from/, 'That function must be a predicate: it has to produce `true` or `false` for every element.'],
    [/^random: expected a positive integer/, '`(random n)` needs n to be at least 1. It produces one of n values, from 0 to n − 1.'],
    [/cannot compare functions/, 'A test can\'t compare functions. Apply the function you produced to something and test the result: `((make-adder 3) 4)`.'],
    [/expected a function after the open parenthesis, but received/, 'The first thing inside the brackets must be a function. An extra pair of brackets around a value makes Racket try to call it.'],
    [/^local: expected|^define: expected an open parenthesis before define/, 'The shape is `(local [(define …) (define …)] body)`: square brackets around all the definitions, then exactly one body expression.'],
    [/used here before its definition/, 'Racket runs definitions top to bottom; move this definition below the one it depends on.'],
    [/division by zero/, 'Something divided by zero; check for an empty list or a zero count before dividing.'],
    [/cannot be re-defined/, 'That name is already taken (by the language or by your own earlier definition). Pick another name.'],
    [/expected a function call, but there is no open parenthesis/, 'To call a function, put it right after an open parenthesis: `(f x)`.'],
    [/read-syntax/, 'Your brackets don\'t match up. Press Reindent: the line where the indentation looks wrong is usually where the bracket is missing.'],
    [/expected a finished expression, but found a template/, 'Replace the `...` from the template with real code.']
  ];
  for (const [re, h] of H) if (re.test(msg)) return h;
  return null;
}
CS.errorHint = errorHint;

/* ---------------- value problems ---------------- */
function isValueForm(n) {
  switch (n.type) {
    case 'num': case 'str': case 'char': case 'bool': case 'quote': return true;
    case 'id': return n.name === 'empty' || n.name === 'true' || n.name === 'false';
    case 'list': return n.items.length > 0 && n.items[0].type === 'id' && (((n.items[0].name === 'list' || n.items[0].name === 'cons') && n.items.slice(1).every(isValueForm)) || (n.items[0].name === 'quote' && n.items.length === 2));
  }
  return false;
}
function partExpected(defs, expr, isl) {
  const r = loadProgram((defs || '') + '\n', { isl });
  if (r.error) throw new Error('bad defs: ' + r.error.message);
  const v = evalIn(r.I, expr);
  return { I: r.I, v };
}
function breakdown(I, expr) {
  const p = read(expr).forms[0];
  const rows = [];
  const seen = new Set();
  let stop = false;
  function go(n) {
    if (stop || n.type !== 'list') return;
    const hd = n.items[0] && n.items[0].type === 'id' ? n.items[0].name : null;
    if (hd === 'lambda' || hd === 'λ') return;
    if (hd !== 'local' && hd !== 'cond') for (const c of I.isl ? n.items : n.items.slice(1)) go(c);
    if (stop) return;
    const t = expr.slice(n.s, n.e);
    if (isValueForm(n) || seen.has(t)) return;
    seen.add(t);
    const v = evalIn(I, t);
    if (v instanceof Error) { rows.push({ expr: t, value: 'ERROR: ' + v.message }); stop = true; return; }
    if (CS.isFn(v)) return;
    rows.push({ expr: t, value: show(v) });
  }
  if (p) go(p);
  return rows;
}
function gradeValue(p, answers) {
  const parts = p.parts.map((pt, i) => {
    const { I, v } = partExpected(p.defs, pt.expr, p.isl);
    const want = v instanceof Error ? 'ERROR' : show(v);
    const ans = (answers[i] || '').trim();
    const out = { want, given: ans };
    if (!ans) { out.ok = false; out.msg = 'No answer yet.'; return out; }
    if (/^error\b/i.test(ans)) out.ok = v instanceof Error;
    else {
      let node;
      try { const rp = read(ans); if (rp.forms.length !== 1) throw new Error('Write exactly one value.'); node = rp.forms[0]; }
      catch (e) { out.ok = false; out.msg = 'Couldn\'t read that: ' + e.message; out.breakdown = breakdown(I, pt.expr); return out; }
      if (!isValueForm(node)) {
        out.ok = false;
        let bare = null; walk(node, n => { if (!bare && n.type === 'id' && !['empty', 'true', 'false', 'list', 'cons', 'quote'].includes(n.name)) bare = n.name; });
        out.msg = bare && !CS.PRIMS.has(bare) ? 'Symbols need a quote: write `\'' + bare + '`, not `' + bare + '`.' : 'Give the final value: only numbers, symbols, strings, characters, true/false, empty, and list or cons of values. No function calls left to evaluate.';
        return out;
      }
      if (v instanceof Error) out.ok = false;
      else {
        const J = new Interp(); J.load('');
        const uv = evalIn(J, ans);
        out.ok = !(uv instanceof Error) && sameResult(uv, v);
      }
    }
    if (!out.ok) out.breakdown = breakdown(I, pt.expr);
    return out;
  });
  return { kind: 'value', parts, verdict: parts.every(x => x.ok) ? 'accepted' : 'wrong' };
}

/* ---------------- step problems ---------------- */
function stepTrace(p, pt) {
  const W = CS.stepper.makeWorld(p.defs);
  return CS.stepper.trace(pt.expr, W);
}
function gradeStep(p, answers) {
  const S = CS.stepper;
  const parts = p.parts.map((pt, i) => {
    const tr = stepTrace(p, pt);
    const last = tr[tr.length - 1];
    const finalErr = !!last.error;
    const steps = tr.slice(1);            // after the starting expression
    const ans = answers[i] || {};
    const out = { trace: tr.map(x => x.error ? { error: x.error } : { text: x.text, rule: x.rule }), rows: [] };
    const checkOne = (label, given, wantIdx) => {
      const w = steps[wantIdx];
      const row = { label, given: given || '' };
      if (!w) { row.ok = true; row.na = true; return row; }
      const pa = S.parseAnswer(given);
      if (pa.blank) { row.ok = false; row.msg = 'No answer yet.'; }
      else if (pa.bad) { row.ok = false; row.msg = 'Couldn\'t read that: ' + pa.bad; }
      else if (w.error) { row.ok = !!pa.error; if (!row.ok) row.msg = 'This step is an error: ' + w.error; }
      else if (pa.error) { row.ok = false; row.msg = 'This step doesn\'t produce an error.'; }
      else row.ok = S.termEq(pa.term, w.term);
      row.want = w.error ? 'ERROR (' + w.error + ')' : w.text;
      row.rule = w.rule || '';
      return row;
    };
    if (pt.ask === 'all') {
      const lines = (ans.all || '').split(/\n|⇒|=>/).map(s => s.trim()).filter(Boolean);
      for (let k = 0; k < Math.max(lines.length, steps.length); k++) {
        const r = checkOne('Step ' + (k + 1), lines[k], k);
        if (k >= steps.length) { r.ok = false; r.msg = 'The evaluation already finished; there is no step ' + (k + 1) + '.'; r.want = '—'; }
        out.rows.push(r);
        if (!r.ok) break;
      }
    } else {
      out.rows.push(checkOne('First step', ans.first, 0));
      if (steps.length > 2) out.rows.push(checkOne('Second step', ans.second, 1));
      const fr = checkOne('Final ' + (finalErr ? 'result' : 'value'), ans.final, steps.length - 1);
      out.rows.push(fr);
    }
    out.ok = out.rows.every(r => r.ok) && (pt.ask !== 'all' || out.rows.length >= steps.length);
    return out;
  });
  return { kind: 'step', parts, verdict: parts.every(x => x.ok) ? 'accepted' : 'wrong' };
}

/* ---------------- contract problems ---------------- */
function gradeContract(p, answer) {
  const a = (answer || '').trim();
  if (!a) return { kind: 'contract', verdict: 'wrong', msgs: ['No answer yet.'] };
  const pc = parseContract(a, p.types);
  if (pc.error) return { kind: 'contract', verdict: 'wrong', msgs: [pc.error] };
  const msgs = pc.notes.slice();
  if (pc.name && pc.name !== p.fname) msgs.push('The contract should start with `' + p.fname + ':`.');
  const cmp = compareContract(pc, p.accept, p.types, p.paramNames);
  return { kind: 'contract', verdict: cmp.ok && !msgs.length ? 'accepted' : 'wrong', msgs: msgs.concat(cmp.msgs), best: p.accept[0] };
}

/* ---------------- tests-for-given-code problems ---------------- */
function gradeTests(p, src) {
  const R = { kind: 'tests', marks: [], issues: [] };
  const full = p.code + '\n' + src;
  const offset = p.code.length + 1;
  let prog;
  try { prog = read(src); } catch (e) { return { kind: 'tests', verdict: 'syntax', error: { msg: e.message, line: e.node ? e.node.line : null, hint: errorHint(e.message) }, marks: e.node ? [{ kind: 'error', s: e.node.s, e: e.node.e, line: e.node.line }] : [] }; }
  const nonTests = prog.forms.filter(f => !(f.type === 'list' && f.items[0] && f.items[0].type === 'id' && /^check-(expect|within)$/.test(f.items[0].name)));
  if (nonTests.length) R.issues.push({ sev: 'info', cat: 'tests', line: nonTests[0].line, msg: 'Only check-expect / check-within forms are needed here.' });
  const tcount = prog.forms.length - nonTests.length;
  if (!tcount) return { kind: 'tests', verdict: 'wrong', summary: 'Write some check-expect tests for `' + p.fname + '`.', issues: [], marks: [] };
  const L = loadProgram(full, { coverage: true, isl: p.isl });
  if (L.error) {
    const e = L.error;
    const line = e.node ? lineIn(full, e.node.s) - lineIn(full, offset) + 1 : null;
    return { kind: 'tests', verdict: e.kind === 'syntax' || e.kind === 'read' ? 'syntax' : 'error', error: { msg: e.message, line, hint: errorHint(e.message) }, marks: [] };
  }
  const I = L.I;
  const res = L.tests.map(t => { I.resetBudget(2e6); return I.runTest(t); });
  const codeLines = p.code.split('\n').length;
  R.results = res.map(t => ({ line: t.line - codeLines, pass: t.pass, msg: t.msg }));
  // coverage of the given code only
  const unc = uncovered(full, I.an, I.cov).filter(u => u.s < p.code.length);
  R.uncovered = unc;
  // mutants
  const ms = mutantsOf(p.code, p.isl);
  const alive = [];
  for (const m of ms) {
    const r = loadProgram(m.src + '\n' + src, { isl: p.isl });
    if (r.error) continue;
    const killed = r.tests.some(t => { r.I.resetBudget(3e5); return !r.I.runTest(t).pass; });
    if (!killed) alive.push({ prio: m.prio, desc: m.desc.replace(/^Your answers match a solution/, 'A version').replace(/the model uses/g, 'the code uses').replace(/^Your answers are off by one compared to the model solution: it uses (\S+) where yours behaves like (\S+) \(on line (\d+) of the model\)\./, 'A version with $2 in place of $1 (line $3).') });
  }
  const boundary = alive.filter(a => a.prio <= 2);
  R.alive = alive.slice(0, 5).map(a => a.desc);
  R.mutantTotal = ms.length;
  const failed = R.results.filter(t => !t.pass);
  if (failed.length) { R.verdict = 'wrong'; R.summary = failed.length + ' of your tests ' + (failed.length === 1 ? 'is' : 'are') + ' wrong: the expected value doesn\'t match what the code produces.'; }
  else if (unc.length) { R.verdict = 'wrong'; R.summary = 'All ' + res.length + ' tests are correct, but they don\'t cover the whole function yet.'; }
  else if (boundary.length) { R.verdict = 'wrong'; R.summary = 'Correct tests with full coverage, but they miss ' + boundary.length + ' boundary or base case' + (boundary.length === 1 ? '' : 's') + ': see below.'; }
  else { R.verdict = 'accepted'; R.summary = 'Accepted: ' + res.length + ' correct tests with full coverage.'; }
  return R;
}
function lineIn(s, off) { let n = 1; for (let i = 0; i < off && i < s.length; i++) if (s[i] === '\n') n++; return n; }

/* ---------------- choice ---------------- */
function gradeChoice(p, answers) {
  const parts = p.parts.map((pt, i) => ({ ok: answers[i] === pt.answer, given: answers[i], want: pt.answer, why: pt.why }));
  return { kind: 'choice', parts, verdict: parts.every(x => x.ok) ? 'accepted' : 'wrong' };
}

CS.grade = { gradeWrite, gradeValue, gradeStep, gradeContract, gradeTests, gradeChoice, stepTrace, partExpected, isValueForm, lintStyle, lintRecipe, lintRecursion, lintRestrictions };
})(typeof window !== 'undefined' ? window : globalThis);
