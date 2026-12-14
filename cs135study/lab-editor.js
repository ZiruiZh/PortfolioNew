/* Shared by practice.html, abstract.html and exam.html: DOM helper, text formatting, syntax colouring and the code editor. */
(function () {
'use strict';
const CS = window.CS;
function el(tag, attrs) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v; else if (k === 'html') n.innerHTML = v; else if (k === 'text') n.textContent = v;
    else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c === null || c === undefined || c === false) continue; n.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return n;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------- markdown-lite ---------------- */
function inline(s) {
  return esc(s).replace(/`([^`]+)`/g, (m, c) => '<code>' + c + '</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}
function md(src, p) {
  const out = [];
  const lines = src.split('\n');
  let i = 0, para = [], list = [];
  const flushP = () => { if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; } };
  const flushL = () => { if (list.length) { out.push('<ul>' + list.map(x => '<li>' + inline(x) + '</li>').join('') + '</ul>'); list = []; } };
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      flushP(); flushL();
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push('<pre class="code">' + hl(buf.join('\n')) + '</pre>');
      continue;
    }
    if (l.trim() === '{{examples}}') { flushP(); flushL(); out.push(examplesHTML(p)); i++; continue; }
    if (/^- /.test(l)) { flushP(); list.push(l.slice(2)); i++; continue; }
    if (!l.trim()) { flushP(); flushL(); i++; continue; }
    flushL(); para.push(l); i++;
  }
  flushP(); flushL();
  return out.join('');
}
function examplesHTML(p) {
  try {
    const exp = CS.expectedFor(p);
    const lines = [];
    p.tests.forEach((t, k) => {
      if (!t.ex || exp[k] instanceof Error) return;
      const v = CS.show(exp[k]);
      lines.push(CS.hasInexact(exp[k]) ? `(check-within ${t.call} ${v} 0.001)` : (t.call.length + v.length > 64 ? `(check-expect\n ${t.call}\n ${v})` : `(check-expect ${t.call} ${v})`));
    });
    return lines.length ? '<p>For example:</p><pre class="code">' + hl(lines.join('\n')) + '</pre>' : '';
  } catch (e) { return ''; }
}

/* ---------------- syntax colouring ---------------- */
const KW = new Set(['define', 'cond', 'else', 'check-expect', 'check-within', 'and', 'or', 'if', 'local', 'lambda']);
const LIT = new Set(['true', 'false', 'empty', '#true', '#false']);
const TOK = /(;[^\n]*)|("(?:[^"\\]|\\.)*"?)|(#\\(?:space|newline|tab|[^\s()\[\]]))|(#i[-+]?[0-9.\/]+(?:e[-+]?\d+)?)|('[^\s()\[\]"]+)|([^\s()\[\]";]+)/g;
function tokenClasses(src) {
  // returns array of [start, end, cls]
  const out = [];
  TOK.lastIndex = 0;
  let m;
  while ((m = TOK.exec(src))) {
    let cls = null;
    if (m[1]) cls = 't-com'; else if (m[2]) cls = 't-str'; else if (m[3]) cls = 't-str'; else if (m[4]) cls = 't-num'; else if (m[5]) cls = 't-sym';
    else if (m[6]) { const w = m[6]; if (KW.has(w)) cls = 't-kw'; else if (LIT.has(w)) cls = 't-lit'; else if (/^[-+]?(\d+\.?\d*|\.\d+)(\/\d+)?(e[-+]?\d+)?$/.test(w)) cls = 't-num'; }
    if (cls) out.push([m.index, m.index + m[0].length, cls]);
  }
  return out;
}
function hl(src) { return render(src, tokenClasses(src), []); }
function render(src, toks, marks) {
  // merge token spans and mark ranges into nested-free spans
  const n = src.length;
  if (!toks.length && !marks.length) return esc(src);
  const bounds = new Set([0, n]);
  toks.forEach(t => { bounds.add(t[0]); bounds.add(t[1]); });
  marks.forEach(m => { bounds.add(Math.max(0, Math.min(n, m.s))); bounds.add(Math.max(0, Math.min(n, m.e))); });
  const b = Array.from(bounds).sort((x, y) => x - y);
  let ti = 0, out = '';
  for (let k = 0; k + 1 < b.length; k++) {
    const s = b[k], e = b[k + 1];
    if (s >= e) continue;
    while (ti < toks.length && toks[ti][1] <= s) ti++;
    const cls = [];
    if (ti < toks.length && toks[ti][0] <= s && toks[ti][1] >= e) cls.push(toks[ti][2]);
    for (const m of marks) if (m.s <= s && m.e >= e) cls.push(m.cls);
    const txt = esc(src.slice(s, e));
    out += cls.length ? '<span class="' + cls.join(' ') + '">' + txt + '</span>' : txt;
  }
  return out;
}

/* ---------------- the editor ---------------- */
function matchBracket(src, pos) {
  // pos is index of a bracket character; returns index of its partner or -1
  const open = '([{', close = ')]}';
  const c = src[pos];
  const skipRanges = [];
  let i = 0, inStr = false, s0 = 0;
  // mark strings and comments so brackets inside them are ignored
  const ignore = new Uint8Array(src.length);
  for (i = 0; i < src.length; i++) {
    const d = src[i];
    if (inStr) { ignore[i] = 1; if (d === '\\') { ignore[i + 1] = 1; i++; } else if (d === '"') inStr = false; continue; }
    if (d === '"') { inStr = true; ignore[i] = 1; continue; }
    if (d === ';') { while (i < src.length && src[i] !== '\n') ignore[i++] = 1; continue; }
    if (d === '#' && src[i + 1] === '\\') { ignore[i] = ignore[i + 1] = ignore[i + 2] = 1; i += 2; continue; }
  }
  if (ignore[pos]) return -1;
  if (open.includes(c)) {
    let depth = 0;
    for (let j = pos; j < src.length; j++) { if (ignore[j]) continue; if (open.includes(src[j])) depth++; else if (close.includes(src[j])) { depth--; if (!depth) return j; } }
  } else if (close.includes(c)) {
    let depth = 0;
    for (let j = pos; j >= 0; j--) { if (ignore[j]) continue; if (close.includes(src[j])) depth++; else if (open.includes(src[j])) { depth--; if (!depth) return j; } }
  }
  return -1;
}
function openerBefore(src, pos) {
  let depth = 0, inStr = false;
  const stack = [];
  for (let i = 0; i < pos; i++) {
    const d = src[i];
    if (inStr) { if (d === '\\') i++; else if (d === '"') inStr = false; continue; }
    if (d === '"') { inStr = true; continue; }
    if (d === ';') { while (i < pos && src[i] !== '\n') i++; continue; }
    if (d === '#' && src[i + 1] === '\\') { i += 2; continue; }
    if ('([{'.includes(d)) stack.push(d); else if (')]}'.includes(d)) stack.pop();
  }
  return stack.length ? stack[stack.length - 1] : null;
}
class Editor {
  constructor(host, value, opts) {
    this.opts = opts || {};
    this.marks = []; this.lineMarks = {};
    this.root = el('div', { class: 'ed' + (this.opts.size ? ' ' + this.opts.size : '') });
    this.gut = el('div', { class: 'ed-gut', 'aria-hidden': 'true' });
    this.body = el('div', { class: 'ed-body' });
    this.hlEl = el('pre', { class: 'ed-hl', 'aria-hidden': 'true' });
    this.ta = el('textarea', { class: 'ed-ta', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': this.opts.label || 'Code editor' });
    this.body.append(this.hlEl, this.ta); this.root.append(this.gut, this.body); host.append(this.root);
    this.ta.value = value || '';
    this.ta.addEventListener('input', () => { this.clearMarks(true); this.refresh(); if (this.opts.onChange) this.opts.onChange(this.ta.value); });
    this.ta.addEventListener('scroll', () => this.sync());
    this.ta.addEventListener('keydown', e => this.key(e));
    ['keyup', 'click', 'focus'].forEach(ev => this.ta.addEventListener(ev, () => this.refresh()));
    this.ta.addEventListener('blur', () => { this.match = null; this.paint(); });
    this.refresh();
  }
  get value() { return this.ta.value; }
  set value(v) { this.ta.value = v; this.clearMarks(); this.refresh(); }
  clearMarks(onlyTransient) { this.marks = onlyTransient ? this.marks.filter(m => m.keep) : []; this.lineMarks = {}; }
  setMarks(marks) {
    this.marks = []; this.lineMarks = {};
    const src = this.ta.value;
    for (const m of marks || []) {
      if (m.kind === 'uncovered') this.marks.push({ s: m.s, e: m.e, cls: 'm-unc' });
      else if (m.kind === 'error') { if (m.s !== undefined && m.e > m.s) this.marks.push({ s: m.s, e: m.e, cls: 'm-err' }); if (m.line) this.lineMarks[m.line] = 'err'; }
      else if (m.kind === 'diag') { if (m.line) { this.lineMarks[m.line] = this.lineMarks[m.line] || 'diag'; const r = lineRange(src, m.line); this.marks.push({ s: r[0], e: r[1], cls: 'm-diag' }); } }
    }
    this.paint();
  }
  insert(text) {
    this.ta.focus();
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) { const s = this.ta.selectionStart, e = this.ta.selectionEnd; this.ta.setRangeText(text, s, e, 'end'); this.ta.dispatchEvent(new Event('input')); }
  }
  key(e) {
    const ta = this.ta, mod = e.metaKey || e.ctrlKey;
    if (mod && e.key === 'Enter') { e.preventDefault(); if (this.opts.onSubmit) this.opts.onSubmit(); return; }
    if (mod && (e.key === 'i' || e.key === 'I')) { e.preventDefault(); this.reindent(); return; }
    if (e.key === 'Tab' && !mod && !e.altKey) {
      e.preventDefault();
      if (e.shiftKey) return;
      this.indentLines(); return;
    }
    if (e.key === 'Enter' && !mod && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const s = ta.selectionStart;
      const before = ta.value.slice(0, s) + '\n';
      const ind = CS.computeIndents(before + 'x');
      const n = ind[ind.length - 1] || 0;
      this.insert('\n' + ' '.repeat(n));
      return;
    }
    if ((e.key === ')' || e.key === ']') && !mod && !e.altKey) {
      const op = openerBefore(ta.value, ta.selectionStart);
      if (op) { e.preventDefault(); this.insert({ '(': ')', '[': ']', '{': '}' }[op]); }
    }
  }
  indentLines() {
    const ta = this.ta, src = ta.value;
    let s = ta.selectionStart, e = ta.selectionEnd;
    const ls = src.lastIndexOf('\n', s - 1) + 1;
    let le = src.indexOf('\n', Math.max(e - (e > s && src[e - 1] === '\n' ? 1 : 0), s)); if (le < 0) le = src.length;
    const block = src.slice(ls, le).split('\n');
    const prefix = src.slice(0, ls);
    const out = [];
    for (let k = 0; k < block.length; k++) {
      const body = block[k].replace(/^[ \t]+/, '');
      const ind = CS.computeIndents(prefix + out.concat([body]).join('\n'));
      const want = ind[ind.length - 1];
      out.push((want === null ? '' : ' '.repeat(want || 0)) + body);
    }
    const repl = out.join('\n');
    if (repl === block.join('\n')) {
      // already indented: move the caret past the indentation
      if (s === e) { const firstNon = ls + (block[0].length - block[0].replace(/^ +/, '').length); if (s < firstNon) { ta.setSelectionRange(firstNon, firstNon); this.refresh(); } }
      return;
    }
    ta.focus(); ta.setSelectionRange(ls, le);
    this.insert(repl);
    if (block.length === 1) { const firstNon = ls + (repl.length - repl.replace(/^ +/, '').length); const pos = Math.max(firstNon, Math.min(ls + repl.length, s + (repl.length - block[0].length))); ta.setSelectionRange(pos, pos); }
    else ta.setSelectionRange(ls, ls + repl.length);
    this.refresh();
  }
  reindent() {
    const ta = this.ta, src = ta.value, out = CS.reindent(src);
    if (out === src) return;
    const caret = ta.selectionStart; const line = src.slice(0, caret).split('\n').length;
    ta.focus(); ta.setSelectionRange(0, src.length); this.insert(out);
    const r = lineRange(out, line); ta.setSelectionRange(r[1], r[1]); this.refresh();
  }
  refresh() {
    const ta = this.ta;
    ta.style.height = 'auto';
    ta.style.height = (ta.scrollHeight + 2) + 'px';
    // bracket matching around the caret
    this.match = null;
    if (document.activeElement === ta && ta.selectionStart === ta.selectionEnd) {
      const v = ta.value, p = ta.selectionStart;
      let at = -1;
      if (p > 0 && ')]}'.includes(v[p - 1])) at = p - 1; else if ('([{'.includes(v[p])) at = p;
      if (at >= 0) { const o = matchBracket(v, at); if (o >= 0) this.match = [at, o]; }
    }
    this.paint();
  }
  paint() {
    const v = this.ta.value;
    const marks = this.marks.slice();
    if (this.match) this.match.forEach(i => marks.push({ s: i, e: i + 1, cls: 'm-match' }));
    this.hlEl.innerHTML = render(v, tokenClasses(v), marks) + '\n';
    const n = v.split('\n').length;
    let g = '';
    for (let i = 1; i <= n; i++) g += '<span class="gl' + (this.lineMarks[i] ? ' ' + this.lineMarks[i] : '') + '">' + i + '</span>';
    this.gut.innerHTML = g;
    this.sync();
  }
  sync() { this.hlEl.style.transform = 'translate(' + (-this.ta.scrollLeft) + 'px,' + (-this.ta.scrollTop) + 'px)'; }
  gotoLine(line) {
    const r = lineRange(this.ta.value, line);
    this.ta.focus(); this.ta.setSelectionRange(r[0], r[1]);
    this.root.classList.remove('flash'); void this.root.offsetWidth; this.root.classList.add('flash');
    this.root.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    this.refresh();
  }
}
function lineRange(src, line) {
  let s = 0; for (let i = 1; i < line; i++) { const k = src.indexOf('\n', s); if (k < 0) return [src.length, src.length]; s = k + 1; }
  let e = src.indexOf('\n', s); if (e < 0) e = src.length; return [s, e];
}

window.LabUI = { el, esc, inline, md, hl, Editor };
})();
