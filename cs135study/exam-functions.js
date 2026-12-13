/* Practice final 3: functions as values, lambda, random numbers, searching and implicit graphs. Written for this site
   in the style of the course. Questions, model answers and hidden tests; marking is in exam-core.js. */
(function (G) {
'use strict';
const CS = G.CS;
const { show, listToArray, isList, isNum, EMPTY } = CS;
const { t, code, sameBag } = G.ExamKit;
const N = v => CS.num.toF(v);
const parts = v => isList(v) ? listToArray(v) : null;

/* ---------------- model answers ---------------- */
const REF = {
  'positions': `(define (positions p? lst)
  (foldr (lambda (x acc)
           (cond [(p? x) (cons 0 (map add1 acc))]
                 [else (map add1 acc)]))
         empty lst))`,
  'runs': `(define (runs lon)
  (foldr (lambda (x acc)
           (cond [(and (cons? acc) (= x (first (first acc))))
                  (cons (cons x (first acc)) (rest acc))]
                 [else (cons (list x) acc)]))
         empty lon))`,
  'transpose': `(define (transpose m)
  (foldr (lambda (row acc) (map cons row acc))
         (map (lambda (x) empty) (first m))
         m))`,
  'tally': `(define (tally los)
  (foldr (lambda (s acc)
           (cond [(empty? (filter (lambda (entry) (symbol=? s (first entry))) acc))
                  (cons (list s 1) acc)]
                 [else (map (lambda (entry)
                              (cond [(symbol=? s (first entry)) (list s (add1 (second entry)))]
                                    [else entry]))
                            acc)]))
         empty los))`,
  'repeat': `;; repeat: (X -> X) Nat -> (X -> X)
(define (repeat f n)
  (lambda (x)
    (foldr (lambda (i acc) (f acc)) x (build-list n (lambda (i) i)))))`,
  'make-piecewise': `(define (make-piecewise clauses default)
  (lambda (x)
    (local [;; Apply the first pair whose test is true for x.
            (define (answer clauses)
              (cond [(empty? clauses) (default x)]
                    [((first (first clauses)) x) ((second (first clauses)) x)]
                    [else (answer (rest clauses))]))]
      (answer clauses))))`,
  'sort-by': `(define (sort-by keys lst)
  (local [;; Does a go before b? Look at the next key only if this one is tied.
          ;; before?: X X (listof (X -> Num)) -> Bool
          (define (before? a b keys)
            (cond [(empty? keys) false]
                  [(= ((first keys) a) ((first keys) b)) (before? a b (rest keys))]
                  [else (< ((first keys) a) ((first keys) b))]))]
    (sort lst (lambda (a b) (before? a b keys)))))`,
  'shuffle': `(define (shuffle lst)
  (foldr (lambda (x done) (insert-at x (random (add1 (length done))) done))
         empty lst))

;; Put x into lst so that there are k elements before it.
;; insert-at: X Nat (listof X) -> (listof X)
;; Requires: k <= (length lst)
(define (insert-at x k lst)
  (cond [(zero? k) (cons x lst)]
        [else (cons (first lst) (insert-at x (sub1 k) (rest lst)))]))`,
  'one-apart?': `(define (one-apart? s t)
  (= 1 (foldr (lambda (a b n) (cond [(char=? a b) n]
                                    [else (add1 n)]))
              0 (string->list s) (string->list t))))`,
  'ladder': `(define (ladder from to words)
  (cond [(string=? from to) (list to)]
        [else (local [;; the words this ladder hasn't used yet
                      (define unused (filter (lambda (w) (not (string=? w from))) words))
                      (define path (ladder/list (filter (lambda (w) (one-apart? from w)) unused)
                                                to unused))]
                (cond [(empty? path) empty]
                      [else (cons from path)]))]))

;; A ladder to the word to, starting with any one of the words in options, or empty.
;; ladder/list: (listof Str) Str (listof Str) -> (listof Str)
(define (ladder/list options to words)
  (cond [(empty? options) empty]
        [else (local [(define path (ladder (first options) to words))]
                (cond [(empty? path) (ladder/list (rest options) to words)]
                      [else path]))]))`,
  'colour': `(define (colour g colours)
  (colour/rest g colours empty))

;; Colour the nodes in todo, when the nodes in done already have colours.
;; colour/rest: Graph (listof Sym) (listof (list Sym Sym)) -> (anyof (listof (list Sym Sym)) false)
(define (colour/rest todo colours done)
  (cond [(empty? todo) done]
        [else (try (filter (lambda (c) (fits? c (second (first todo)) done)) colours)
                   todo colours done)]))

;; Give the first node of todo each of the colours in options until one works.
(define (try options todo colours done)
  (cond [(empty? options) false]
        [else (local [(define answer
                        (colour/rest (rest todo) colours
                                     (cons (list (first (first todo)) (first options)) done)))]
                (cond [(boolean? answer) (try (rest options) todo colours done)]
                      [else answer]))]))

;; Is none of the nodes in nbrs coloured c?
;; fits?: Sym (listof Sym) (listof (list Sym Sym)) -> Bool
(define (fits? c nbrs done)
  (empty? (filter (lambda (entry) (and (symbol=? c (second entry))
                                       (cons? (filter (lambda (n) (symbol=? n (first entry))) nbrs))))
                  done)))`
};

/* ---------------- judging random answers ---------------- */
// 30 sums of two rolls: a mark for 30 numbers, one for the range, one for how often each sum comes up
function judgeDice(run) {
  const runs = run(null, 60), lists = runs.map(parts), msgs = [];
  if (lists.some(l => !l)) return { got: 0, msgs: ['this produces `' + show(runs[0]).slice(0, 40) + '`, which isn\'t a list'] };
  let got = 0;
  if (lists.every(l => l.length === 30)) got++; else msgs.push('the list has ' + lists[0].length + ' elements, not 30');
  const all = [].concat(...lists), whole = all.length > 0 && all.every(v => isNum(v) && Number.isInteger(N(v)));
  if (!whole) return { got: 0, msgs: ['not every element is a whole number'] };
  const vals = all.map(N), lo = Math.min(...vals), hi = Math.max(...vals), share = f => vals.filter(f).length / vals.length;
  const varied = lists[0].length < 2 || lists.filter(l => new Set(l.map(show)).size > 1).length > 50;
  if (!varied) return { got: Math.max(0, got - 1), msgs: msgs.concat('every element in the list is the same') };
  if (lo === 2 && hi === 12) got++; else msgs.push('the numbers run from ' + lo + ' to ' + hi + ', not 2 to 12');
  // two dice give 7 one time in 6, and 2 or 12 one time in 18
  if (lo === 2 && hi === 12) { if (Math.abs(share(v => v === 7) - 1 / 6) < 0.055 && share(v => v === 2 || v === 12) < 0.1) got++; else msgs.push('the sums don\'t come up as often as they do with two separate dice (7 should be six times as likely as 2)'); }
  return { got, msgs, good: 'Correct: 30 sums of two separate rolls.' };
}
function judgeShuffle(run) {
  const msgs = [], lists = ['(list 1 2 3 4 5 6)', "(list 'a 'b 'a 'c)", '(list 7)', 'empty'];
  let errors = 0, last = null, wrong = null;
  lists.forEach(l => {
    try {
      const want = new CS.Interp({ isl: true }); want.load('');
      const bag = v => isList(v) ? listToArray(v).map(show).sort().join(' ') : 'x', w = bag(want.evalSource(l));
      run('(shuffle ' + l + ')', 12).forEach(v => { if (bag(v) !== w && !wrong) wrong = '`(shuffle ' + l + ')` can produce `' + show(v) + '`'; });
    } catch (e) { errors++; last = e; if (e.message && !wrong) wrong = '`(shuffle ' + l + ')` causes an error'; }
  });
  if (errors === lists.length) throw last;
  let got = wrong ? (errors === 1 ? 1 : 0) : 2;
  if (wrong) msgs.push(wrong);
  if (wrong && errors !== 1) return { got, msgs };
  const count = {}; run('(shuffle (list 1 2 3))', 2400).forEach(v => { const k = show(v); count[k] = (count[k] || 0) + 1; });
  const seen = Object.keys(count).length, n = Object.values(count);
  if (seen === 6) got += 2; else msgs.push(seen === 1 ? 'the order never changes' : 'only ' + seen + ' of the 6 orders of three elements ever come up');
  if (seen === 6) { if (Math.min(...n) > 310 && Math.max(...n) < 490) got += 2; else msgs.push('some orders come up much more often than others'); }
  return { got, msgs, good: 'Correct: every order comes up, and equally often.' };
}

/* ---------------- checks for answers that can differ ---------------- */
const ladderTest = (from, to, words, label) => t('(ladder "' + from + '" "' + to + '" (list ' + words.map(w => '"' + w + '"').join(' ') + '))', label, (v, model) => {
  if (model === EMPTY) return v === EMPTY;
  const a = (parts(v) || []).map(x => /^"/.test(show(x)) ? show(x).slice(1, -1) : '');
  return a.length > 0 && a[0] === from && a[a.length - 1] === to && new Set(a).size === a.length && a.every(w => words.includes(w))
    && a.every((w, i) => !i || w.split('').filter((c, k) => c !== a[i - 1][k]).length === 1);
});
// edges as {A: 'BC', ...}, each one listed at both ends
const colourTest = (g, colours, label) => t("(colour '(" + Object.keys(g).map(k => '(' + k + ' (' + g[k].split('').join(' ') + '))').join(' ') + ") '(" + colours.join(' ') + '))', label, (v, model) => {
  if (!isList(model)) return v === false;
  const a = (parts(v) || [null]).map(e => parts(e) || []);
  if (a.length !== Object.keys(g).length || a.some(e => e.length !== 2)) return false;
  const of = {}; a.forEach(([n, c]) => { of[show(n).slice(1)] = show(c).slice(1); });
  return Object.keys(g).every(k => colours.includes(of[k]) && g[k].split('').every(m => of[m] !== of[k]));
});

/* ---------------- the questions ---------------- */
const STEP1 = '((lambda (x) ((lambda (x) (* x x)) (- x 1))) (+ 1 2))';
const BEFORE = `(define (before f g)
  (lambda (x) (g (f x))))`;
const COUNTER = `(define (counter start)
  (local [(define step (* start 2))
          (define (next n) (+ n step))]
    next))`;
const VALUES = `(define n 5)
(define (mk n) (lambda (x) (+ x n)))
(define h (mk 2))
(define two (lambda (f) (lambda (x) (f (f x)))))`;
const PRIZE = `(define (prize x)
  (cond [(= 0 (random 4)) 'car]
        [(= 1 (random 4)) 'bike]
        [else 'nothing]))`;
const WORDS = '(define words (list "dig" "bat" "cog" "cat" "bag" "dog" "cot"))';
const W = ['dig', 'bat', 'cog', 'cat', 'bag', 'dog', 'cot'];
const APART = `(define (apart s t)
  (foldr (lambda (a b n) (cond [(char=? a b) n] [else (add1 n)])) 0 (string->list s) (string->list t)))`;

const QUESTIONS = [
  { n: 1, marks: 8, parts: [
    { id: '1a', marks: 3, kind: 'pick', topic: 'theory',
      text: 'Three of these statements are true. Choose the true statements. One mark will be deducted for each false statement chosen.',
      options: [
        'A pseudorandom number generator that starts twice from the same seed produces the same sequence both times.',
        'With access to true randomness, a program could compute things that our model of computation can\'t.',
        'Nobody has written a program that solves the halting problem yet, but a fast enough computer might be able to.',
        'Anything a Turing machine can compute can also be computed using only the lambda calculus.',
        '`(foldr f b lst)` and `(foldl f b lst)` always produce the same value.',
        'No program can tell, for every possible Intermediate Student expression, whether its evaluation ever finishes.',
        'Gödel showed that every true statement about arithmetic can be proved.',
        '`(list (random 6) (random 6))` always contains the same number twice, because both calls have the same argument.'],
      answer: [0, 3, 5],
      why: 'A seed fixes everything that follows it. Randomness can make some programs faster, but anything it helps you find you could also find by trying every possibility. The halting problem has been **proved** impossible, which is also why the sixth statement is true: Intermediate Student can express anything a Turing machine can. Folding `cons` from the left reverses a list and folding it from the right doesn\'t. Gödel showed the opposite: some true statements can\'t be proved. Each call to `random` is a new roll.' },
    { id: '1b', marks: 5, kind: 'match', topic: 'speed', short: true,
      text: 'Give the worst-case running time of each function when its list has n elements. Assume that arithmetic takes constant time. An answer can be used more than once, or not at all.',
      options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'],
      rows: [
        '```\n(define (a lon)\n  (cond [(empty? lon) empty]\n        [else (append (a (rest lon)) (list (first lon)))]))\n```',
        '```\n;; Requires: lon is non-empty\n(define (b lon)\n  (cond [(empty? (rest lon)) (first lon)]\n        [(> (first lon) (b (rest lon))) (first lon)]\n        [else (b (rest lon))]))\n```',
        '```\n(define (c lon)\n  (foldl + 0 (map sqr (filter even? lon))))\n```',
        '```\n;; Requires: lon is non-empty\n(define (d lon)\n  (first (sort (map abs lon) <)))\n```',
        '```\n(define (e lon)\n  (filter (lambda (x)\n            (= 1 (length (filter (lambda (y) (= x y)) lon))))\n          lon))\n```'],
      answer: [3, 4, 1, 2, 3],
      why: '`a` appends to a list that grows by one each time, so the work adds up to 1 + 2 + … + n. `b` can make its recursive call twice, which doubles the work for every element. `c` goes through the list three times, one after another. `d` does a linear `map` and then sorts, and sorting takes the longest. `e` goes through the whole list once for each element.' }] },

  { n: 2, marks: 14, intro: 'This question uses **Intermediate Student with lambda**. Replacing the name of a function you have defined with its `lambda` is one step, and substituting the arguments into a `lambda` is another. Replacing a `local` is one step.\n\nFor each expression, write **every** step in its evaluation, ending with its value. When a step creates or changes a definition, write that definition above the expression. You can leave out definitions that stay the same.', parts: [
    { id: '2a', marks: 4, kind: 'step', topic: 'stepping', lambda: true, defs: '', expr: STEP1, ask: 'all',
      text: '```\n' + STEP1 + '\n```',
      notes: 'The argument is simplified before it is substituted. Then 3 replaces only the `x` that belongs to the outer `lambda`. The `x` in `(* x x)` belongs to the inner one, so it stays.' },
    { id: '2b', marks: 4, kind: 'step', topic: 'stepping', lambda: true, defs: BEFORE, expr: '((before (lambda (y) (* y 3)) add1) 4)', ask: 'all',
      text: 'Use this definition.\n```\n' + BEFORE + '\n```\nEvaluate:\n```\n((before (lambda (y) (* y 3)) add1) 4)\n```',
      notes: '`before` produces a `lambda`, and only then can 4 be substituted for `x`. The built-in `add1` is already a value, so it isn\'t replaced.' },
    { id: '2c', marks: 6, kind: 'step', topic: 'stepping', lambda: true, defs: COUNTER, expr: '((counter 3) 10)', ask: 'all',
      text: 'Use this definition.\n```\n' + COUNTER + '\n```\nEvaluate:\n```\n((counter 3) 10)\n```',
      notes: 'The function that `counter` produces is a renamed `next`. It keeps using its own lifted `step`, which is how it remembers that `start` was 3.' }] },

  { n: 3, marks: 10, parts: [
    { id: '3', marks: 10, kind: 'value', topic: 'tracing', defs: VALUES,
      text: 'Give the value of each expression, using these definitions. You can use any list notation.\n```\n' + VALUES + '\n```',
      items: [
        { marks: 2, expr: '(foldr (lambda (x acc) (cons x (map (lambda (y) (* x y)) acc))) empty (list 2 3 4))', why: 'From the right: `(list 4)`, then `(list 3 12)`, then `(list 2 6 24)`. Each element multiplies everything after it.' },
        { marks: 2, expr: '(foldl (lambda (f x) (f x)) 3 (list add1 sqr (lambda (y) (- 20 y))))', why: 'The elements are functions, applied one after another from the left: 4, then 16, then 20 − 16.' },
        { marks: 2, expr: '(build-list 4 (lambda (i) (build-list i (lambda (j) (- i j)))))', why: 'The inner list has i elements, so the first one is `empty`. Inside it, i stays the same while j counts up from 0.' },
        { marks: 2, expr: '((two (two (lambda (x) (* 3 x)))) 1)', why: '`two` applies a function twice. Doing "triple it, twice" twice means tripling four times.' },
        { marks: 2, expr: '(local [(define n 100)] (h n))', why: 'The argument is 100. `h` keeps the `n` it was made with, which is 2. Neither the 5 nor the 100 changes that.' }],
      notes: 'A function remembers the definitions from where it was **written**, not from where it\'s used.' }] },

  { n: 4, marks: 6, parts: [
    { id: '4', marks: 6, kind: 'contract', topic: 'hcontracts',
      text: 'Give the most general contract for each function. Use letters such as `X` and `Y` for types that can be anything, and use the same letter twice only when the types have to match.',
      items: [
        { marks: 2, name: 'apply-all', code: '(define (apply-all fs x)\n  (map (lambda (f) (f x)) fs))', accept: ['(listof (X -> Y)) X -> (listof Y)'], params: ['fs', 'x'], why: 'Every function in the list consumes the same `x`, and their results end up in one list.' },
        { marks: 2, name: 'flip', code: '(define (flip f)\n  (lambda (a b) (f b a)))', accept: ['(X Y -> Z) -> (Y X -> Z)'], params: ['f'], why: 'The new function takes its arguments the other way round, so `a` is what `f` consumes second.' },
        { marks: 2, name: 'best', code: '(define (best better? lst)\n  (foldr (lambda (x b) (cond [(better? x b) x]\n                             [else b]))\n         (first lst) (rest lst)))', accept: ['(X X -> Bool) (listof X) -> X'], params: ['better?', 'lst'], why: '`better?` compares two elements of the list, and the answer is an element of the list.' }],
      notes: 'Start from how each parameter is used. Something that is applied is a function; what it\'s applied to gives its parameter types; where its answer goes gives its result type.' }] },

  { n: 5, marks: 17, intro: '**Do not use recursion in this question**, not even in helper functions. Use abstract list functions, with `lambda` and `local` where you need them. You can\'t use your answers to other questions here.\n\nA reminder: `map` and `foldr` can go through more than one list at a time. For example, `(map + (list 1 2) (list 10 20))` produces `(list 11 22)`.', parts: [
    code('5a', 4, 'positions', `Write a function \`(positions p? lst)\` that produces the positions of the elements of \`lst\` for which \`p?\` produces \`true\`, in increasing order. The first element is at position 0.
\`\`\`
(check-expect (positions even? (list 4 7 10 3 8)) (list 0 2 4))
(check-expect (positions (lambda (c) (char=? c #\\a)) (string->list "banana"))
              (list 1 3 5))
\`\`\`
\`\`\`
;; positions: (X -> Bool) (listof X) -> (listof Nat)
\`\`\``,
      { topic: 'alf', noRec: true, starter: ';; positions: (X -> Bool) (listof X) -> (listof Nat)\n', tests: [
        t('(positions even? (list 4 7 10 3 8))', 'the first example'), t('(positions (lambda (c) (char=? c #\\a)) (string->list "banana"))', 'the second example'), t('(positions even? empty)', 'the empty list'),
        t('(positions odd? (list 2 4 6))', 'none of them'), t('(positions odd? (list 1 3 5 7))', 'all of them'), t('(positions zero? (list 1 2 0))', 'only the last'), t('(positions zero? (list 0 2 1))', 'only the first'),
        t("(positions (lambda (s) (symbol=? s 'x)) '(a x x b x))", 'neighbouring matches'), t('(positions (lambda (n) (< n 0)) (list 5 -1 5 -1 5 -1))', 'equal elements at different positions')],
        notes: 'Putting an element in front moves everything after it along by one, so `(map add1 acc)` fixes the positions you already have. Then add 0 if this element counts. Counting positions with `foldl` and a pair works too.' }),
    code('5b', 4, 'runs', `Write a function \`runs\` that splits a list of numbers into runs: each run is a list of equal numbers that are next to each other in the original list.
\`\`\`
(check-expect (runs (list 5 5 2 2 2 5 7)) (list (list 5 5) (list 2 2 2) (list 5) (list 7)))
(check-expect (runs empty) empty)
\`\`\`
\`\`\`
;; runs: (listof Num) -> (listof (listof Num))
\`\`\``,
      { topic: 'alf', noRec: true, starter: ';; runs: (listof Num) -> (listof (listof Num))\n', tests: [
        t('(runs (list 5 5 2 2 2 5 7))', 'the first example'), t('(runs empty)', 'the empty list'), t('(runs (list 3))', 'one number'), t('(runs (list 3 3))', 'two equal numbers'), t('(runs (list 3 4))', 'two different numbers'),
        t('(runs (list 1 1 1 1))', 'one long run'), t('(runs (list 1 2 1 2))', 'no neighbours are equal'), t('(runs (list 0 0 -1 -1 0))', 'the same number in two runs'), t('(runs (list 1 2 2 3 3 3))', 'runs that get longer')],
        notes: 'Fold from the right. If the new number equals the first number of the first run, it joins that run. Otherwise it starts a run of its own. Check that there is a first run before you look at it.' }),
    code('5c', 5, 'transpose', `A table of numbers is a list of its rows, and every row has the same length. Write a function \`transpose\` that turns the rows into columns, so the first row of the answer is the first **column** of the original.
\`\`\`
(check-expect (transpose (list (list 1 2 3)
                               (list 4 5 6)))
              (list (list 1 4)
                    (list 2 5)
                    (list 3 6)))
\`\`\`
\`\`\`
;; transpose: (listof (listof Num)) -> (listof (listof Num))
;; Requires: there is at least one row, and every row has the same length, at least 1
\`\`\``,
      { topic: 'alf', noRec: true, shrink: 'off', starter: ';; transpose: (listof (listof Num)) -> (listof (listof Num))\n;; Requires: there is at least one row, and every row has the same length, at least 1\n', tests: [
        t('(transpose (list (list 1 2 3) (list 4 5 6)))', 'the example from the question'), t('(transpose (list (list 1)))', 'one number'), t('(transpose (list (list 1 2 3)))', 'one row'), t('(transpose (list (list 1) (list 2) (list 3)))', 'one column'),
        t('(transpose (list (list 1 2) (list 3 4)))', 'a square'), t('(transpose (list (list 1 2) (list 3 4) (list 5 6) (list 7 8)))', 'more rows than columns'), t('(transpose (list (list 0 0 0 0) (list 0 1 0 2) (list 3 0 4 0)))', 'more columns than rows')],
        notes: 'Suppose the rows below have been transposed already. Then the current row adds one number to the front of each of those lists, and `(map cons row acc)` does exactly that. The base is one `empty` for each column.' }),
    code('5d', 4, 'tally', `Write a function \`tally\` that consumes a list of symbols and produces an association list with each different symbol and the number of times it appears. The order of the pairs doesn't matter.
\`\`\`
(check-expect (tally '(red blue red green red blue))
              (list (list 'green 1) (list 'red 3) (list 'blue 2)))
\`\`\`
\`\`\`
;; tally: (listof Sym) -> (listof (list Sym Nat))
\`\`\``,
      { topic: 'combine', noRec: true, same: sameBag, starter: ';; tally: (listof Sym) -> (listof (list Sym Nat))\n', tests: [
        t("(tally '(red blue red green red blue))", 'the example from the question'), t('(tally empty)', 'the empty list'), t("(tally '(a))", 'one symbol'), t("(tally '(a a a))", 'the same symbol three times'), t("(tally '(a b c))", 'all different'),
        t("(tally '(a b b a))", 'the first symbol comes back at the end'), t("(tally '(x y x y x y z))", 'taking turns')],
        notes: 'Fold with an association list as the answer so far: bump the count if the symbol is there, and add a new pair if it isn\'t. Another way is to remove the duplicates first, then use `map` with the `length` of a `filter`.' })] },

  { n: 6, marks: 14, intro: 'You may use recursion or abstract list functions in this question.', parts: [
    code('6a', 4, 'repeat', `Write a function \`(repeat f n)\` that produces a **function**. The new function applies \`f\` to its argument \`n\` times in a row. **Include a contract for \`repeat\`.**
\`\`\`
(check-expect ((repeat add1 5) 10) 15)
(check-expect ((repeat rest 2) (list 1 2 3)) (list 3))
(check-expect ((repeat sqr 0) 7) 7)
\`\`\``,
      { topic: 'makers', contract: { marks: 1, accept: ['(X -> X) Nat -> (X -> X)'], types: {}, params: ['f', 'n'] }, tests: [
        t('((repeat add1 5) 10)', 'the first example'), t('((repeat rest 2) (list 1 2 3))', 'the second example'), t('((repeat sqr 0) 7)', 'zero times'), t('((repeat sqr 1) 7)', 'once'), t('((repeat sqr 3) 2)', 'squaring three times'),
        t('((repeat (lambda (s) (string-append s "!")) 3) "go")', 'a function on strings'), t('((repeat (repeat add1 3) 4) 0)', 'repeating a repeated function'), t('(map (repeat (lambda (x) (* 2 x)) 3) (list 1 5))', 'used with map')],
        notes: '`f` and `n` are known now, so they go in the `define`. The argument comes later, so it goes in a `lambda`. `f` is applied to its own answers, so what it consumes and produces must be the same type.' }),
    code('6b', 5, 'make-piecewise', `A piecewise function can be described by a list of pairs. Each pair has a test and a function to use when the test is \`true\`. Write a function \`(make-piecewise clauses default)\` that produces the **function** described by \`clauses\`. The new function uses the first pair whose test is \`true\` for its argument, and doesn't try the tests after that. If no test is \`true\`, it uses \`default\`.
\`\`\`
(define fee
  (make-piecewise (list (list (lambda (kg) (<= kg 1)) (lambda (kg) 5))
                        (list (lambda (kg) (<= kg 10)) (lambda (kg) (* 4 kg))))
                  (lambda (kg) (+ 20 (* 2 kg)))))
(check-expect (fee 1) 5)
(check-expect (fee 3) 12)
(check-expect (fee 30) 80)
\`\`\`
\`\`\`
;; make-piecewise: (listof (list (X -> Bool) (X -> Y))) (X -> Y) -> (X -> Y)
\`\`\``,
      { topic: 'makers', shrink: 'off', starter: ';; make-piecewise: (listof (list (X -> Bool) (X -> Y))) (X -> Y) -> (X -> Y)\n', tests: (() => {
        const F = '(make-piecewise (list (list (lambda (kg) (<= kg 1)) (lambda (kg) 5)) (list (lambda (kg) (<= kg 10)) (lambda (kg) (* 4 kg)))) (lambda (kg) (+ 20 (* 2 kg))))';
        return [t('(' + F + ' 1)', 'the first example'), t('(' + F + ' 3)', 'the second example'), t('(' + F + ' 30)', 'the third example: no test is true'), t('((make-piecewise empty sqr) 6)', 'no pairs at all'),
          t("((make-piecewise (list (list even? (lambda (x) 'even)) (list (lambda (x) (> x 5)) (lambda (x) 'big))) (lambda (x) 'other)) 8)", 'two tests are true: the first one counts'),
          t("((make-piecewise (list (list even? (lambda (x) 'even)) (list (lambda (x) (> x 5)) (lambda (x) 'big))) (lambda (x) 'other)) 9)", 'only the last test is true'),
          t("((make-piecewise (list (list symbol? (lambda (x) (list x))) (list (lambda (x) (> x 0)) sqr)) abs) 'a)", 'later tests aren\'t tried once one is true'),
          t('(map (make-piecewise (list (list zero? add1)) sub1) (list 0 5 0))', 'used with map')]; })(),
        notes: 'The answer is a `lambda` with one parameter. Inside it, go through the pairs looking for a true test. `(first (first clauses))` is the test itself, so it needs another pair of brackets to apply it to `x`.' }),
    code('6c', 5, 'sort-by', `Write a function \`(sort-by keys lst)\`, where \`keys\` is a list of functions that each produce a number. Sort \`lst\` by the first function, from smallest to largest. If two elements are tied, the second function decides, then the third, and so on.
\`\`\`
;; students as (list name year average): lowest year first, then highest average
(define class (list (list 'Bo 2 81) (list 'Di 1 74) (list 'Al 2 93) (list 'Cy 1 88)))
(check-expect (sort-by (list second (lambda (s) (- 0 (third s)))) class)
              (list (list 'Cy 1 88) (list 'Di 1 74) (list 'Al 2 93) (list 'Bo 2 81)))
\`\`\`
\`\`\`
;; sort-by: (listof (X -> Num)) (listof X) -> (listof X)
;; Requires: no two elements of lst are tied for every function in keys
\`\`\``,
      { topic: 'sort', shrink: 'off', starter: ';; sort-by: (listof (X -> Num)) (listof X) -> (listof X)\n;; Requires: no two elements of lst are tied for every function in keys\n', tests: [
        t("(sort-by (list second (lambda (s) (- 0 (third s)))) (list (list 'Bo 2 81) (list 'Di 1 74) (list 'Al 2 93) (list 'Cy 1 88)))", 'the example from the question'),
        t('(sort-by (list abs) (list -3 1 2))', 'one key, no ties'), t('(sort-by (list first second) empty)', 'the empty list'), t('(sort-by (list first second) (list (list 1 1)))', 'one element'),
        t('(sort-by (list first second) (list (list 2 1) (list 1 5) (list 1 3) (list 2 0)))', 'the second key breaks ties'), t('(sort-by (list first second) (list (list 1 9) (list 2 5) (list 3 1)))', 'the second key must not win over the first'),
        t('(sort-by (list first second third) (list (list 1 1 3) (list 1 1 2) (list 0 9 9) (list 1 0 7)))', 'three keys'), t('(sort-by (list (lambda (x) (remainder x 10)) (lambda (x) x)) (list 31 12 22 1 2 41))', 'last digit, then value'), t('(sort-by (list abs (lambda (x) x)) (list 3 -3 1 -1))', 'equal absolute values')],
        notes: 'Use the built-in `sort` with a `lambda` that decides if one element goes before another. That decision is a recursion over `keys`: only go on to the next key if this one is tied. Another way is to sort by the last key first and work back, since `sort` keeps tied elements in their original order.' })] },

  { n: 7, marks: 11, parts: [
    { id: '7a', marks: 2, kind: 'value', topic: 'random', defs: PRIZE,
      text: 'This function was meant to give each prize one time in four.\n```\n' + PRIZE + '\n```\nSuppose you call it 1600 times. About how many times do you expect each of these?',
      items: [
        { marks: 1, q: 'How many calls produce `\'bike`?', want: '300', why: 'The second question is only reached when the first fails, which is 3/4 of the time. Then a **new** roll has to be 1: 1600 × 3/4 × 1/4.' },
        { marks: 1, q: 'How many calls produce `\'nothing`?', want: '900', why: 'Both rolls have to miss: 1600 × 3/4 × 3/4.' }],
      notes: 'To fix it, roll once, keep the number in a `local`, and test that.' },
    { id: '7b', marks: 3, kind: 'sim', topic: 'random', judge: judgeDice, model: '(build-list 30 (lambda (i) (+ 2 (random 6) (random 6))))',
      text: 'Write an expression that produces a list of 30 random numbers. Each number must be the sum of two separate rolls of a six-sided die.',
      notes: '`(+ 2 (random 11))` has the right range but makes every sum equally likely. With two dice, 7 comes up far more often than 2.' },
    { id: '7c', marks: 6, kind: 'sim', topic: 'random', name: 'shuffle', judge: judgeShuffle, starter: ';; shuffle: (listof X) -> (listof X)\n', model: REF.shuffle,
      text: 'Write a function `shuffle` that consumes a list and produces a list with the same elements in a random order. Every order must be possible, and they should all be about equally likely.\n```\n;; (shuffle (list 1 2 3)) might produce (list 3 1 2), or any of the other five orders\n```\n```\n;; shuffle: (listof X) -> (listof X)\n```',
      notes: 'Two approaches work. Pick a random position, take that element out and shuffle the rest. Or shuffle the rest, then put the first element back at a random position; a list of k elements has k + 1 places for it. Sorting with a random comparison doesn\'t make the orders equally likely.' }] },

  { n: 8, marks: 12, intro: 'In a word ladder, each word differs from the one before it in **exactly one** letter, and no word is used twice. Every word has the same length and must be in a given list.\n```\n;; cat → cot → cog → dog\n' + WORDS + '\n```\nThe words form a graph that nobody writes down: there\'s an edge between two words if they differ in exactly one letter.', parts: [
    code('8a', 3, 'one-apart?', `Write a predicate \`(one-apart? s t)\` that determines if two words of the same length differ in exactly one position.
\`\`\`
(check-expect (one-apart? "cat" "cot") true)
(check-expect (one-apart? "cat" "cog") false)
(check-expect (one-apart? "cat" "act") false)
\`\`\`
\`\`\`
;; one-apart?: Str Str -> Bool
;; Requires: s and t have the same length
\`\`\``,
      { topic: 'strings', starter: ';; one-apart?: Str Str -> Bool\n;; Requires: s and t have the same length\n', shrink: 'off', tests: [
        t('(one-apart? "cat" "cot")', 'the first example'), t('(one-apart? "cat" "cog")', 'the second example: two letters differ'), t('(one-apart? "cat" "act")', 'the third example: the same letters, moved'), t('(one-apart? "cat" "cat")', 'the same word'),
        t('(one-apart? "a" "b")', 'one-letter words'), t('(one-apart? "" "")', 'empty strings'), t('(one-apart? "bat" "cat")', 'the first letter differs'), t('(one-apart? "card" "cart")', 'the last letter differs'), t('(one-apart? "stone" "store")', 'longer words'), t('(one-apart? "tool" "loot")', 'two letters swapped')],
        notes: 'Turn both words into lists of characters and go through them together, counting the positions that differ. One is the only count that works: the same word isn\'t one apart from itself.' }),
    { id: '8b', marks: 3, kind: 'value', topic: 'implicit', defs: WORDS + '\n' + APART,
      text: 'Answer these by hand, using the list `words` above. Write each answer as a list of strings.',
      items: [
        { marks: 1, q: 'Which words are next to `"cog"` in the graph? Give them in the order they appear in `words`.', want: '(filter (lambda (w) (= 1 (apart w "cog"))) words)', why: '"dog" changes the first letter and "cot" changes the last.' },
        { marks: 2, q: 'You search for a ladder from `"cat"` to `"dig"` by backtracking, trying the next words in the order they appear in `words`. List every word the search visits, in order, including the dead ends.', want: '(list "cat" "bat" "bag" "cot" "cog" "dog" "dig")', why: 'From "cat" the search tries "bat" first, because it comes before "cot" in the list. That leads to "bag", where it gets stuck, so it goes back to "cat" and tries "cot".' }],
      notes: 'The ladder itself is `(list "cat" "cot" "cog" "dog" "dig")`. The dead ends are visited, but they aren\'t in the answer.' },
    code('8c', 6, 'ladder', `Write a function \`(ladder from to words)\` that produces a ladder from \`from\` to \`to\`, as a list of words including both ends. If there are several ladders, any one of them is fine. If there are none, produce \`empty\`. You may use \`one-apart?\` even if you didn't write it.
\`\`\`
(check-expect (ladder "cat" "dog" words) (list "cat" "cot" "cog" "dog"))
(check-expect (ladder "cat" "cat" words) (list "cat"))
(check-expect (ladder "cat" "pig" (list "pig" "cat" "bat")) empty)
\`\`\`
\`\`\`
;; ladder: Str Str (listof Str) -> (listof Str)
;; Requires: from and to are in words, and all the words are different and have the same length
\`\`\``,
      { topic: 'implicit', given: WORDS, uses: ['one-apart?'], shrink: 'off', anyRight: true, starter: ';; ladder: Str Str (listof Str) -> (listof Str)\n;; Requires: from and to are in words, and all the words are different and have the same length\n', tests: [
        ladderTest('cat', 'dog', W, 'the first example'), ladderTest('cat', 'cat', W, 'the second example'), ladderTest('cat', 'pig', ['pig', 'cat', 'bat'], 'the third example: no ladder'),
        ladderTest('cat', 'dig', W, 'a longer ladder'), ladderTest('cat', 'cot', ['cat', 'cot'], 'one step'), ladderTest('cat', 'dog', ['cat', 'bat', 'rat', 'hat', 'dog'], 'going round in circles: no ladder'),
        ladderTest('cold', 'warm', ['warm', 'ward', 'card', 'cord', 'cold', 'corn'], 'four letters'), ladderTest('bag', 'dog', W, 'starting at a dead end'), ladderTest('hit', 'cog', ['hot', 'dot', 'dog', 'lot', 'log', 'cog', 'hit'], 'several ladders'),
        ladderTest('aa', 'bb', ['aa', 'ac', 'cc', 'bb'], 'both ends have neighbours that don\'t meet'), ladderTest('aaa', 'bbb', ['aaa', 'aab', 'aac', 'aba', 'abc', 'bbc', 'bbb'], 'some choices lead nowhere')],
        notes: 'This is `find-path` with two changes. The neighbours come from a `filter` over the words, and the graph has cycles (every edge goes both ways), so you need to remember the words you\'ve used. Taking each word out of `words` as you use it does that without a `seen` list.' })] },

  { n: 9, marks: 8, parts: [
    code('9', 8, 'colour', `**This is the most difficult question on the exam.**

You want to colour the nodes of a graph so that no edge joins two nodes of the same colour. Here every edge is listed at both ends, so if \`B\` is in \`A\`'s list then \`A\` is in \`B\`'s.

Write a function \`(colour g colours)\` that gives every node one of the colours, as a list of pairs such as \`(list 'A 'red)\`. The pairs can be in any order, and any colouring that works is fine. If no colouring works, produce \`false\`.
\`\`\`
(define triangle '((A (B C)) (B (A C)) (C (A B))))
(check-expect (colour triangle '(red blue green))
              (list (list 'C 'green) (list 'B 'blue) (list 'A 'red)))
(check-expect (colour triangle '(red blue)) false)
\`\`\`
\`\`\`
;; colour: Graph (listof Sym) -> (anyof (listof (list Sym Sym)) false)
;; Requires: no node is in its own list, and colours is non-empty
\`\`\`
Giving each node the first colour that fits isn't enough. Sometimes an earlier choice has to change.`,
      { topic: 'implicit', shrink: 'off', anyRight: true, starter: ';; colour: Graph (listof Sym) -> (anyof (listof (list Sym Sym)) false)\n;; Requires: no node is in its own list, and colours is non-empty\n', tests: [
        colourTest({ A: 'BC', B: 'AC', C: 'AB' }, ['red', 'blue', 'green'], 'the first example'),
        colourTest({ A: 'BC', B: 'AC', C: 'AB' }, ['red', 'blue'], 'the second example: not enough colours'),
        colourTest({}, ['red'], 'the empty graph'),
        colourTest({ A: '', B: '' }, ['red'], 'no edges, one colour'),
        colourTest({ A: 'B', B: 'A' }, ['red'], 'one edge, one colour'),
        colourTest({ A: 'B', B: 'AC', C: 'BD', D: 'C' }, ['red', 'blue'], 'a path'),
        colourTest({ A: 'B', D: 'C', B: 'AC', C: 'BD' }, ['red', 'blue'], 'the same path, where the first colour that fits gets stuck'),
        colourTest({ A: 'BE', B: 'AC', C: 'BD', D: 'CE', E: 'DA' }, ['red', 'blue'], 'a ring of five, two colours'),
        colourTest({ A: 'BE', B: 'AC', C: 'BD', D: 'CE', E: 'DA' }, ['red', 'blue', 'green'], 'a ring of five, three colours'),
        colourTest({ A: 'BCD', B: 'ACD', C: 'ABD', D: 'ABC' }, ['red', 'blue', 'green'], 'four nodes that all touch'),
        colourTest({ A: 'D', C: 'F', E: 'B', B: 'DFE', D: 'ABF', F: 'CBD' }, ['red', 'blue', 'green'], 'a triangle that is coloured last')],
        notes: 'A configuration is the nodes still to colour and the colours given so far. It\'s finished when there\'s nothing left to colour. Otherwise the next configurations give the first uncoloured node each colour that none of its neighbours has. Try them one at a time, and produce `false` when you run out, so the node before can try its next colour. An empty graph produces `empty`, which is a success, so test for `false` with `boolean?`.' })] }
];

G.addExam({ id: 'functions', title: 'Functions and search', minutes: 150, QUESTIONS, REF, givens: [],
  blurb: 'Written for this site, and a little harder than the course\'s example.',
  about: 'Functions as values, lambda, abstract list functions, random numbers, computability, implicit graphs and backtracking, with stepping and short understanding questions.',
  scheme: ['In "write every step", you get marks for each step that\'s right, even after a mistake. Half a mark comes off for a line that isn\'t a step only if all the steps are there.', 'Random answers are run thousands of times, and the results are compared with what they should be on average.', 'Recursion in Question 5 earns 0.'] });
})(typeof window !== 'undefined' ? window : globalThis);
