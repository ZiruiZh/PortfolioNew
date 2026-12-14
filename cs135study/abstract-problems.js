/* Practice with filter, map, build-list, foldr, foldl and sort, for abstract.html.
   First reading questions, then writing ones, ending with trees, nested lists and graphs.
   Same problem format as the review set in practice.html. Every answer was also run in DrRacket's own language. */
(function (G) {
'use strict';
const CS = G.CS;
const t = (call, label, ex) => ({ call, label, ex: !!ex });
const q = s => s.replace(/~/g, '`');
const P = [];
const add = o => P.push(Object.assign({ isl: true, lec: [19] }, o));
/* A write question: no recursion unless it says otherwise. */
const write = o => add(Object.assign({ kind: 'write', rules: 'none', shrink: 'off' }, o, { text: q(o.text) + '\n\n{{examples}}', hint: o.hint && q(o.hint), notes: q(o.notes) }));
const read = o => add(Object.assign({ kind: 'value', text: 'Give the **final value** of each expression, or `ERROR`.' }, o, { notes: q(o.notes) }));
const choose = o => add(Object.assign({ kind: 'choice' }, o, { text: q(o.text), parts: o.parts.map(p => ({ q: q(p.q), options: p.options, answer: p.answer, why: q(p.why) })) }));

/* answers that may come out in any order */
const bag = (a, b) => {
  const items = v => { const out = []; while (v instanceof CS.Pair) { out.push(CS.show(v.car)); v = v.cdr; } return v === CS.EMPTY ? out.sort().join('\n') : null; };
  const x = items(a), y = items(b);
  return x === null || y === null ? CS.show(a) === CS.show(b) : x === y;
};

/* =====================================================================================
   1. Reading
   ===================================================================================== */
let group = '1 Read and predict';

read({ id: 'af-read-map', title: 'map, filter and build-list by hand', group,
  parts: [{ expr: '(map (lambda (x) (list x (sqr x))) (list 2 3))' }, { expr: '(filter (lambda (x) (not (= x 3))) (list 3 1 3 2))' }, { expr: '(map (lambda (x) (> x 2)) (list 1 2 3))' }, { expr: '(filter (lambda (x) (> x 2)) (list 1 2 3))' }, { expr: '(build-list 5 (lambda (i) (* i (sub1 i))))' }, { expr: '(build-list 3 (lambda (i) (build-list i add1)))' }, { expr: '(map max (list 1 5) (list 4 2) (list 3 3))' }],
  notes: 'Compare the third and fourth: `map` gives you the answers to the question, and `filter` gives you the elements where the answer was `true`. `build-list` starts at 0, so (f) begins with `(build-list 0 add1)`, which is `empty`. With three lists, `map` gives its function one element from each.' });

read({ id: 'af-read-foldr', title: 'foldr: what is r each time?', group,
  text: 'Give the **final value** of each expression. Start from the **right-hand** end, and write down `r` after each element.',
  parts: [{ expr: '(foldr (lambda (x r) (+ x (* 2 r))) 0 (list 1 2 3))' }, { expr: '(foldr (lambda (x r) (cons x (map add1 r))) empty (list 0 0 0))' }, { expr: '(foldr (lambda (x r) (list x r)) empty (list 1 2 3))' }, { expr: "(foldr (lambda (x r) (append r (list x))) empty (list 'a 'b 'c))" }, { expr: '(foldr (lambda (x r) (cond [(even? x) r] [else (add1 r)])) 0 (list 1 2 3 5))' }, { expr: '(foldr (lambda (x r) x) 0 (list 7 8 9))' }, { expr: '(foldr cons (list 9) (list 1 2))' }],
  notes: 'For (a): `r` is 0, then 3 + 0 = 3, then 2 + 6 = 8, then 1 + 16 = 17. In (b), each step moves every position along by one. In (f) the function ignores `r`, and the **first** element is handled last, so the answer is 7.' });

read({ id: 'af-read-foldl', title: 'foldl: what is acc each time?', group,
  text: 'Give the **final value** of each expression. Start from the **left-hand** end, and write down `acc` after each element.',
  parts: [{ expr: '(foldl (lambda (x acc) (+ x (* 2 acc))) 0 (list 1 2 3))' }, { expr: '(foldl (lambda (x acc) x) 0 (list 7 8 9))' }, { expr: '(foldl cons (list 0) (list 1 2))' }, { expr: '(foldl (lambda (x acc) (cons (+ x (first acc)) acc)) (list 0) (list 1 2 3))' }, { expr: '(foldl (lambda (x acc) (list (add1 (first acc)) (+ x (second acc)))) (list 0 0) (list 5 6 7))' }, { expr: '(foldl string-append "" (list "a" "b" "c"))' }],
  notes: 'For (a): 1, then 2 + 2 = 4, then 3 + 8 = 11. The same function with `foldr` gives 17, so the order matters here. In (d), `(first acc)` is the running total, and the newest total goes on the front. In (e), one accumulator carries two answers: how many, and the total.' });

read({ id: 'af-read-edge', title: 'Empty lists and errors', group,
  text: 'Give the **final value** of each expression, or write `ERROR` if it causes one.',
  parts: [{ expr: '(foldr max 0 (list -3 -5))' }, { expr: '(foldr cons empty empty)' }, { expr: '(map (lambda (x y) (+ x y)) (list 1 2) (list 1 2 3))' }, { expr: '(foldr (lambda (x) (+ x 1)) 0 (list 1 2))' }, { expr: '(build-list 0 (lambda (i) (/ 1 i)))' }, { expr: '(build-list 3 (lambda (i) (/ 1 i)))' }, { expr: '(filter (lambda (x) x) (list true false true))' }, { expr: '(filter (lambda (x) (* 2 x)) (list 1 2))' }, { expr: '(sort < (list 2 1))' }],
  notes: 'In (a), the base takes part in the answer: 0 beats both elements, so it is the wrong base for finding a maximum. Lists given to `map` must have the same length. `foldr` needs a function of **two** arguments. `build-list` with 0 never calls its function, so there is nothing to go wrong. `filter` needs `true` or `false` back, and `sort` takes the **list** first.' });

read({ id: 'af-read-table', title: 'Reading a pipeline', group,
  defs: "(define T '((ann 90 CS) (bob 48 Math)\n             (cat 75 CS) (dan 62 Math)))",
  parts: [{ expr: "(map first (filter (lambda (row) (symbol=? (third row) 'CS)) T))" }, { expr: '(foldr + 0 (map second T))' }, { expr: '(length (filter (lambda (m) (< m 65)) (map second T)))' }, { expr: '(map first (sort T (lambda (a b) (> (second a) (second b)))))' }, { expr: '(foldr (lambda (row best)\n         (cond [(> (second row) (second best)) row]\n               [else best]))\n       (first T) (rest T))' }, { expr: "(foldr (lambda (row r)\n         (cond [(symbol=? (third row) 'CS)\n                (list (cons (first row) (first r)) (second r))]\n               [else (list (first r) (cons (first row) (second r)))]))\n       (list empty empty) T)" }],
  notes: 'Read a pipeline from the **inside out**. The fifth one starts with the first row as the best so far, which is safe because `T` isn\'t empty. The last one keeps two lists at once: the CS names and everyone else.' });

choose({ id: 'af-base', title: 'Pick the base', group,
  text: 'Each question is answered with one ~foldr~. What should its **base** (the second argument) be? Ask: what is the right answer for an empty list?',
  parts: [
    { q: 'The **product** of a list of numbers.', options: ['0', '1', 'empty', '(first lst)'], answer: 1, why: 'Starting from 0 would make every product 0. Multiplying by 1 changes nothing.' },
    { q: 'Are **all** the elements even?', options: ['true', 'false', '0', 'empty'], answer: 0, why: 'No element of an empty list breaks the rule, so the answer is ~true~. Starting from ~false~ with ~and~ could never become ~true~.' },
    { q: 'Is **any** element negative?', options: ['true', 'false', '0', 'empty'], answer: 1, why: 'An empty list has no negative element. ~false~ is the value that changes nothing in an ~or~.' },
    { q: 'The largest number in a non-empty list that could be all negative.', options: ['0', '1', 'empty', '(first lst)'], answer: 3, why: '0 would win against a list of negatives. The first element really is in the list, so ~(foldr max (first lst) (rest lst))~ is always right.' },
    { q: 'Join a list of lists into one list, using ~append~.', options: ['0', 'empty', '(list empty)', 'false'], answer: 1, why: 'Appending ~empty~ adds nothing. ~(list empty)~ would leave an extra empty list in the answer.' },
    { q: 'All the suffixes of a list, from the whole list down to ~empty~.', options: ['empty', '(list empty)', '0', 'lst'], answer: 1, why: 'An empty list has one suffix: itself. So the answer for ~empty~ is a list with one item in it, ~(list empty)~.' }
  ] });

choose({ id: 'af-r-holds', title: 'What does r hold?', group,
  text: 'These are about the **second** parameter of the function you give to a fold.',
  parts: [
    { q: 'In ~(foldr f base (list 5 2 8))~, when ~x~ is 2, what is ~r~?', options: ['The base', 'The answer for (list 8)', 'The answer for (list 5)', '(list 5 8)'], answer: 1, why: '~foldr~ has already dealt with everything to the **right** of 2. So ~r~ is the finished answer for ~(list 8)~.' },
    { q: 'In ~(foldl f base (list 5 2 8))~, when ~x~ is 8, what is ~acc~?', options: ['The base', 'The answer for (list 8)', 'The answer for (list 5 2)', 'The list (list 5 2)'], answer: 2, why: '~foldl~ has dealt with everything to the **left** of 8. It holds an answer, not the list itself, unless your answer is a list.' },
    { q: 'In ~(foldr f base (list 5 2 8))~, which element is ~x~ when ~r~ is the base?', options: ['5', '2', '8', 'None of them'], answer: 2, why: 'The base sits at the right-hand end, so the last element meets it first.' },
    { q: 'A ~foldr~ is counting the even numbers in a list. ~x~ is 4 and ~r~ is 3. What should the ~lambda~ produce?', options: ['1', '3', '4', '7'], answer: 2, why: 'There are 3 even numbers in the rest, and 4 is one more.' },
    { q: 'A ~foldr~ is finding the positions of the zeros in a list. The rest gives ~r~ = ~(list 0 2)~, and ~x~ is 7. What should the ~lambda~ produce?', options: ['(list 0 2)', '(list 1 2)', '(list 1 3)', '(list 0 1 3)'], answer: 2, why: 'Putting 7 on the front pushes **every** position along by one. 7 isn\'t a zero, so no 0 is added.' }
  ] });

choose({ id: 'af-same', title: 'Same answer or not?', group,
  text: 'Do the two expressions **always** give the same answer? ~lst~ is any list of numbers.',
  parts: [
    { q: '~(foldr + 0 (map sqr lst))~ and ~(foldr (lambda (x r) (+ (sqr x) r)) 0 lst)~', options: ['Always', 'Not always'], answer: 0, why: 'Changing each element first and changing it inside the fold are the same thing. A ~map~ inside a ~foldr~ can always be merged like this.' },
    { q: '~(map add1 (filter even? lst))~ and ~(filter even? (map add1 lst))~', options: ['Always', 'Not always'], answer: 1, why: 'For ~(list 2)~ the first gives ~(list 3)~ and the second gives ~empty~. The order matters when the ~map~ changes what the ~filter~ asks about.' },
    { q: '~(foldr - 0 lst)~ and ~(foldl - 0 lst)~', options: ['Always', 'Not always'], answer: 1, why: 'For ~(list 1 2)~: 1 − (2 − 0) = -1, but 2 − (1 − 0) = 1.' },
    { q: '~(foldl cons empty (foldl cons empty lst))~ and ~lst~', options: ['Always', 'Not always'], answer: 0, why: '~(foldl cons empty lst)~ reverses the list, and reversing twice gets you back.' },
    { q: '~(foldr max 0 lst)~ and ~(foldl max 0 lst)~', options: ['Always', 'Not always'], answer: 0, why: 'The largest number doesn\'t depend on the order you look in. (For a list of negatives they\'re both wrong, but in the same way.)' },
    { q: '~(foldl f b lst)~ and ~(foldr f b (reverse lst))~, for any ~f~ and ~b~', options: ['Always', 'Not always'], answer: 0, why: 'Going from the left is the same as turning the list round and going from the right.' }
  ] });

choose({ id: 'af-purpose', title: 'What does this code do?', group,
  text: 'Pick the best description of each function. Try it on a short list first.',
  parts: [
    { q: '```\n(define (m1 p? lst)\n  (foldr (lambda (x r) (cond [(p? x) (cons x r)]\n                             [else empty]))\n         empty lst))\n```', options: ['The elements where p? is true', 'The elements before the first one where p? is false', 'The elements after the last one where p? is false', 'Always empty'], answer: 1, why: 'A ~false~ throws away everything saved to the right of it. The last step is the first element, so what survives is the part before the **first** failure.' },
    { q: '```\n(define (m2 p? lst)\n  (foldl (lambda (x acc) (cond [(p? x) x] [else acc]))\n         false lst))\n```', options: ['The first element where p? is true', 'The last element where p? is true', 'Whether any element satisfies p?', 'How many satisfy p?'], answer: 1, why: 'Going left to right, each match replaces the one before, so the last one wins. With ~foldr~ it would be the first.' },
    { q: '```\n(define (m3 lst)\n  (foldr (lambda (x r)\n           (cons x (filter (lambda (y) (not (= x y))) r)))\n         empty lst))\n```', options: ['Sorts the list', 'Removes duplicates, keeping the first of each', 'Removes duplicates, keeping the last of each', 'Removes the first element everywhere'], answer: 1, why: 'Each ~x~ is kept and removed from everything after it, so the earliest copy survives.' },
    { q: '```\n(define (m4 lst)\n  (length (filter (lambda (x) (= x (foldr max (first lst) lst)))\n                  lst)))\n```', options: ['The largest element', 'The position of the largest element', 'How many times the largest element appears', 'How many elements are smaller than the largest'], answer: 2, why: 'It keeps the elements equal to the maximum, then counts them.' },
    { q: '```\n(define (m5 a b)\n  (foldr cons b a))\n```', options: ['Reverses a onto b', 'The same as (append a b)', 'Pairs up a and b', 'The same as (append b a)'], answer: 1, why: 'The base is ~b~, and each element of ~a~ is consed in front of it, in order.' }
  ] });

choose({ id: 'af-broken', title: 'What\'s wrong with it?', group,
  text: 'Each of these has one mistake. Find it.',
  parts: [
    { q: 'Adding up the second item of each record:\n```\n(foldr (lambda (total rec) (+ total (second rec))) 0 recs)\n```', options: ['The base should be empty', 'The parameters are the wrong way round', 'It should be foldl', 'second needs the whole list'], answer: 1, why: 'The **element** always comes first, in both folds: ~(lambda (rec total) …)~.' },
    { q: 'Are they all true?\n```\n(foldr and true lob)\n```', options: ['The base should be false', 'and can\'t be passed as a function', 'It should be foldl', 'Nothing is wrong'], answer: 1, why: '~and~, ~or~ and ~cond~ are special forms. Write ~(lambda (x r) (and x r))~.' },
    { q: 'Squaring every element:\n```\n(map (sqr x) lst)\n```', options: ['map needs a base', 'The list should come first', 'It calls sqr instead of passing it', 'It should be filter'], answer: 2, why: '~(sqr x)~ is a call, and there\'s no ~x~ here. Pass the function: ~(map sqr lst)~.' },
    { q: 'The largest element, where ~r~ should be a list with one number in it:\n```\n(foldr (lambda (x r) (cond [(> x (first r)) (list x)]\n                           [else r]))\n       empty lon)\n```', options: ['It takes first of an empty list', 'cons should be used, not list', 'The parameters are swapped', 'It should be foldl'], answer: 0, why: '~r~ starts as ~empty~, so the very first step crashes. If the ~lambda~ uses ~(first r)~, the base needs a first item.' },
    { q: 'The positions of the elements that aren\'t zero:\n```\n(foldr (lambda (x r) (cond [(zero? x) (map add1 r)]\n                           [else (cons 0 r)]))\n       empty lon)\n```', options: ['The base should be (list 0)', 'It crashes on an empty list', 'The second case forgets to move r along', 'It should add 1, not 0'], answer: 2, why: 'Whether or not ~x~ counts, it pushes the rest along by one: ~(cons 0 (map add1 r))~.' },
    { q: 'Every row of a table, reversed:\n```\n(map (lambda (row) reverse) table)\n```', options: ['It needs a foldr inside', 'The lambda produces a function, not a row', 'reverse can\'t be used in a lambda', 'Nothing is wrong'], answer: 1, why: 'The body is the function ~reverse~ itself, never applied. Write ~(reverse row)~, or just ~(map reverse table)~.' }
  ] });

choose({ id: 'af-cost', title: 'How long does it take?', group, lec: [8, 19],
  text: '~lst~ has n elements. Built-in ~length~, ~append~ and ~reverse~ are linear, and so is each abstract list function when its function takes constant time.',
  parts: [
    { q: '~(foldr + 0 (map sqr (filter even? lst)))~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 0, why: 'Three passes, one after another: n + n + n is still linear.' },
    { q: '~(filter (lambda (x) (= x (foldr max 0 lst))) lst)~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 1, why: 'The maximum is worked out again for every element. Put it in a ~local~ first and it\'s linear.' },
    { q: '~(foldl (lambda (x acc) (append acc (list x))) empty lst)~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 1, why: '~append~ walks along its **first** argument, and ~acc~ keeps getting longer: 0 + 1 + 2 + …' },
    { q: '~(foldr (lambda (x r) (append (list x x) r)) empty lst)~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 0, why: 'Here the first argument of ~append~ always has two elements, so each step is constant.' },
    { q: '~(build-list n (lambda (i) (build-list n (lambda (j) (* i j)))))~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 1, why: 'n rows of n cells.' },
    { q: '~(foldr (lambda (x r) (append r (map (lambda (s) (cons x s)) r))) (list empty) lst)~', options: ['O(n)', 'O(n²)', 'O(2ⁿ)'], answer: 2, why: 'The list in ~r~ doubles at every step. These are all the subsets, and there are 2ⁿ of them.' }
  ] });

add({ id: 'af-contract-count', kind: 'contract', title: 'Contract: count-if', group, lec: [17, 19],
  text: 'Give the most precise contract for `count-if` that still covers every use of it. Use `X` for a type that could be anything.',
  code: '(define (count-if p? lst)\n  (foldr (lambda (x r) (cond [(p? x) (add1 r)]\n                             [else r]))\n         0 lst))',
  fname: 'count-if', paramNames: ['p?', 'lst'], accept: ['(X -> Bool) (listof X) -> Nat'],
  notes: '`p?` answers a `cond` question about one element, so it is `(X -> Bool)`. The answer starts at 0 and only ever goes up by 1, so it is a Nat.' });

add({ id: 'af-contract-both', kind: 'contract', title: 'Contract: both', group, lec: [17, 19],
  text: 'Give the most precise contract for `both`. Use `X`, `Y` and `Z` for types that could be anything.',
  code: '(define (both f g lst)\n  (map (lambda (x) (list (f x) (g x))) lst))',
  fname: 'both', paramNames: ['f', 'g', 'lst'], accept: ['(X -> Y) (X -> Z) (listof X) -> (listof (list Y Z))'],
  notes: '`f` and `g` consume the same thing, an element of `lst`, but nothing says they produce the same type. Each element becomes a list of exactly two things, `(list Y Z)`.' });

add({ id: 'af-contract-fold', kind: 'contract', title: 'Contract: foldr itself', group, lec: [17, 19],
  text: 'This is `foldr`, written out. Give its most precise contract. Use `X` for the type of an element and `Y` for the type of the answer.',
  code: '(define (my-foldr f base lst)\n  (cond [(empty? lst) base]\n        [else (f (first lst) (my-foldr f base (rest lst)))]))',
  fname: 'my-foldr', paramNames: ['f', 'base', 'lst'], accept: ['(X Y -> Y) Y (listof X) -> Y'],
  notes: 'The function takes an element and an answer, in that order, and produces an answer. The base is an answer too. If you know this contract, you can work out what any `foldr` needs: base and result have the same type.' });

read({ id: 'af-read-nested', title: 'map and foldr on nested lists', group, lec: [15, 19],
  text: 'The recursion here goes through `map`, which applies the function to each child. Give the **final value** of each expression.',
  defs: "(define N '(1 (2 3) ((4))))\n\n(define (m1 nt)\n  (cond [(number? nt) 1]\n        [else (foldr + 0 (map m1 nt))]))\n\n(define (m2 nt)\n  (cond [(number? nt) (list nt)]\n        [else (foldr append empty (map m2 nt))]))\n\n(define (m3 nt)\n  (cond [(number? nt) 0]\n        [else (add1 (foldr max 0 (map m3 nt)))]))",
  parts: [{ expr: '(map m1 N)' }, { expr: '(m1 N)' }, { expr: '(map m2 N)' }, { expr: '(m2 N)' }, { expr: '(map m3 N)' }, { expr: '(m3 N)' }],
  notes: 'For each function, first work out the answer for every child, which is what `(map m1 N)` shows. Then combine them. `m1` counts the numbers, `m2` lists them in order, and `m3` is the depth.' });

read({ id: 'af-read-graph', title: 'Asking a graph questions', group, lec: [19, 20],
  text: 'Each entry of `g` is a node with its out-neighbours. Give the **final value** of each expression.',
  defs: "(define g '((A (B C)) (B (D)) (C (B D)) (D ())))\n\n(define (in? s los)\n  (cons? (filter (lambda (x) (symbol=? x s)) los)))",
  parts: [{ expr: '(map first g)' }, { expr: '(foldr + 0 (map (lambda (e) (length (second e))) g))' }, { expr: "(map first (filter (lambda (e) (in? 'B (second e))) g))" }, { expr: '(map first (filter (lambda (e) (empty? (second e))) g))' }, { expr: '(foldr append empty (map second g))' }, { expr: '(map (lambda (e)\n       (length (filter (lambda (s) (symbol=? s (first e)))\n                       (foldr append empty (map second g)))))\n     g)' }],
  notes: 'In order: the nodes, the number of edges, the in-neighbours of B, the nodes with no way out, the end of every edge, and the number of edges coming **into** each node. The last one counts how often each node appears in the fifth.' });

/* =====================================================================================
   2. build-list
   ===================================================================================== */
group = '2 build-list';

write({ id: 'bl-multiples', title: 'Multiples', group, mustCall: ['build-list'],
  text: 'Write ~multiples~, which consumes a Nat ~n~ and a number ~k~, and produces the first ~n~ multiples of ~k~, starting with ~k~ itself.',
  fns: [{ name: 'multiples', contract: 'Nat Num -> (listof Num)', alts: ['Nat Nat -> (listof Nat)', 'Nat Int -> (listof Int)'] }],
  ref: ';; Produce the first n multiples of k, starting with k.\n;; multiples: Nat Num -> (listof Num)\n(define (multiples n k)\n  (build-list n (lambda (i) (* k (add1 i)))))',
  tests: [t('(multiples 0 5)', 'none'), t('(multiples 4 5)', 'the first four', true), t('(multiples 1 7)', 'just one'), t('(multiples 3 -2)', 'negative', true), t('(multiples 3 0)', 'multiples of 0')],
  hint: 'Write the positions 0, 1, 2, 3 above the list 5, 10, 15, 20. What turns each position into its number?',
  notes: 'Position 0 has to give ~k~, so the formula is ~k~ times ~(add1 i)~, not ~k~ times ~i~.' });

write({ id: 'bl-countdown', title: 'Countdown', group, mustCall: ['build-list'],
  text: 'Write ~countdown~, which consumes a Nat ~n~ and produces the list from ~n~ down to 0.',
  fns: [{ name: 'countdown', contract: 'Nat -> (listof Nat)' }],
  ref: ';; Produce the list n, n - 1, …, 0.\n;; countdown: Nat -> (listof Nat)\n(define (countdown n)\n  (build-list (add1 n) (lambda (i) (- n i))))',
  tests: [t('(countdown 0)', 'zero', true), t('(countdown 1)', 'one'), t('(countdown 4)', 'four', true), t('(countdown 7)', 'longer')],
  hint: 'How many numbers are there from ~n~ down to 0? It isn\'t ~n~.',
  notes: 'From ~n~ down to 0 is ~n~ + 1 numbers. Forgetting the extra one is the commonest ~build-list~ mistake, so always try ~n~ = 0.' });

write({ id: 'bl-signs', title: 'Plus and minus', group, mustCall: ['build-list'],
  text: 'Write ~signs~, which consumes a Nat ~n~ and produces the first ~n~ numbers of the pattern 1, -2, 3, -4, 5, …',
  fns: [{ name: 'signs', contract: 'Nat -> (listof Int)' }],
  ref: ';; Produce the first n numbers of 1, -2, 3, -4, ….\n;; signs: Nat -> (listof Int)\n(define (signs n)\n  (build-list n (lambda (i)\n                  (cond [(even? i) (add1 i)]\n                        [else (- (add1 i))]))))',
  tests: [t('(signs 0)', 'none'), t('(signs 1)', 'one'), t('(signs 5)', 'five', true), t('(signs 2)', 'two')],
  hint: 'The number is ~(add1 i)~. Which positions are negative: the even ones or the odd ones?',
  notes: 'Position 0 holds 1, position 1 holds -2, and so on. So the **odd** positions are negative. ~(* (add1 i) (expt -1 i))~ does the same without a ~cond~.' });

write({ id: 'bl-factors', title: 'Factors', group, mustCall: ['filter', 'build-list'],
  text: 'Write ~factors~, which consumes a positive Nat ~n~ and produces every number from 1 to ~n~ that divides it exactly, in increasing order.',
  fns: [{ name: 'factors', contract: 'Nat -> (listof Nat)', requires: 'n > 0' }],
  ref: ';; Produce the numbers that divide n exactly, in increasing order.\n;; factors: Nat -> (listof Nat)\n;; Requires: n > 0\n(define (factors n)\n  (filter (lambda (d) (zero? (remainder n d)))\n          (build-list n add1)))',
  tests: [t('(factors 1)', 'one'), t('(factors 12)', 'twelve', true), t('(factors 7)', 'a prime', true), t('(factors 16)', 'a square'), t('(factors 30)', 'many')],
  hint: 'First make the list 1, 2, …, ~n~. Then keep the ones you want.',
  notes: 'This pair of moves is worth memorizing: ~build-list~ makes the candidates, and ~filter~ keeps the good ones. Start at 1, because ~(remainder n 0)~ is an error.' });

write({ id: 'bl-prime', title: 'Is it prime?', group, mustCall: ['build-list'],
  text: 'Write ~prime?~, which consumes a Nat and produces ~true~ if it is prime. A prime is at least 2 and is divisible only by 1 and itself.',
  fns: [{ name: 'prime?', contract: 'Nat -> Bool' }],
  ref: ';; Is n prime?\n;; prime?: Nat -> Bool\n(define (prime? n)\n  (= 2 (length (filter (lambda (d) (zero? (remainder n d)))\n                       (build-list n add1)))))',
  tests: [t('(prime? 0)', 'zero'), t('(prime? 1)', 'one', true), t('(prime? 2)', 'the smallest prime', true), t('(prime? 9)', 'an odd number that isn\'t', true), t('(prime? 13)', 'thirteen'), t('(prime? 25)', 'a square')],
  hint: 'How many factors does a prime have?',
  notes: 'A prime has exactly two factors, and that takes care of 0 and 1 with no special cases. You could also check that no number from 2 to ~n~ − 1 divides it, but then 0 and 1 need their own test.' });

write({ id: 'bl-times', title: 'Times table', group, mustCall: ['build-list'],
  text: 'Write ~times-table~, which consumes a Nat ~n~ and produces the ~n~ by ~n~ multiplication table for 1 to ~n~, as a list of rows.',
  fns: [{ name: 'times-table', contract: 'Nat -> (listof (listof Nat))' }],
  ref: ';; Produce the multiplication table for 1 to n.\n;; times-table: Nat -> (listof (listof Nat))\n(define (times-table n)\n  (build-list n (lambda (r)\n                  (build-list n (lambda (c)\n                                  (* (add1 r) (add1 c)))))))',
  tests: [t('(times-table 0)', 'nothing'), t('(times-table 1)', 'one by one'), t('(times-table 3)', 'three by three', true), t('(times-table 4)', 'four by four')],
  hint: 'A table is a list of rows, and each row is a list too. So use a ~build-list~ inside a ~build-list~.',
  notes: 'The outer function makes one row, and the inner one makes one cell. The inner ~lambda~ can see both ~r~ and ~c~.' });

write({ id: 'bl-identity', title: 'Identity matrix', group, mustCall: ['build-list'],
  text: 'Write ~identity-matrix~, which consumes a Nat ~n~ and produces an ~n~ by ~n~ table with 1s on the diagonal from the top left, and 0s everywhere else.',
  fns: [{ name: 'identity-matrix', contract: 'Nat -> (listof (listof Nat))', alts: ['Nat -> (listof (listof (anyof 0 1)))'] }],
  ref: ';; Produce the n by n identity matrix.\n;; identity-matrix: Nat -> (listof (listof Nat))\n(define (identity-matrix n)\n  (build-list n (lambda (r)\n                  (build-list n (lambda (c)\n                                  (cond [(= r c) 1]\n                                        [else 0]))))))',
  tests: [t('(identity-matrix 0)', 'nothing'), t('(identity-matrix 1)', 'one by one'), t('(identity-matrix 3)', 'three by three', true), t('(identity-matrix 4)', 'four by four')],
  hint: 'A cell is on the diagonal when its row number and column number are equal.',
  notes: 'Any picture in a grid works like this. Find a rule that turns a row and a column into a cell.' });

write({ id: 'bl-triangle', title: 'Number triangle', group, mustCall: ['build-list'],
  text: 'Write ~triangle~, which consumes a Nat ~n~ and produces ~n~ rows. The first row is ~(list 1)~, the second is ~(list 1 2)~, and so on.',
  fns: [{ name: 'triangle', contract: 'Nat -> (listof (listof Nat))' }],
  ref: ';; Produce n rows, where row k counts from 1 to k.\n;; triangle: Nat -> (listof (listof Nat))\n(define (triangle n)\n  (build-list n (lambda (r) (build-list (add1 r) add1))))',
  tests: [t('(triangle 0)', 'nothing'), t('(triangle 1)', 'one row'), t('(triangle 3)', 'three rows', true), t('(triangle 5)', 'five rows')],
  hint: 'The inner ~build-list~ doesn\'t have to use ~n~. Its length can depend on the row.',
  notes: 'Row 0 has one number, so the inner length is ~(add1 r)~. The numbers start at 1, so the inner function is ~add1~.' });

write({ id: 'bl-factorial', title: 'Factorial in one line', group, mustCall: ['build-list'],
  text: 'Write ~factorial~, which consumes a Nat ~n~ and produces 1 × 2 × … × ~n~. The factorial of 0 is 1.',
  fns: [{ name: 'factorial', contract: 'Nat -> Nat' }],
  ref: ';; Produce n factorial.\n;; factorial: Nat -> Nat\n(define (factorial n)\n  (foldr * 1 (build-list n add1)))',
  tests: [t('(factorial 0)', 'zero', true), t('(factorial 1)', 'one'), t('(factorial 5)', 'five', true), t('(factorial 10)', 'ten')],
  hint: 'Make the list of numbers to multiply, then fold it.',
  notes: 'This is how to turn recursion on a Nat into abstract functions: ~build-list~ makes the numbers the recursion would have counted through, and a fold combines them.' });

/* =====================================================================================
   3. map and filter
   ===================================================================================== */
group = '3 map and filter';

write({ id: 'mf-clamp', title: 'Keep it in range', group, mustCall: ['map'],
  text: 'Write ~clamp~, which consumes numbers ~lo~ and ~hi~ and a list of numbers. Numbers below ~lo~ become ~lo~, numbers above ~hi~ become ~hi~, and the rest stay the same.',
  fns: [{ name: 'clamp', contract: 'Num Num (listof Num) -> (listof Num)', requires: 'lo <= hi' }],
  ref: ';; Move each number in lon into the range from lo to hi.\n;; clamp: Num Num (listof Num) -> (listof Num)\n;; Requires: lo <= hi\n(define (clamp lo hi lon)\n  (map (lambda (x) (max lo (min hi x))) lon))',
  tests: [t('(clamp 0 10 empty)', 'empty list'), t('(clamp 0 10 (list -5 3 12))', 'one of each', true), t('(clamp 0 10 (list 0 10))', 'exactly on the limits'), t('(clamp 4 4 (list 1 4 9))', 'only one number allowed')],
  hint: 'The answer is as long as the list, so it\'s ~map~. What happens to a single number?',
  notes: 'The ~lambda~ can use ~lo~ and ~hi~ even though they aren\'t its parameters. That\'s why you write a ~lambda~ here and not a separate helper at the top level.' });

write({ id: 'mf-without', title: 'Leave it out', group, mustCall: ['filter'],
  text: 'Write ~without~, which consumes a symbol ~s~ and a list of symbols, and produces the list with every ~s~ removed.',
  fns: [{ name: 'without', contract: 'Sym (listof Sym) -> (listof Sym)' }],
  ref: ';; Remove every s from los.\n;; without: Sym (listof Sym) -> (listof Sym)\n(define (without s los)\n  (filter (lambda (x) (not (symbol=? x s))) los))',
  tests: [t("(without 'a empty)", 'empty list'), t("(without 'a (list 'a 'b 'a 'c))", 'two of them', true), t("(without 'z (list 'a 'b))", 'not there'), t("(without 'a (list 'a 'a))", 'nothing left')],
  hint: '~filter~ says what to **keep**.',
  notes: '~filter~ keeps the elements where the answer is ~true~, so to remove something you ask for ~not~. You\'ll use this one a lot, in sets, graphs and permutations.' });

write({ id: 'mf-replace', title: 'Find and replace', group, mustCall: ['map'],
  text: 'Write ~replace-all~, which consumes two symbols ~old~ and ~new~ and a list of symbols, and changes every ~old~ to ~new~.',
  fns: [{ name: 'replace-all', contract: 'Sym Sym (listof Sym) -> (listof Sym)' }],
  ref: ';; Change every old in los to new.\n;; replace-all: Sym Sym (listof Sym) -> (listof Sym)\n(define (replace-all old new los)\n  (map (lambda (s) (cond [(symbol=? s old) new]\n                         [else s]))\n       los))',
  tests: [t("(replace-all 'a 'b empty)", 'empty list'), t("(replace-all 'a 'x (list 'a 'b 'a))", 'two changes', true), t("(replace-all 'z 'x (list 'a 'b))", 'nothing to change'), t("(replace-all 'a 'b (list 'a 'b))", 'the new one is there already')],
  hint: 'The length doesn\'t change. What happens to a symbol that isn\'t ~old~?',
  notes: 'The shape "change some, leave the rest" is a ~map~ with a ~cond~ whose ~else~ gives back the element unchanged. ~filter~ would lose the others.' });

write({ id: 'mf-improved', title: 'Who improved?', group, mustCall: ['map', 'filter'],
  text: 'Write ~improved~, which consumes three lists of the same length: names, marks before, and marks after. It produces the names of the people whose mark went **up**, in order.',
  fns: [{ name: 'improved', contract: '(listof Sym) (listof Num) (listof Num) -> (listof Sym)', alts: ['(listof Sym) (listof Nat) (listof Nat) -> (listof Sym)'], requires: 'the lists have the same length' }],
  ref: ';; Produce the names whose mark in after is above their mark in before.\n;; improved: (listof Sym) (listof Num) (listof Num) -> (listof Sym)\n;; Requires: the lists have the same length\n(define (improved names before after)\n  (map first\n       (filter (lambda (row) (> (third row) (second row)))\n               (map list names before after))))',
  tests: [t('(improved empty empty empty)', 'nobody'), t("(improved (list 'ann 'bob 'cat) (list 60 70 80) (list 65 70 75))", 'one went up', true), t("(improved (list 'ann 'bob) (list 1 2) (list 3 4))", 'both went up'), t("(improved (list 'ann) (list 5) (list 5))", 'no change')],
  hint: '~filter~ only takes one list. First put the three lists together, so that each element has everything you need.',
  notes: 'Zip, filter, unzip. ~(map list names before after)~ makes rows, ~filter~ chooses rows, and ~(map first …)~ takes the names back out. Use this whenever the question is about two lists at once.' });

write({ id: 'mf-common', title: 'In both lists', group, mustCall: ['filter'],
  text: 'Write ~common~, which consumes two lists of symbols and produces the elements of the **first** that are also in the second, in order. ~member?~ isn\'t allowed on the exam, so don\'t use it here.',
  fns: [{ name: 'common', contract: '(listof Sym) (listof Sym) -> (listof Sym)' }],
  ref: ';; Keep the elements of a that are also in b.\n;; common: (listof Sym) (listof Sym) -> (listof Sym)\n(define (common a b)\n  (filter (lambda (x)\n            (cons? (filter (lambda (y) (symbol=? x y)) b)))\n          a))',
  tests: [t("(common empty (list 'a))", 'nothing in the first'), t("(common (list 'a) empty)", 'nothing in the second'), t("(common (list 'a 'b 'c 'd) (list 'd 'x 'b))", 'two in common', true), t("(common (list 'a 'b) (list 'c))", 'nothing in common'), t("(common (list 'a 'a) (list 'a))", 'a repeat in the first')],
  hint: 'For one ~x~ from the first list: ~filter~ the second list for things equal to ~x~. Is anything left?',
  notes: '~(cons? (filter … b))~ is how to ask "is it in there?" without recursion or ~member?~. Give the inner ~lambda~ a different parameter name, or it hides ~x~.' });

write({ id: 'mf-subset', title: 'Is it a subset?', group, mustCall: ['filter'],
  text: 'Write ~subset?~, which consumes two lists of symbols and produces ~true~ if **every** element of the first is also in the second.',
  fns: [{ name: 'subset?', contract: '(listof Sym) (listof Sym) -> Bool' }],
  ref: ';; Is every element of a also in b?\n;; subset?: (listof Sym) (listof Sym) -> Bool\n(define (subset? a b)\n  (empty? (filter (lambda (x)\n                    (empty? (filter (lambda (y) (symbol=? x y)) b)))\n                  a)))',
  tests: [t("(subset? empty (list 'a))", 'the empty set', true), t('(subset? empty empty)', 'both empty'), t("(subset? (list 'a 'b) (list 'b 'c 'a))", 'yes', true), t("(subset? (list 'a 'z) (list 'b 'c 'a))", 'one missing', true), t("(subset? (list 'a) empty)", 'nothing to be in')],
  hint: '"Every" is the same as "no counterexample". Filter for the elements that are **missing**.',
  notes: 'For "every", keep the ones that break the rule and check that the list is ~empty~. For "some", keep the ones that fit and check ~cons?~.' });

write({ id: 'mf-lookup', title: 'Look it up', group, lec: [12, 19], mustCall: ['filter'],
  text: 'A dictionary is a list of ~(list key value)~ pairs with no repeated keys. Write ~lookup~, which consumes a symbol and a dictionary and produces the value for that key, or ~false~ if it isn\'t there.',
  fns: [{ name: 'lookup', contract: 'Sym (listof (list Sym Num)) -> (anyof Num false)', alts: ['Sym (listof (list Sym Any)) -> (anyof Any false)', 'Sym (listof (list Sym Nat)) -> (anyof Nat false)', 'Sym (listof (list Sym X)) -> (anyof X false)', 'Sym (listof (list Sym Num)) -> (anyof Num Bool)'] }],
  ref: ';; Produce the value for key in dict, or false.\n;; lookup: Sym (listof (list Sym Num)) -> (anyof Num false)\n(define (lookup key dict)\n  (local [(define found\n            (filter (lambda (pair) (symbol=? key (first pair))) dict))]\n    (cond [(empty? found) false]\n          [else (second (first found))])))',
  tests: [t("(lookup 'a empty)", 'empty dictionary'), t("(lookup 'b (list (list 'a 1) (list 'b 2)))", 'there', true), t("(lookup 'z (list (list 'a 1) (list 'b 2)))", 'not there', true), t("(lookup 'a (list (list 'a 0)))", 'a value of 0')],
  hint: 'Filter the pairs for the key. You get a list with one pair in it, or an empty list.',
  notes: 'Put the filtered list in a ~local~ so you can test it and use it. ~foldr~ works too, with ~false~ as the base: ~(lambda (pair r) (cond [(symbol=? key (first pair)) (second pair)] [else r]))~.' });

/* =====================================================================================
   4. foldr
   ===================================================================================== */
group = '4 foldr';

write({ id: 'fr-between', title: 'Count in a range', group, mustCall: ['foldr'],
  text: 'Write ~count-between~, which consumes numbers ~lo~ and ~hi~ and a list of numbers, and produces how many are from ~lo~ to ~hi~, including both. Use one ~foldr~, without ~filter~.',
  bans: ['filter'],
  fns: [{ name: 'count-between', contract: 'Num Num (listof Num) -> Nat' }],
  ref: ';; Count the numbers in lon from lo to hi.\n;; count-between: Num Num (listof Num) -> Nat\n(define (count-between lo hi lon)\n  (foldr (lambda (x r)\n           (cond [(<= lo x hi) (add1 r)]\n                 [else r]))\n         0 lon))',
  tests: [t('(count-between 1 5 empty)', 'empty list'), t('(count-between 1 5 (list 0 1 3 5 6))', 'both ends count', true), t('(count-between 1 5 (list 9 -2))', 'none'), t('(count-between 2 2 (list 2 2 3))', 'one number wide')],
  hint: '~r~ is the count for the rest of the list. If ~x~ is in range, what\'s the new count?',
  notes: 'The shape of every counting fold: base 0, ~(add1 r)~ for a match, and plain ~r~ for anything else. ~(<= lo x hi)~ checks both ends at once.' });

write({ id: 'fr-stutter', title: 'Say it twice', group, mustCall: ['foldr'],
  text: 'Write ~stutter~, which consumes a list and produces a list with every element repeated twice in a row.',
  fns: [{ name: 'stutter', contract: '(listof X) -> (listof X)', alts: ['(listof Any) -> (listof Any)'] }],
  ref: ';; Repeat each element of lst twice in a row.\n;; stutter: (listof X) -> (listof X)\n(define (stutter lst)\n  (foldr (lambda (x r) (cons x (cons x r))) empty lst))',
  tests: [t('(stutter empty)', 'empty list'), t("(stutter (list 'a 'b))", 'two symbols', true), t('(stutter (list 1))', 'one element'), t('(stutter (list 1 1 2))', 'repeats already')],
  hint: 'The answer is longer than the list, so ~map~ can\'t do it. Cons twice.',
  notes: '~map~ always gives one result for each element. When each element turns into none, or several, use ~foldr~.' });

write({ id: 'fr-join', title: 'Commas in between', group, lec: [12, 19],
  text: 'Write ~join-with~, which consumes a separator string and a list of strings, and joins them into one string with the separator **between** them, but not at the end.',
  fns: [{ name: 'join-with', contract: 'Str (listof Str) -> Str' }],
  ref: ';; Join the strings in los, with sep between them.\n;; join-with: Str (listof Str) -> Str\n(define (join-with sep los)\n  (cond [(empty? los) ""]\n        [else (foldl (lambda (s acc) (string-append acc sep s))\n                     (first los) (rest los))]))',
  tests: [t('(join-with ", " empty)', 'no strings'), t('(join-with ", " (list "a"))', 'one string', true), t('(join-with ", " (list "a" "b" "c"))', 'three strings', true), t('(join-with "-" (list "" "x"))', 'an empty string'), t('(join-with "" (list "a" "b"))', 'an empty separator')],
  hint: 'Handle the first string separately. Then every **other** string has a separator in front of it.',
  notes: 'There\'s one less separator than there are strings, so start from ~(first los)~ and fold over ~(rest los)~. Asking whether ~r~ is ~""~ doesn\'t work, because ~""~ could be one of the strings. With ~foldr~: put ~(foldr (lambda (s r) (string-append sep s r)) "" (rest los))~ after the first string.' });

write({ id: 'fr-partition', title: 'Two piles', group, mustCall: ['foldr'],
  text: 'Write ~split-by~, which consumes a predicate and a list, and produces a list of two lists: the elements where the predicate is ~true~, then the others. Keep the original order. Go through the list only once.',
  bans: ['filter'],
  fns: [{ name: 'split-by', contract: '(X -> Bool) (listof X) -> (list (listof X) (listof X))' }],
  ref: ';; Split lst into the elements where p? is true, and the rest.\n;; split-by: (X -> Bool) (listof X) -> (list (listof X) (listof X))\n(define (split-by p? lst)\n  (foldr (lambda (x r)\n           (cond [(p? x) (list (cons x (first r)) (second r))]\n                 [else (list (first r) (cons x (second r)))]))\n         (list empty empty) lst))',
  tests: [t('(split-by even? empty)', 'empty list', true), t('(split-by even? (list 1 2 3 4 6))', 'some of each', true), t('(split-by even? (list 2 4))', 'all true'), t('(split-by even? (list 1 3))', 'all false')],
  hint: 'What should the answer be for an empty list? It\'s not ~empty~.',
  notes: 'When you need two answers from one pass, make ~r~ a list of both. The base has the same shape as every other answer, so ~(first r)~ and ~(second r)~ are always safe.' });

write({ id: 'fr-take-while', title: 'Stop at the first no', group, mustCall: ['foldr'],
  text: 'Write ~take-while~, which consumes a predicate and a list, and produces the elements from the start of the list up to, but not including, the first one where the predicate is ~false~.',
  fns: [{ name: 'take-while', contract: '(X -> Bool) (listof X) -> (listof X)' }],
  ref: ';; Produce the elements of lst before the first one where p? is false.\n;; take-while: (X -> Bool) (listof X) -> (listof X)\n(define (take-while p? lst)\n  (foldr (lambda (x r) (cond [(p? x) (cons x r)]\n                             [else empty]))\n         empty lst))',
  tests: [t('(take-while even? empty)', 'empty list'), t('(take-while even? (list 2 4 5 6))', 'stops in the middle', true), t('(take-while even? (list 1 2))', 'stops straight away', true), t('(take-while even? (list 2 4))', 'never stops'), t('(take-while even? (list 2 3 4 5 6))', 'two failures')],
  hint: 'Going from the right, if ~x~ fails, what should happen to everything saved so far?',
  notes: 'This looks like it needs to stop early, but ~foldr~ can do it by **throwing away** ~r~. The first failure is the last one ~foldr~ reaches, so it has the final say.' });

write({ id: 'fr-suffixes', title: 'All the suffixes', group, mustCall: ['foldr'],
  text: 'Write ~suffixes~, which consumes a list and produces all of its suffixes, from the whole list down to ~empty~.',
  fns: [{ name: 'suffixes', contract: '(listof X) -> (listof (listof X))' }],
  ref: ';; Produce the suffixes of lst, longest first.\n;; suffixes: (listof X) -> (listof (listof X))\n(define (suffixes lst)\n  (foldr (lambda (x r) (cons (cons x (first r)) r))\n         (list empty) lst))',
  tests: [t('(suffixes empty)', 'empty list', true), t("(suffixes (list 'a 'b 'c))", 'three elements', true), t('(suffixes (list 1))', 'one element')],
  hint: 'If ~r~ is ~((b c) (c) ())~ and ~x~ is ~a~, you need to add ~(a b c)~. Where can you get ~(b c)~ from?',
  notes: 'The longest suffix so far is always ~(first r)~. That works because the base is ~(list empty)~, a list with one suffix in it, and never ~empty~.' });

write({ id: 'fr-expand', title: 'Unpack the counts', group, mustCall: ['foldr'],
  text: 'Write ~expand~, which consumes a list of ~(list symbol count)~ pairs and produces the list they describe, with each symbol repeated that many times.',
  fns: [{ name: 'expand', contract: '(listof (list Sym Nat)) -> (listof Sym)' }],
  ref: ';; Repeat each symbol in pairs as many times as its count says.\n;; expand: (listof (list Sym Nat)) -> (listof Sym)\n(define (expand pairs)\n  (foldr (lambda (p r)\n           (append (build-list (second p) (lambda (i) (first p))) r))\n         empty pairs))',
  tests: [t('(expand empty)', 'nothing'), t("(expand (list (list 'a 3) (list 'b 1) (list 'a 2)))", 'three pairs', true), t("(expand (list (list 'a 0) (list 'b 2)))", 'a count of 0', true), t("(expand (list (list 'z 1)))", 'one pair')],
  hint: 'How do you make a list with the same symbol ~n~ times? ~build-list~ can ignore the position.',
  notes: '~(build-list n (lambda (i) s))~ makes ~n~ copies of ~s~. Then ~append~ the copies in front of ~r~. "Each element becomes a list, join them all" is always ~append~ in a ~foldr~.' });

write({ id: 'fr-compress', title: 'Pack the counts', group, mustCall: ['foldr'],
  text: 'Write ~compress~, which does the opposite of ~expand~: it consumes a list of symbols and produces a ~(list symbol count)~ pair for each **run** of the same symbol.',
  fns: [{ name: 'compress', contract: '(listof Sym) -> (listof (list Sym Nat))' }],
  ref: ';; Produce a symbol and its count for each run in los.\n;; compress: (listof Sym) -> (listof (list Sym Nat))\n(define (compress los)\n  (foldr (lambda (x r)\n           (cond [(and (cons? r) (symbol=? x (first (first r))))\n                  (cons (list x (add1 (second (first r)))) (rest r))]\n                 [else (cons (list x 1) r)]))\n         empty los))',
  tests: [t('(compress empty)', 'empty list'), t("(compress (list 'a 'a 'b 'a))", 'the same symbol in two runs', true), t("(compress (list 'a))", 'one symbol'), t("(compress (list 'b 'b 'b))", 'one run'), t("(compress (list 'a 'b 'c))", 'all different')],
  hint: 'Compare ~x~ with the first **run** in ~r~. Is it the same symbol? What if there are no runs yet?',
  notes: 'The symbol of the next run is ~(first (first r))~. Check ~(cons? r)~ first, because ~r~ is ~empty~ for the last element. This is a fold where the last element really does need different treatment.' });

write({ id: 'fr-longest', title: 'The longest word', group, lec: [12, 19], mustCall: [],
  text: 'Write ~longest-word~, which consumes a list of strings and produces the longest one. If there\'s a tie, produce the **first** of them. For an empty list, produce ~""~.',
  fns: [{ name: 'longest-word', contract: '(listof Str) -> Str' }],
  ref: ';; Produce the longest string in los, or the first one in a tie.\n;; longest-word: (listof Str) -> Str\n(define (longest-word los)\n  (local [;; len: Str -> Nat\n          (define (len s) (length (string->list s)))]\n    (foldr (lambda (s best)\n             (cond [(>= (len s) (len best)) s]\n                   [else best]))\n           "" los)))',
  tests: [t('(longest-word empty)', 'empty list', true), t('(longest-word (list "to" "bee" "or"))', 'in the middle', true), t('(longest-word (list "cat" "dog" "ox"))', 'a tie', true), t('(longest-word (list "a" "bb" "cc"))', 'a tie at the end'), t('(longest-word (list ""))', 'only an empty string')],
  hint: '~foldr~ sees the first word **last**. So in a tie, should the new word win or lose?',
  notes: 'In a ~foldr~, use ~>=~ to keep the first of a tie and ~>~ to keep the last. In a ~foldl~ it\'s the other way round. The exam likes ties, so test one.' });

/* =====================================================================================
   5. foldl
   ===================================================================================== */
group = '5 foldl and accumulators';

write({ id: 'fl-running', title: 'Running totals', group, lec: [10, 19], mustCall: ['foldl'],
  text: 'Write ~running-totals~, which consumes a list of numbers and produces the total so far at each position. Use ~foldl~, and keep it linear.',
  fns: [{ name: 'running-totals', contract: '(listof Num) -> (listof Num)' }],
  ref: ';; Produce the running totals of lon.\n;; running-totals: (listof Num) -> (listof Num)\n(define (running-totals lon)\n  (rest (reverse (foldl (lambda (x acc) (cons (+ x (first acc)) acc))\n                        (list 0) lon))))',
  tests: [t('(running-totals empty)', 'empty list'), t('(running-totals (list 1 2 3 4))', 'four numbers', true), t('(running-totals (list 5))', 'one number'), t('(running-totals (list 3 -3 2))', 'back to zero')],
  hint: 'Keep the totals in ~acc~ with the newest at the front. Start from ~(list 0)~ so there\'s always a newest one.',
  notes: 'The list comes out backwards, so ~reverse~ it, and drop the 0 you started with. This is the same trick as using the front of ~acc~ as a counter.' });

write({ id: 'fl-balance', title: 'No overdraft', group, lec: [10, 19], mustCall: ['foldl'],
  text: 'Write ~final-balance~, which consumes a starting balance and a list of changes in order: positive for deposits and negative for withdrawals. A withdrawal that would take the balance **below 0** is skipped. Produce the balance at the end.',
  fns: [{ name: 'final-balance', contract: 'Num (listof Num) -> Num', alts: ['Nat (listof Int) -> Nat', 'Nat (listof Num) -> Num', 'Int (listof Int) -> Int'] }],
  ref: ';; Apply the changes to start, skipping any that would go below 0.\n;; final-balance: Num (listof Num) -> Num\n(define (final-balance start changes)\n  (foldl (lambda (c balance)\n           (cond [(< (+ balance c) 0) balance]\n                 [else (+ balance c)]))\n         start changes))',
  tests: [t('(final-balance 10 empty)', 'no changes'), t('(final-balance 10 (list -15 20 -5))', 'the first is skipped', true), t('(final-balance 10 (list -10))', 'exactly to zero', true), t('(final-balance 0 (list -1 -1 3 -2))', 'two are skipped'), t('(final-balance 5 (list -3 -3 1))', 'one is skipped')],
  hint: 'Whether you can afford a withdrawal depends on everything **before** it. Which fold is that?',
  notes: 'The order matters and each step needs what came before, so it has to be ~foldl~. With ~foldr~ you\'d apply the last change first.' });

write({ id: 'fl-last', title: 'The last match', group, mustCall: ['foldl'],
  text: 'Write ~last-match~, which consumes a predicate and a list, and produces the **last** element where the predicate is ~true~, or ~false~ if there isn\'t one. Use ~foldl~ once.',
  fns: [{ name: 'last-match', contract: '(X -> Bool) (listof X) -> (anyof X false)', alts: ['(X -> Bool) (listof X) -> (anyof X Bool)'] }],
  ref: ';; Produce the last element of lst where p? is true, or false.\n;; last-match: (X -> Bool) (listof X) -> (anyof X false)\n(define (last-match p? lst)\n  (foldl (lambda (x acc) (cond [(p? x) x]\n                               [else acc]))\n         false lst))',
  tests: [t('(last-match even? empty)', 'empty list'), t('(last-match even? (list 2 4 5))', 'two matches', true), t('(last-match even? (list 1 3))', 'no match', true), t('(last-match even? (list 1 6))', 'at the end')],
  hint: 'Each new match replaces the old one.',
  notes: 'Change ~foldl~ to ~foldr~ and you get the **first** match. The last thing a fold looks at always has the final say.' });

write({ id: 'fl-max-count', title: 'The best, and how often', group, lec: [10, 19], mustCall: ['foldl'],
  text: 'Write ~max-count~, which consumes a **non-empty** list of numbers and produces a list of two things: the largest number, and how many times it appears. Use one ~foldl~.',
  fns: [{ name: 'max-count', contract: '(listof Num) -> (list Num Nat)', requires: 'lon is non-empty' }],
  ref: ';; Produce the largest number in lon and how often it appears.\n;; max-count: (listof Num) -> (list Num Nat)\n;; Requires: lon is non-empty\n(define (max-count lon)\n  (foldl (lambda (x acc)\n           (cond [(> x (first acc)) (list x 1)]\n                 [(= x (first acc)) (list x (add1 (second acc)))]\n                 [else acc]))\n         (list (first lon) 0) lon))',
  tests: [t('(max-count (list 3))', 'one number'), t('(max-count (list 2 5 5 1 5))', 'three times', true), t('(max-count (list 1 2 3))', 'increasing'), t('(max-count (list -4 -4 -9))', 'negative numbers', true), t('(max-count (list 5 5 6))', 'the count starts again')],
  hint: 'There are three cases: a new best, the same as the best, or smaller.',
  notes: 'Start from ~(list (first lon) 0)~ and go over the whole list, so the first element counts itself. Starting from ~(list 0 0)~ fails for a list of negatives.' });

write({ id: 'fl-brackets', title: 'Do the brackets match?', group, lec: [10, 12, 19], mustCall: ['foldl'],
  text: 'Write ~balanced?~, which consumes a string of ~(~ and ~)~ characters and produces ~true~ if every bracket is matched. ~"(())()"~ is balanced. ~")("~ isn\'t, even though it has one of each.',
  fns: [{ name: 'balanced?', contract: 'Str -> Bool' }],
  ref: ';; Is every bracket in s matched?\n;; balanced?: Str -> Bool\n(define (balanced? s)\n  (local [;; depth is how many are open, or -1 once something has gone wrong\n          (define depth\n            (foldl (lambda (c depth)\n                     (cond [(< depth 0) depth]\n                           [(char=? c #\\() (add1 depth)]\n                           [else (sub1 depth)]))\n                   0 (string->list s)))]\n    (zero? depth)))',
  tests: [t('(balanced? "")', 'the empty string'), t('(balanced? "(())()")', 'balanced', true), t('(balanced? ")(")', 'closed before it opens', true), t('(balanced? "(()")', 'one left open', true), t('(balanced? "())")', 'one too many'), t('(balanced? "())(")', 'goes wrong in the middle')],
  hint: 'Keep count of how many are open. When does it go wrong straight away? Once it has, it must stay wrong.',
  notes: 'The trick is the first case: once the depth is below 0, leave it there, so nothing later can repair it. This is how a fold "stops early": it can\'t stop, but it can stop changing.' });

write({ id: 'fl-poly', title: 'Evaluate a polynomial', group, lec: [10, 19], mustCall: ['foldl'],
  text: 'A polynomial is a list of its coefficients, **highest power first**: ~(list 2 0 5)~ means 2x² + 0x + 5. Write ~poly-value~, which consumes a polynomial and a number ~x~ and produces its value. Use one ~foldl~, without ~expt~.',
  bans: ['expt'],
  fns: [{ name: 'poly-value', contract: '(listof Num) Num -> Num' }],
  ref: ';; Evaluate the polynomial coeffs (highest power first) at x.\n;; poly-value: (listof Num) Num -> Num\n(define (poly-value coeffs x)\n  (foldl (lambda (c acc) (+ c (* x acc))) 0 coeffs))',
  tests: [t('(poly-value empty 3)', 'no coefficients'), t('(poly-value (list 7) 3)', 'a constant'), t('(poly-value (list 2 0 5) 3)', 'a quadratic', true), t('(poly-value (list 1 2 3) 10)', 'at 10', true), t('(poly-value (list 1 -1) 1)', 'zero')],
  hint: 'Try it with ~x~ = 10 and ~(list 1 2 3)~, which should give 123. How do you read a number one digit at a time?',
  notes: 'Multiply what you have by ~x~, then add the next coefficient. Reading digits from the left is the same thing with ~x~ = 10.' });

write({ id: 'fl-fib', title: 'Do it n times', group, lec: [10, 19],
  text: 'The Fibonacci numbers are 0, 1, 1, 2, 3, 5, 8, …: each is the sum of the two before it. Write ~fib~, which consumes a Nat ~n~ and produces the one at position ~n~, where position 0 holds 0. No recursion, and keep it linear.',
  fns: [{ name: 'fib', contract: 'Nat -> Nat' }],
  ref: ';; Produce the Fibonacci number at position n.\n;; fib: Nat -> Nat\n(define (fib n)\n  (first (foldl (lambda (i acc)\n                  (list (second acc) (+ (first acc) (second acc))))\n                (list 0 1)\n                (build-list n (lambda (i) i)))))',
  tests: [t('(fib 0)', 'position 0', true), t('(fib 1)', 'position 1'), t('(fib 2)', 'position 2'), t('(fib 7)', 'position 7', true), t('(fib 30)', 'further along')],
  hint: 'Keep two neighbouring Fibonacci numbers in ~acc~. One step turns ~(list a b)~ into what?',
  notes: 'To do something ~n~ times, fold over any list with ~n~ elements and ignore the elements. The accumulator holds whatever one step needs, which here is the last two numbers.' });

/* =====================================================================================
   6. sort, strings and positions
   ===================================================================================== */
group = '6 sort, strings and positions';

write({ id: 'so-leaderboard', title: 'Leaderboard', group, lec: [18, 19], mustCall: ['sort'],
  text: 'Each result is a ~(list name points time)~. Write ~leaderboard~, which consumes a list of results and produces the **names** in order: most points first, and the **lowest** time first when points are equal.',
  fns: [{ name: 'leaderboard', contract: '(listof (list Sym Nat Nat)) -> (listof Sym)', alts: ['(listof (list Sym Num Num)) -> (listof Sym)'] }],
  ref: ';; Produce the names in results, best first.\n;; leaderboard: (listof (list Sym Nat Nat)) -> (listof Sym)\n(define (leaderboard results)\n  (map first\n       (sort results\n             (lambda (a b)\n               (or (> (second a) (second b))\n                   (and (= (second a) (second b))\n                        (< (third a) (third b))))))))',
  tests: [t('(leaderboard empty)', 'nobody'), t("(leaderboard (list (list 'ann 5 30) (list 'bob 9 50) (list 'cat 5 20)))", 'a tie on points', true), t("(leaderboard (list (list 'ann 1 1)))", 'one person'), t("(leaderboard (list (list 'a 3 9) (list 'b 3 8) (list 'c 3 7)))", 'all the same points'), t("(leaderboard (list (list 'a 1 5) (list 'b 2 9)))", 'points matter more than time')],
  hint: 'The comparison asks: should ~a~ come before ~b~? There are two ways that can be ~true~.',
  notes: 'For two sort keys: better on the first, **or** equal on the first **and** better on the second. Leaving out the ~=~ part is the usual mistake. Sort the whole records, then ~map~ the names out at the end.' });

write({ id: 'so-anagram', title: 'Anagrams', group, lec: [12, 18, 19], mustCall: ['sort'],
  text: 'Write ~anagrams?~, which consumes two strings and produces ~true~ if they use exactly the same characters, the same number of times.',
  fns: [{ name: 'anagrams?', contract: 'Str Str -> Bool' }],
  ref: ';; Do a and b use the same characters?\n;; anagrams?: Str Str -> Bool\n(define (anagrams? a b)\n  (local [;; tidy: Str -> Str\n          (define (tidy s) (list->string (sort (string->list s) char<?)))]\n    (string=? (tidy a) (tidy b))))',
  tests: [t('(anagrams? "" "")', 'both empty'), t('(anagrams? "listen" "silent")', 'yes', true), t('(anagrams? "aab" "abb")', 'same letters, different counts', true), t('(anagrams? "ab" "abc")', 'different lengths'), t('(anagrams? "a" "A")', 'capital letters are different')],
  hint: 'What happens if you put the letters of each word in alphabetical order?',
  notes: 'Sorting puts things with the same contents into the same form, so you can just compare them. You can\'t use ~equal?~ on the lists, but turning them back into strings lets you use ~string=?~.' });

write({ id: 'so-vowels', title: 'Count the vowels', group, lec: [12, 19],
  text: 'Write ~count-vowels~, which consumes a string and produces how many of its characters are one of ~a~, ~e~, ~i~, ~o~ or ~u~.',
  fns: [{ name: 'count-vowels', contract: 'Str -> Nat' }],
  ref: ';; Count the vowels in s.\n;; count-vowels: Str -> Nat\n(define (count-vowels s)\n  (length (filter (lambda (c)\n                    (cons? (filter (lambda (v) (char=? c v))\n                                   (string->list "aeiou"))))\n                  (string->list s))))',
  tests: [t('(count-vowels "")', 'empty string'), t('(count-vowels "banana")', 'three', true), t('(count-vowels "rhythm")', 'none'), t('(count-vowels "aeiou")', 'all of them'), t('(count-vowels "AbE")', 'capitals don\'t count')],
  hint: 'A string isn\'t a list. Convert it first.',
  notes: 'For strings: ~string->list~ first, work on the characters, and ~list->string~ at the end if you need a string back. A list of allowed characters is shorter than five ~char=?~ tests.' });

write({ id: 'so-nth', title: 'The element at position n', group, lec: [9, 19],
  text: 'Write ~element-at~, which consumes a Nat ~n~ and a list, and produces the element at position ~n~, counting from 0. No recursion.',
  fns: [{ name: 'element-at', contract: 'Nat (listof X) -> X', alts: ['Nat (listof Any) -> Any'], requires: 'n < (length lst)' }],
  ref: ';; Produce the element of lst at position n.\n;; element-at: Nat (listof X) -> X\n;; Requires: n < (length lst)\n(define (element-at n lst)\n  (first (foldl (lambda (i acc) (rest acc))\n                lst\n                (build-list n (lambda (i) i)))))',
  tests: [t("(element-at 0 (list 'a 'b 'c))", 'the first', true), t("(element-at 2 (list 'a 'b 'c))", 'the last', true), t('(element-at 1 (list 5 6 7))', 'the middle'), t('(element-at 0 (list 9))', 'the only one')],
  hint: 'Either take ~rest~ ~n~ times, or pair each element with its position and filter.',
  notes: 'Two ways. Do ~rest~ ~n~ times with a fold, then take ~first~. Or zip with the positions: ~(second (first (filter (lambda (p) (= n (first p))) (map list (build-list (length lst) (lambda (i) i)) lst))))~.' });

write({ id: 'so-every-other', title: 'Every other element', group,
  text: 'Write ~every-other~, which consumes a list and produces the elements at positions 0, 2, 4, ….',
  fns: [{ name: 'every-other', contract: '(listof X) -> (listof X)', alts: ['(listof Any) -> (listof Any)'] }],
  ref: ';; Produce the elements of lst at even positions.\n;; every-other: (listof X) -> (listof X)\n(define (every-other lst)\n  (map second\n       (filter (lambda (p) (even? (first p)))\n               (map list (build-list (length lst) (lambda (i) i)) lst))))',
  tests: [t('(every-other empty)', 'empty list'), t("(every-other (list 'a 'b 'c 'd 'e))", 'odd length', true), t('(every-other (list 1 2))', 'even length'), t('(every-other (list 1))', 'one element')],
  hint: '~filter~ can\'t see positions. Put the position next to each element first.',
  notes: 'Zip with the positions, ~filter~ on the position, then ~map second~ to get the elements back. This works for any question about positions.' });

write({ id: 'so-differences', title: 'From one to the next', group,
  text: 'Write ~differences~, which consumes a **non-empty** list of numbers and produces how much it goes up at each step: the second minus the first, the third minus the second, and so on.',
  fns: [{ name: 'differences', contract: '(listof Num) -> (listof Num)', requires: 'lon is non-empty' }],
  ref: ';; Produce each number in lon minus the one before it.\n;; differences: (listof Num) -> (listof Num)\n;; Requires: lon is non-empty\n(define (differences lon)\n  (map - (rest lon) (reverse (rest (reverse lon)))))',
  tests: [t('(differences (list 4))', 'one number'), t('(differences (list 1 4 9 16))', 'squares', true), t('(differences (list 5 2 2))', 'down and level', true), t('(differences (list 0 10))', 'two numbers')],
  hint: 'Line up the list without its first element against the list without its last. Then subtract.',
  notes: 'The two lists given to ~map~ must be the same length, so drop one from each end. ~(reverse (rest (reverse lon)))~ is everything but the last.' });

write({ id: 'so-increasing', title: 'Is it going up?', group,
  text: 'Write ~increasing?~, which consumes a list of numbers and produces ~true~ if each one is **greater** than the one before. An empty list and a list of one number are increasing.',
  fns: [{ name: 'increasing?', contract: '(listof Num) -> Bool' }],
  ref: ';; Is each number in lon greater than the one before it?\n;; increasing?: (listof Num) -> Bool\n(define (increasing? lon)\n  (first (foldr (lambda (x r)\n                  (list (and (first r)\n                             (or (empty? (second r))\n                                 (< x (first (second r)))))\n                        (cons x (second r))))\n                (list true empty) lon)))',
  tests: [t('(increasing? empty)', 'empty list', true), t('(increasing? (list 3))', 'one number'), t('(increasing? (list 1 4 9))', 'yes', true), t('(increasing? (list 1 4 4))', 'two the same', true), t('(increasing? (list 5 1 2 3))', 'wrong at the start'), t('(increasing? (list 1 2 0))', 'wrong at the end')],
  hint: 'Either carry two things, the answer so far and the next number, or line the list up against its own ~rest~.',
  notes: 'The model answer keeps ~(list ok? rest-of-list)~. Another way is to check for empty first, then count the steps that don\'t go up: ~(empty? (filter (lambda (d) (<= d 0)) (differences lon)))~. A binary search tree is in order exactly when its labels, read left to right, are increasing.' });

write({ id: 'so-top', title: 'The top n', group, lec: [18, 19], mustCall: ['sort'],
  text: 'Write ~top~, which consumes a Nat ~n~ and a list of numbers, and produces the ~n~ largest, biggest first. If there are fewer than ~n~, produce them all.',
  fns: [{ name: 'top', contract: 'Nat (listof Num) -> (listof Num)' }],
  ref: ';; Produce the n largest numbers in lon, biggest first.\n;; top: Nat (listof Num) -> (listof Num)\n(define (top n lon)\n  (map second\n       (filter (lambda (p) (< (first p) n))\n               (map list\n                    (build-list (length lon) (lambda (i) i))\n                    (sort lon >)))))',
  tests: [t('(top 2 empty)', 'empty list'), t('(top 2 (list 3 9 4 7))', 'two of four', true), t('(top 0 (list 1 2))', 'none'), t('(top 5 (list 1 2))', 'not enough', true), t('(top 2 (list 5 5 1))', 'a repeat')],
  hint: 'Sort from largest to smallest, then keep positions 0 to ~n~ − 1.',
  notes: '"Take the first n" is a filter on positions, and it copes with short lists by itself. The sorted list has the same length as the original, so the zip is safe.' });

/* =====================================================================================
   7. Fix the bug
   ===================================================================================== */
group = '7 Fix the bug';
const fix = o => write(Object.assign({}, o, { text: o.text + '\n\n**The code in the editor has a mistake.** Find it and fix it. Change as little as you can.' }));

fix({ id: 'bug-smallest', title: 'The smallest is always 0', group,
  text: '~smallest~ should produce the smallest number in a non-empty list.',
  starter: ';; Produce the smallest number in lon.\n;; smallest: (listof Num) -> Num\n;; Requires: lon is non-empty\n(define (smallest lon)\n  (foldr min 0 lon))',
  fns: [{ name: 'smallest', contract: '(listof Num) -> Num', requires: 'lon is non-empty' }],
  ref: ';; Produce the smallest number in lon.\n;; smallest: (listof Num) -> Num\n;; Requires: lon is non-empty\n(define (smallest lon)\n  (foldr min (first lon) (rest lon)))',
  tests: [t('(smallest (list 4 2 7))', 'in the middle', true), t('(smallest (list 5))', 'one number'), t('(smallest (list -1 -8))', 'negative'), t('(smallest (list 3 3))', 'a repeat')],
  hint: 'The base takes part in the answer. Is 0 in the list?',
  notes: '0 is smaller than every positive number, so it wins. Start from an element that\'s really there: ~(first lon)~.' });

fix({ id: 'bug-brackets', title: 'One bracket', group,
  text: '~total-length~ should produce how many elements there are altogether in a list of lists.',
  starter: ';; Count all the elements in the lists in lol.\n;; total-length: (listof (listof Any)) -> Nat\n(define (total-length lol)\n  (foldr (lambda (x r) (+ (length x)) r)\n         0 lol))',
  fns: [{ name: 'total-length', contract: '(listof (listof Any)) -> Nat', alts: ['(listof (listof X)) -> Nat'] }],
  ref: ';; Count all the elements in the lists in lol.\n;; total-length: (listof (listof Any)) -> Nat\n(define (total-length lol)\n  (foldr (lambda (x r) (+ (length x) r))\n         0 lol))',
  tests: [t('(total-length empty)', 'no lists'), t('(total-length (list (list 1 2) empty (list 3)))', 'three lists', true), t('(total-length (list empty))', 'an empty list inside'), t("(total-length (list (list 'a 'b 'c)))", 'one list')],
  hint: 'A ~lambda~ has its parameters and then exactly **one** body. How many does this one have?',
  notes: '~(+ (length x))~ is already finished, so ~r~ is left over as a second body. When you see "expected only one expression for the function body", look for a bracket that closes too early.' });

fix({ id: 'bug-squares', title: 'Back to front', group,
  text: '~squares~ should square every number and keep the order. It must stay linear.',
  starter: ';; Square every number in lon.\n;; squares: (listof Num) -> (listof Num)\n(define (squares lon)\n  (foldl (lambda (x acc) (cons (sqr x) acc)) empty lon))',
  fns: [{ name: 'squares', contract: '(listof Num) -> (listof Num)' }],
  ref: ';; Square every number in lon.\n;; squares: (listof Num) -> (listof Num)\n(define (squares lon)\n  (foldr (lambda (x r) (cons (sqr x) r)) empty lon))',
  tests: [t('(squares empty)', 'empty list'), t('(squares (list 1 2 3))', 'three numbers', true), t('(squares (list -4))', 'one number'), t('(squares (list 2 2))', 'a repeat')],
  hint: 'Which fold copies a list, and which one reverses it?',
  notes: '~cons~ with ~foldl~ reverses, and with ~foldr~ keeps the order. ~(map sqr lon)~ is best of all. Don\'t fix it with ~(append acc (list (sqr x)))~, which is quadratic.' });

fix({ id: 'bug-any', title: 'Swapped', group,
  text: '~total-stock~ should add up the quantities in a list of ~(list name quantity)~ pairs.',
  starter: ';; Add up the quantities in items.\n;; total-stock: (listof (list Sym Nat)) -> Nat\n(define (total-stock items)\n  (foldr (lambda (total item) (+ total (second item)))\n         0 items))',
  fns: [{ name: 'total-stock', contract: '(listof (list Sym Nat)) -> Nat' }],
  ref: ';; Add up the quantities in items.\n;; total-stock: (listof (list Sym Nat)) -> Nat\n(define (total-stock items)\n  (foldr (lambda (item total) (+ total (second item)))\n         0 items))',
  tests: [t('(total-stock empty)', 'no items'), t("(total-stock (list (list 'pen 3) (list 'cup 4)))", 'two items', true), t("(total-stock (list (list 'pen 0)))", 'none left'), t("(total-stock (list (list 'a 1) (list 'b 2) (list 'c 3)))", 'three items')],
  hint: 'Read the error: what was ~second~ given? Which parameter is the element?',
  notes: 'The element is always the **first** parameter. Here the base 0 went into ~item~, and ~(second 0)~ is an error.' });

fix({ id: 'bug-deadlines', title: 'Only the first one moves', group,
  text: '~deadlines~ consumes the number of days between one deadline and the next, and should produce how many days from today each one is. Gaps of 3, 2 and 4 days give deadlines on days 3, 5 and 9.',
  starter: ';; Turn the gaps between deadlines into days from today.\n;; deadlines: (listof Nat) -> (listof Nat)\n(define (deadlines gaps)\n  (foldr (lambda (g r)\n           (cond [(empty? r) (list g)]\n                 [else (cons g (cons (+ g (first r)) (rest r)))]))\n         empty gaps))',
  fns: [{ name: 'deadlines', contract: '(listof Nat) -> (listof Nat)', alts: ['(listof Num) -> (listof Num)'] }],
  ref: ';; Turn the gaps between deadlines into days from today.\n;; deadlines: (listof Nat) -> (listof Nat)\n(define (deadlines gaps)\n  (foldr (lambda (g r) (cons g (map (lambda (d) (+ g d)) r)))\n         empty gaps))',
  tests: [t('(deadlines empty)', 'no deadlines'), t('(deadlines (list 3 2 4))', 'three deadlines', true), t('(deadlines (list 1 1))', 'two deadlines'), t('(deadlines (list 1 1 1 1))', 'four deadlines'), t('(deadlines (list 5))', 'one deadline')],
  hint: 'Suppose ~r~ is ~(list 2 6)~ and the next gap is 3. Which of those numbers have to change?',
  notes: 'Waiting 3 more days moves **every** later deadline, so use ~map~ on the whole of ~r~. Then the ~empty?~ case isn\'t needed, because ~map~ on ~empty~ is ~empty~. This is quadratic; a ~foldl~ that keeps running totals is linear.' });

fix({ id: 'bug-bump', title: 'The pairs disappear', group, lec: [12, 19],
  text: '~bump~ consumes a symbol and a dictionary of ~(list symbol count)~ pairs, and should add 1 to that symbol\'s count. If the symbol isn\'t there, nothing changes.',
  starter: ';; Add 1 to the count for s in dict.\n;; bump: Sym (listof (list Sym Nat)) -> (listof (list Sym Nat))\n(define (bump s dict)\n  (foldr (lambda (p r)\n           (cond [(empty? r) empty]\n                 [(symbol=? s (first p)) (cons (list s (add1 (second p))) r)]\n                 [else (cons p r)]))\n         empty dict))',
  fns: [{ name: 'bump', contract: 'Sym (listof (list Sym Nat)) -> (listof (list Sym Nat))' }],
  ref: ';; Add 1 to the count for s in dict.\n;; bump: Sym (listof (list Sym Nat)) -> (listof (list Sym Nat))\n(define (bump s dict)\n  (foldr (lambda (p r)\n           (cond [(symbol=? s (first p)) (cons (list s (add1 (second p))) r)]\n                 [else (cons p r)]))\n         empty dict))',
  tests: [t("(bump 'a empty)", 'empty dictionary'), t("(bump 'a (list (list 'a 1) (list 'b 5)))", 'the first pair', true), t("(bump 'b (list (list 'a 1) (list 'b 5)))", 'the last pair'), t("(bump 'z (list (list 'a 1)))", 'not there', true)],
  hint: 'What is ~r~ when ~foldr~ looks at the last pair? Which case does that pick?',
  notes: 'At the last pair ~r~ is the base, ~empty~, so the first case throws the pair away. Then ~r~ is still ~empty~ for the next one, and so on. The base already handles the end of the list, so you don\'t need an ~empty?~ case. This is also a natural ~map~.' });

fix({ id: 'bug-columns', title: 'The first row counts twice', group, lec: [11, 19],
  text: '~column-sums~ consumes a table of numbers with at least one row, and should produce the sum of each column.',
  starter: ';; Add up each column of table.\n;; column-sums: (listof (listof Num)) -> (listof Num)\n;; Requires: at least one row, and all rows the same length\n(define (column-sums table)\n  (foldr (lambda (row r) (map + row r))\n         (first table) table))',
  fns: [{ name: 'column-sums', contract: '(listof (listof Num)) -> (listof Num)', requires: 'at least one row, and all rows the same length' }],
  ref: ';; Add up each column of table.\n;; column-sums: (listof (listof Num)) -> (listof Num)\n;; Requires: at least one row, and all rows the same length\n(define (column-sums table)\n  (foldr (lambda (row r) (map + row r))\n         (first table) (rest table)))',
  tests: [t('(column-sums (list (list 1 2) (list 3 4)))', 'two rows', true), t('(column-sums (list (list 5 6 7)))', 'one row', true), t('(column-sums (list (list 1) (list 1) (list 1)))', 'one column'), t('(column-sums (list empty empty))', 'empty rows')],
  hint: 'If the first row is the base, which rows are left to add?',
  notes: 'Either start from the first row and fold over the ~rest~, or start from a row of zeros, ~(map (lambda (x) 0) (first table))~, and fold over all of it. Mixing the two counts a row twice.' });

fix({ id: 'bug-firsts', title: 'It crashes on one input', group,
  text: '~starts~ consumes a list of lists and should produce the first element of each one, **skipping** any that are empty.',
  starter: ';; Produce the first element of each non-empty list in lol.\n;; starts: (listof (listof X)) -> (listof X)\n(define (starts lol)\n  (filter cons? (map first lol)))',
  fns: [{ name: 'starts', contract: '(listof (listof X)) -> (listof X)', alts: ['(listof (listof Any)) -> (listof Any)'] }],
  ref: ';; Produce the first element of each non-empty list in lol.\n;; starts: (listof (listof X)) -> (listof X)\n(define (starts lol)\n  (map first (filter cons? lol)))',
  tests: [t('(starts empty)', 'no lists'), t('(starts (list (list 1 2) empty (list 3)))', 'one is empty', true), t('(starts (list (list 4) (list 5 6)))', 'none are empty'), t('(starts (list empty empty))', 'all are empty')],
  hint: 'Read it from the inside out. Which happens first?',
  notes: 'Filter **before** mapping, so ~first~ never sees an empty list. The original also asks ~cons?~ about the wrong thing: the first elements, not the lists.' });

/* =====================================================================================
   8. Write your own
   ===================================================================================== */
group = '8 Write your own';

write({ id: 'own-builtins', title: 'Rebuild the built-ins', group, mustCall: ['foldr'], bans: ['map', 'filter', 'length', 'append', 'reverse'],
  text: 'Write your own versions of four built-in functions, each with a single fold: ~my-map~, ~my-filter~, ~my-length~ and ~my-append~ (for two lists).',
  fns: [{ name: 'my-map', contract: '(X -> Y) (listof X) -> (listof Y)' }, { name: 'my-filter', contract: '(X -> Bool) (listof X) -> (listof X)' }, { name: 'my-length', contract: '(listof X) -> Nat', alts: ['(listof Any) -> Nat'] }, { name: 'my-append', contract: '(listof X) (listof X) -> (listof X)', alts: ['(listof Any) (listof Any) -> (listof Any)'] }],
  ref: ';; Apply f to every element of lst.\n;; my-map: (X -> Y) (listof X) -> (listof Y)\n(define (my-map f lst)\n  (foldr (lambda (x r) (cons (f x) r)) empty lst))\n\n;; Keep the elements of lst where p? is true.\n;; my-filter: (X -> Bool) (listof X) -> (listof X)\n(define (my-filter p? lst)\n  (foldr (lambda (x r) (cond [(p? x) (cons x r)]\n                             [else r]))\n         empty lst))\n\n;; Count the elements of lst.\n;; my-length: (listof X) -> Nat\n(define (my-length lst)\n  (foldr (lambda (x r) (add1 r)) 0 lst))\n\n;; Put the elements of a in front of b.\n;; my-append: (listof X) (listof X) -> (listof X)\n(define (my-append a b)\n  (foldr cons b a))',
  tests: [t('(my-map sqr (list 1 2 3))', 'my-map', true), t('(my-map sqr empty)', 'my-map, empty'), t('(my-filter odd? (list 1 2 3))', 'my-filter', true), t('(my-filter odd? (list 2 4))', 'my-filter, none'), t("(my-length (list 'a 'b 'c))", 'my-length', true), t('(my-length empty)', 'my-length, empty'), t('(my-append (list 1 2) (list 3))', 'my-append', true), t('(my-append empty (list 3))', 'my-append, first empty'), t('(my-append (list 1) empty)', 'my-append, second empty')],
  hint: 'For each one, ask what the answer is for ~empty~, and how one more element at the front changes it. For ~my-append~, the base isn\'t ~empty~.',
  notes: 'A classic exam question. Practise until you can write all four in two minutes.' });

write({ id: 'own-foldl', title: 'One fold from the other', group, mustCall: ['foldr'], bans: ['foldl'],
  text: 'Write ~my-foldl~, which does exactly what ~foldl~ does. You can use ~foldr~ and ~reverse~, but not ~foldl~ or recursion.',
  fns: [{ name: 'my-foldl', contract: '(X Y -> Y) Y (listof X) -> Y' }],
  ref: ';; Combine the elements of lst with f, starting from the left.\n;; my-foldl: (X Y -> Y) Y (listof X) -> Y\n(define (my-foldl f base lst)\n  (foldr f base (reverse lst)))',
  tests: [t('(my-foldl + 0 empty)', 'empty list'), t('(my-foldl - 0 (list 1 2 3 4))', 'the order matters', true), t("(my-foldl cons empty (list 'a 'b 'c))", 'reverses', true), t('(my-foldl string-append "!" (list "a" "b"))', 'strings')],
  hint: 'Which element does ~foldl~ use first? How can you make ~foldr~ use it first?',
  notes: 'If you only remember one thing about the two folds, remember this.' });

write({ id: 'own-every', title: 'every? and some?', group,
  text: 'Write two functions that consume a predicate and a list. ~every?~ produces ~true~ if **all** the elements satisfy it, and ~some?~ produces ~true~ if **at least one** does.',
  fns: [{ name: 'every?', contract: '(X -> Bool) (listof X) -> Bool' }, { name: 'some?', contract: '(X -> Bool) (listof X) -> Bool' }],
  ref: ';; Does every element of lst satisfy p??\n;; every?: (X -> Bool) (listof X) -> Bool\n(define (every? p? lst)\n  (foldr (lambda (x r) (and (p? x) r)) true lst))\n\n;; Does at least one element of lst satisfy p??\n;; some?: (X -> Bool) (listof X) -> Bool\n(define (some? p? lst)\n  (foldr (lambda (x r) (or (p? x) r)) false lst))',
  tests: [t('(every? even? empty)', 'every?, empty', true), t('(every? even? (list 2 4))', 'every?, yes'), t('(every? even? (list 2 3))', 'every?, no', true), t('(some? even? empty)', 'some?, empty', true), t('(some? even? (list 1 4))', 'some?, yes', true), t('(some? even? (list 1 3))', 'some?, no')],
  hint: 'You can\'t pass ~and~ or ~or~ to a fold, but you can use them inside a ~lambda~.',
  notes: 'Racket has these built in as ~andmap~ and ~ormap~, but the course doesn\'t let you use them. The filter versions are just as good: ~(empty? (filter (lambda (x) (not (p? x))) lst))~ and ~(cons? (filter p? lst))~.' });

write({ id: 'own-keep', title: 'Keep the results that worked', group,
  text: 'Write ~keep-results~, which consumes a function ~f~ and a list. ~f~ produces either a number or ~false~. Apply it to every element **once**, and produce the list of numbers, leaving out every ~false~.',
  fns: [{ name: 'keep-results', contract: '(X -> (anyof Num false)) (listof X) -> (listof Num)', alts: ['(X -> (anyof Num Bool)) (listof X) -> (listof Num)'] }],
  ref: ';; Apply f to each element of lst, and leave out any false.\n;; keep-results: (X -> (anyof Num false)) (listof X) -> (listof Num)\n(define (keep-results f lst)\n  (filter number? (map f lst)))',
  tests: [t('(keep-results (lambda (x) (cond [(zero? x) false] [else (/ 12 x)])) (list 3 0 4))', 'one fails', true), t('(keep-results (lambda (x) false) (list 1 2))', 'all fail'), t('(keep-results sqr (list 1 2))', 'none fail'), t('(keep-results sqr empty)', 'empty list')],
  hint: 'Do it in two passes: apply, then clean up.',
  notes: 'Map, then filter out the failures. You\'ll use this when searching: try every option, and keep the ones that worked.' });

write({ id: 'own-compose', title: 'Glue functions together', group, lec: [17, 18, 19], mustCall: ['foldr'],
  text: 'Write ~compose-all~, which consumes a list of one-argument functions and **produces a function**. Given a value, the new function applies the **last** one first, and the first one last. For an empty list, it gives the value back unchanged.',
  fns: [{ name: 'compose-all', contract: '(listof (X -> X)) -> (X -> X)' }],
  ref: ';; Produce one function that applies every function in fs, last one first.\n;; compose-all: (listof (X -> X)) -> (X -> X)\n(define (compose-all fs)\n  (lambda (v) (foldr (lambda (f r) (f r)) v fs)))',
  tests: [t('((compose-all empty) 7)', 'no functions', true), t('((compose-all (list add1 sqr)) 3)', 'square first, then add 1', true), t('((compose-all (list sqr add1)) 3)', 'add 1 first', true), t('((compose-all (list rest rest)) (list 1 2 3))', 'list functions'), t('(map (compose-all (list add1 add1)) (list 1 2))', 'used in a map')],
  hint: 'The elements of the list are functions. So inside the ~lambda~, what can you do with ~f~ and ~r~?',
  notes: 'To produce a function, the body is a ~lambda~. Inside, ~v~ is the base, and each function is applied to the answer so far. Reading left to right instead is the same thing with ~foldl~.' });

write({ id: 'own-sort', title: 'Insertion sort', group, lec: [18, 19], bans: ['sort'],
  text: 'Write ~insert~, which puts a number into a list that is already in increasing order, keeping it in order. Then use it to write ~my-sort~, which sorts a list of numbers. No recursion, and no ~sort~.',
  fns: [{ name: 'insert', contract: 'Num (listof Num) -> (listof Num)', requires: 'sorted is in increasing order' }, { name: 'my-sort', contract: '(listof Num) -> (listof Num)' }],
  ref: ';; Put n into sorted, keeping it in order.\n;; insert: Num (listof Num) -> (listof Num)\n;; Requires: sorted is in increasing order\n(define (insert n sorted)\n  (append (filter (lambda (x) (< x n)) sorted)\n          (list n)\n          (filter (lambda (x) (>= x n)) sorted)))\n\n;; Sort lon into increasing order.\n;; my-sort: (listof Num) -> (listof Num)\n(define (my-sort lon)\n  (foldr insert empty lon))',
  tests: [t('(insert 3 empty)', 'into an empty list'), t('(insert 3 (list 1 2 4 5))', 'into the middle', true), t('(insert 9 (list 1 2))', 'at the end'), t('(insert 0 (list 1 2))', 'at the front'), t('(insert 2 (list 1 2 3))', 'a repeat'), t('(my-sort empty)', 'sort an empty list'), t('(my-sort (list 3 1 2))', 'sort', true), t('(my-sort (list 2 2 1 2))', 'sort with repeats')],
  hint: 'For ~insert~: the smaller ones, then ~n~, then the others. For ~my-sort~: what does ~insert~ do to the sorted rest?',
  notes: '~insert~ takes an element and a sorted list, which is exactly the function ~foldr~ wants: element first, answer so far second. So ~my-sort~ is ~(foldr insert empty lon)~. "Build up the answer one element at a time" is always a fold.' });

/* =====================================================================================
   9. Tables and combinations
   ===================================================================================== */
group = '9 Tables and combinations';

write({ id: 'tb-add', title: 'Add two tables', group, lec: [11, 19], mustCall: ['map'],
  text: 'Write ~table-add~, which consumes two tables of numbers of the same size and adds them cell by cell.',
  fns: [{ name: 'table-add', contract: '(listof (listof Num)) (listof (listof Num)) -> (listof (listof Num))', requires: 'the tables have the same size' }],
  ref: ';; Add two tables cell by cell.\n;; table-add: (listof (listof Num)) (listof (listof Num)) -> (listof (listof Num))\n;; Requires: the tables have the same size\n(define (table-add a b)\n  (map (lambda (row-a row-b) (map + row-a row-b)) a b))',
  tests: [t('(table-add empty empty)', 'no rows'), t('(table-add (list (list 1 2) (list 3 4)) (list (list 10 20) (list 30 40)))', 'two by two', true), t('(table-add (list (list 1 2 3)) (list (list 0 0 1)))', 'one row'), t('(table-add (list empty) (list empty))', 'empty rows')],
  hint: 'How do you add two **rows**? Then do that to every pair of rows.',
  notes: 'For tables, solve it for one row first, then ~map~ that over the rows. ~map~ can go through two lists at a time, at both levels.' });

write({ id: 'tb-cross', title: 'Every pair', group, lec: [11, 19],
  text: 'Write ~cross~, which consumes two lists and produces every pair ~(list a b)~ with ~a~ from the first and ~b~ from the second. All the pairs with the first ~a~ come first, in the order of the second list.',
  fns: [{ name: 'cross', contract: '(listof X) (listof Y) -> (listof (list X Y))', alts: ['(listof Any) (listof Any) -> (listof (list Any Any))'] }],
  ref: ';; Produce every pair with one element from a and one from b.\n;; cross: (listof X) (listof Y) -> (listof (list X Y))\n(define (cross a b)\n  (foldr append empty\n         (map (lambda (x) (map (lambda (y) (list x y)) b)) a)))',
  tests: [t("(cross empty (list 1))", 'nothing in the first'), t("(cross (list 'a) empty)", 'nothing in the second'), t("(cross (list 'a 'b) (list 1 2))", 'two by two', true), t("(cross (list 'a) (list 1 2 3))", 'one by three')],
  hint: 'For one ~x~, make its pairs with ~map~. Doing that for every ~x~ gives a list of lists. How do you flatten it?',
  notes: 'Two nested ~map~s give a table, one row for each ~x~. ~(foldr append empty …)~ joins the rows into one list. Use this whenever you need "every combination".' });

write({ id: 'tb-group', title: 'Group by subject', group, lec: [12, 19],
  text: 'Write ~group-marks~, which consumes a list of ~(list subject mark)~ pairs and produces one ~(list subject marks)~ for each subject, with all its marks in their original order. The subjects can be in any order.',
  same: bag,
  fns: [{ name: 'group-marks', contract: '(listof (list Sym Nat)) -> (listof (list Sym (listof Nat)))', alts: ['(listof (list Sym Num)) -> (listof (list Sym (listof Num)))'] }],
  ref: ';; Collect the marks for each subject.\n;; group-marks: (listof (list Sym Nat)) -> (listof (list Sym (listof Nat)))\n(define (group-marks pairs)\n  (foldr (lambda (p r)\n           (cond [(empty? (filter (lambda (g) (symbol=? (first p) (first g))) r))\n                  (cons (list (first p) (list (second p))) r)]\n                 [else (map (lambda (g)\n                              (cond [(symbol=? (first p) (first g))\n                                     (list (first g) (cons (second p) (second g)))]\n                                    [else g]))\n                            r)]))\n         empty pairs))',
  tests: [t('(group-marks empty)', 'nothing'), t("(group-marks (list (list 'cs 80) (list 'math 70) (list 'cs 90)))", 'one subject twice', true), t("(group-marks (list (list 'cs 1)))", 'one mark'), t("(group-marks (list (list 'cs 1) (list 'cs 2) (list 'cs 3)))", 'one subject'), t("(group-marks (list (list 'a 5) (list 'b 5) (list 'a 5)))", 'the same mark')],
  hint: '~r~ is the finished grouping for the rest. Either the subject is in it already, or it isn\'t.',
  notes: 'The two cases: add a new entry, or change the one that\'s there. ~filter~ tells you which case you\'re in, and ~map~ with a ~cond~ changes one entry and keeps the rest. Counting symbols works the same way.' });

write({ id: 'tb-subsets', title: 'Every subset', group,
  text: 'Write ~subsets~, which consumes a list of different symbols and produces every subset of it. Each subset keeps the original order, but the subsets can come in any order.',
  same: bag,
  fns: [{ name: 'subsets', contract: '(listof Sym) -> (listof (listof Sym))', alts: ['(listof X) -> (listof (listof X))'] }],
  ref: ';; Produce every subset of los.\n;; subsets: (listof Sym) -> (listof (listof Sym))\n(define (subsets los)\n  (foldr (lambda (x r)\n           (append r (map (lambda (s) (cons x s)) r)))\n         (list empty) los))',
  tests: [t('(subsets empty)', 'the empty set', true), t("(subsets (list 'a 'b))", 'two symbols', true), t("(subsets (list 'a))", 'one symbol'), t("(length (subsets (list 'a 'b 'c 'd 'e)))", 'five symbols give 32'), t("(subsets (list 'a 'b 'c))", 'three symbols')],
  hint: '~r~ is every subset that doesn\'t use ~x~. How do you get the ones that do?',
  notes: 'Each subset either leaves ~x~ out or puts it in, so the answer is ~r~ together with ~x~ consed onto each of ~r~. The base is ~(list empty)~, because the empty set has one subset. Starting from ~empty~ would give you nothing at all.' });

/* =====================================================================================
   10. Binary trees
   ===================================================================================== */
const BT = `;; A binary tree (BT) is one of:
;; * empty
;; * (list Any BT BT)

;; mk-node: Any BT BT -> BT
(define (mk-node label left right) (list label left right))

;; get-label: BT -> Any
(define (get-label bt) (first bt))

;; get-left: BT -> BT
(define (get-left bt) (second bt))

;; get-right: BT -> BT
(define (get-right bt) (third bt))`;
const LABELS = `;; List the labels from left to right.
;; bt->list: BT -> (listof Any)
(define (bt->list bt)
  (cond [(empty? bt) empty]
        [else (append (bt->list (get-left bt))
                      (cons (get-label bt) (bt->list (get-right bt))))]))`;
const FOLD = `;; Fold a binary tree: f gets the label, then the answers for the
;; left and right subtrees.
;; bt-fold: (X Y Y -> Y) Y (a BT of X) -> Y
(define (bt-fold f base bt)
  (cond [(empty? bt) base]
        [else (f (get-label bt)
                 (bt-fold f base (get-left bt))
                 (bt-fold f base (get-right bt)))]))`;
const ADD = `;; Add a label to a binary search tree, if it isn't there.
;; bst-add: Num BST -> BST
(define (bst-add n bst)
  (cond [(empty? bst) (mk-node n empty empty)]
        [(= (get-label bst) n) bst]
        [(> (get-label bst) n)
         (mk-node (get-label bst) (bst-add n (get-left bst)) (get-right bst))]
        [else
         (mk-node (get-label bst) (get-left bst) (bst-add n (get-right bst)))]))`;
const T1 = "'(5 (2 () (4 () ())) (8 (7 () ()) ()))", T2 = "'(3 () (6 (1 () ()) (6 () ())))", T3 = "'(1 (2 (3 () ()) ()) ())";
const TREE = 'The tree helpers from L13 are already in the editor, so don\'t change them. ';
const withPre = (pre, body) => pre + '\n\n' + body;
group = '10 Binary trees';

write({ id: 'bt-count', title: 'Turn it into a list first', group, lec: [13, 19], prelude: withPre(BT, LABELS),
  text: TREE + 'So is ~bt->list~, which lists the labels from left to right.\n\nWrite ~count-above~, which consumes a number ~n~ and a tree of numbers and produces how many labels are **greater** than ~n~. No recursion of your own.',
  fns: [{ name: 'count-above', contract: 'Num BT -> Nat' }],
  ref: withPre(withPre(BT, LABELS), ';; Count the labels in bt that are greater than n.\n;; count-above: Num BT -> Nat\n(define (count-above n bt)\n  (length (filter (lambda (x) (> x n)) (bt->list bt))))'),
  tests: [t('(count-above 3 empty)', 'empty tree'), t(`(count-above 4 ${T1})`, 'some of them', true), t(`(count-above 0 ${T1})`, 'all of them'), t(`(count-above 6 ${T2})`, 'none, with a repeat')],
  hint: 'Once the labels are in a list, the tree doesn\'t matter any more.',
  notes: 'If a question only cares about the **labels** (how many, the total, the largest, is it there), turn the tree into a list and use a list function. If it cares about the **shape** (height, leaves, paths, mirror), you can\'t.' });

write({ id: 'bt-fold', title: 'Write a fold for trees', group, lec: [13, 19], rules: 'any', prelude: BT,
  text: TREE + 'Write ~bt-fold~, which does for a binary tree what ~foldr~ does for a list. It consumes a function, a base and a tree. An empty tree gives the base. For a node, the function gets three things: the label, the answer for the left subtree, and the answer for the right subtree.',
  fns: [{ name: 'bt-fold', contract: '(X Y Y -> Y) Y BT -> Y', alts: ['(Any Y Y -> Y) Y BT -> Y'] }],
  ref: withPre(BT, ';; Combine the labels of bt using f, with base for each empty tree.\n;; bt-fold: (X Y Y -> Y) Y BT -> Y\n(define (bt-fold f base bt)\n  (cond [(empty? bt) base]\n        [else (f (get-label bt)\n                 (bt-fold f base (get-left bt))\n                 (bt-fold f base (get-right bt)))]))'),
  tests: [t('(bt-fold (lambda (x l r) (+ x l r)) 0 empty)', 'empty tree'), t(`(bt-fold (lambda (x l r) (+ x l r)) 0 ${T1})`, 'the sum', true), t(`(bt-fold (lambda (x l r) (add1 (max l r))) 0 ${T1})`, 'the height', true), t(`(bt-fold (lambda (x l r) (append l (list x) r)) empty ${T1})`, 'the labels in order'), t(`(bt-fold mk-node empty ${T2})`, 'a copy of the tree')],
  hint: 'Write the binary tree template. Then replace everything that changes from question to question with ~f~ and ~base~.',
  notes: 'This is how the abstract functions are made in the first place: write the recursion once, and pass in the part that changes. ~(bt-fold mk-node empty bt)~ copies a tree, just as ~(foldr cons empty lst)~ copies a list.' });

write({ id: 'bt-use-fold', title: 'Use the tree fold', group, lec: [13, 19], prelude: withPre(BT, FOLD), mustCall: ['bt-fold'],
  text: TREE + 'So is ~bt-fold~, whose function gets the label, the answer for the left, and the answer for the right.\n\nWrite these three **without recursion**, using ~bt-fold~:\n- ~height~: the number of nodes on the longest path down\n- ~mirror~: the same tree with left and right swapped everywhere\n- ~add-to-all~: the tree with a number ~n~ added to every label',
  fns: [{ name: 'height', contract: 'BT -> Nat' }, { name: 'mirror', contract: 'BT -> BT' }, { name: 'add-to-all', contract: 'Num BT -> BT' }],
  ref: withPre(withPre(BT, FOLD), ';; Produce the number of nodes on the longest path down bt.\n;; height: BT -> Nat\n(define (height bt)\n  (bt-fold (lambda (x l r) (add1 (max l r))) 0 bt))\n\n;; Swap left and right everywhere in bt.\n;; mirror: BT -> BT\n(define (mirror bt)\n  (bt-fold (lambda (x l r) (mk-node x r l)) empty bt))\n\n;; Add n to every label in bt.\n;; add-to-all: Num BT -> BT\n(define (add-to-all n bt)\n  (bt-fold (lambda (x l r) (mk-node (+ n x) l r)) empty bt))'),
  tests: [t('(height empty)', 'height, empty'), t(`(height ${T1})`, 'height', true), t(`(height ${T3})`, 'height of a chain'), t('(mirror empty)', 'mirror, empty'), t(`(mirror ${T1})`, 'mirror', true), t('(add-to-all 3 empty)', 'add-to-all, empty'), t(`(add-to-all 10 ${T3})`, 'add-to-all', true)],
  hint: 'In ~(lambda (x l r) …)~, ~l~ and ~r~ are **finished answers**: heights, or trees that are already mirrored.',
  notes: 'If the answer is a number, the base is a number. If the answer is a tree, the base is ~empty~ and the function builds with ~mk-node~. In ~mirror~, ~l~ has already been mirrored, so you only have to swap the two.' });

write({ id: 'bt-paths', title: 'All the ways down', group, lec: [13, 19], rules: 'any', prelude: BT, mustCall: ['map'],
  text: TREE + 'Write ~all-paths~, which consumes a tree and produces the labels along every path from the root to a **leaf**, from left to right. An empty tree has no paths. You can use recursion, with ~map~.',
  fns: [{ name: 'all-paths', contract: 'BT -> (listof (listof Any))', alts: ['BT -> (listof (listof Num))', 'BT -> (listof (listof Nat))'] }],
  ref: withPre(BT, ';; Produce the labels on each path from the root of bt to a leaf.\n;; all-paths: BT -> (listof (listof Any))\n(define (all-paths bt)\n  (cond [(empty? bt) empty]\n        [(and (empty? (get-left bt)) (empty? (get-right bt)))\n         (list (list (get-label bt)))]\n        [else (map (lambda (path) (cons (get-label bt) path))\n                   (append (all-paths (get-left bt))\n                           (all-paths (get-right bt))))]))'),
  tests: [t('(all-paths empty)', 'empty tree'), t("(all-paths '(9 () ()))", 'one node', true), t(`(all-paths ${T1})`, 'two leaves', true), t(`(all-paths ${T3})`, 'a chain'), t(`(all-paths ${T2})`, 'only a right child at the root')],
  hint: 'Suppose you already have every path in the two subtrees. What do you do to each one?',
  notes: 'Put the label on the front of every path from below, which is a ~map~. The leaf case is needed: it starts a path, and without it every answer would be ~empty~. Anything about paths in a tree uses this shape.' });

write({ id: 'bt-build', title: 'Grow a search tree', group, lec: [13, 19], prelude: withPre(BT, ADD), mustCall: ['foldl'],
  text: TREE + 'So is ~bst-add~, which adds one number to a binary search tree.\n\nWrite ~list->bst~, which consumes a list of numbers and adds them to an empty tree **in order**, so the first number is the root. No recursion of your own.',
  fns: [{ name: 'list->bst', contract: '(listof Num) -> BST', alts: ['(listof Nat) -> BST', '(listof Num) -> BT'] }],
  ref: withPre(withPre(BT, ADD), ';; Add the numbers in lon to an empty tree, in order.\n;; list->bst: (listof Num) -> BST\n(define (list->bst lon)\n  (foldl bst-add empty lon))'),
  tests: [t('(list->bst empty)', 'no numbers'), t('(list->bst (list 5 2 8))', 'the first is the root', true), t('(list->bst (list 1 2 3))', 'already in order'), t('(list->bst (list 5 2 5))', 'a repeat'), t('(list->bst (list 4 2 6 1 3))', 'a bushy tree')],
  hint: 'Look at the contract of ~bst-add~: an element, then the tree so far. Which fold uses the first number first?',
  notes: '~bst-add~ takes the element first and the answer so far second, so you can pass it straight to a fold. It has to be ~foldl~, because ~foldr~ would add the **last** number first and make it the root.' });

write({ id: 'bt-tree-sort', title: 'Sort with a tree', group, lec: [13, 18, 19], prelude: withPre(withPre(BT, LABELS), ADD), bans: ['sort'],
  text: TREE + 'So are ~bt->list~ and ~bst-add~.\n\nWrite ~tree-sort~, which consumes a list of **different** numbers and produces them in increasing order, without ~sort~ and without recursion of your own.',
  fns: [{ name: 'tree-sort', contract: '(listof Num) -> (listof Num)', requires: 'the numbers are all different' }],
  ref: withPre(withPre(withPre(BT, LABELS), ADD), ';; Sort lon into increasing order.\n;; tree-sort: (listof Num) -> (listof Num)\n;; Requires: the numbers are all different\n(define (tree-sort lon)\n  (bt->list (foldr bst-add empty lon)))'),
  tests: [t('(tree-sort empty)', 'empty list'), t('(tree-sort (list 5 2 8 1))', 'four numbers', true), t('(tree-sort (list 3))', 'one number'), t('(tree-sort (list 9 7 5 3))', 'decreasing')],
  hint: 'In what order does ~bt->list~ give the labels of a binary **search** tree?',
  notes: 'Reading a BST from left to right always gives increasing order, whatever its shape. So either fold works here. It also tells you how to check that a tree is a BST: its labels, left to right, must be increasing.' });

write({ id: 'bt-level', title: 'Everything at one depth', group, lec: [13, 19], prelude: withPre(BT, FOLD), rules: 'any',
  text: TREE + 'So is ~bt-fold~.\n\nWrite ~level-counts~, which consumes a tree and produces how many nodes there are at each depth, starting with the root. ~level-counts~ of an empty tree is ~empty~. You can write a recursive helper.',
  fns: [{ name: 'level-counts', contract: 'BT -> (listof Nat)' }],
  ref: withPre(withPre(BT, FOLD), ';; Count the nodes of bt at each depth.\n;; level-counts: BT -> (listof Nat)\n(define (level-counts bt)\n  (bt-fold (lambda (x l r) (cons 1 (add-lists l r))) empty bt))\n\n;; Add two lists of numbers, where one can be longer.\n;; add-lists: (listof Nat) (listof Nat) -> (listof Nat)\n(define (add-lists a b)\n  (cond [(empty? a) b]\n        [(empty? b) a]\n        [else (cons (+ (first a) (first b))\n                    (add-lists (rest a) (rest b)))]))'),
  tests: [t('(level-counts empty)', 'empty tree'), t("(level-counts '(9 () ()))", 'one node'), t(`(level-counts ${T1})`, 'three levels', true), t(`(level-counts ${T3})`, 'a chain', true), t(`(level-counts ${T2})`, 'one side empty')],
  hint: 'If ~l~ is ~(1 2)~ and ~r~ is ~(1)~, the levels below the root hold 2 and 2 nodes. What about the root itself?',
  notes: 'The two answers can have different lengths, so ~(map + l r)~ crashes, and you need a helper that keeps the longer tail. Always ask whether the two lists you give to ~map~ really are the same length.' });

/* =====================================================================================
   11. Nested lists and general trees
   ===================================================================================== */
group = '11 Nested lists and general trees';
const NT = '```\n;; A tree of numbers (NTree) is one of:\n;; * Num\n;; * (cons NTree (listof NTree))\n```\n';
const NTRULE = { bans: ['rest'], banWhy: 'a nested list is a list of children, so use `map` or a fold to reach all of them.', rules: 'any', lec: [15, 19], group };

write(Object.assign({}, NTRULE, { id: 'nt-sum', title: 'Add up a nested list',
  text: NT + 'Write ~nt-sum~, which adds up every number in an NTree. Don\'t use ~rest~: reach the children with ~map~ or a fold.',
  fns: [{ name: 'nt-sum', contract: 'NTree -> Num' }],
  ref: ';; Add up the numbers in nt.\n;; nt-sum: NTree -> Num\n(define (nt-sum nt)\n  (cond [(number? nt) nt]\n        [else (foldr + 0 (map nt-sum nt))]))',
  tests: [t('(nt-sum 7)', 'just a number'), t("(nt-sum '(1 2 3))", 'a flat list'), t("(nt-sum '(1 (2 3) ((4))))", 'nested', true), t("(nt-sum '((((5)))))", 'deep'), t("(nt-sum '((1 -1) (2 (-2))))", 'cancels out')],
  hint: 'If ~nt~ isn\'t a number, it\'s a **list of NTrees**. What does ~(map nt-sum nt)~ give you?',
  notes: 'This is the shape for every NTree question: answer for a number, otherwise get the answer for every child with ~map~ and combine them. Compared with L15\'s template, ~map~ replaces both the "one subtree" case and the "several subtrees" case.' }));

write(Object.assign({}, NTRULE, { id: 'nt-flatten', title: 'Flatten it',
  text: NT + 'Write ~nt-flatten~, which produces a list of all the numbers in an NTree, from left to right. Don\'t use ~rest~.',
  fns: [{ name: 'nt-flatten', contract: 'NTree -> (listof Num)' }],
  ref: ';; List the numbers in nt from left to right.\n;; nt-flatten: NTree -> (listof Num)\n(define (nt-flatten nt)\n  (cond [(number? nt) (list nt)]\n        [else (foldr append empty (map nt-flatten nt))]))',
  tests: [t('(nt-flatten 7)', 'just a number', true), t("(nt-flatten '(1 2))", 'already flat'), t("(nt-flatten '(1 (2 3) ((4))))", 'nested', true), t("(nt-flatten '((1) (1)))", 'a repeat')],
  hint: 'Every child gives back a list. So what must a single number give back?',
  notes: 'Both cases have to produce a list, so a number becomes ~(list nt)~. Once you have this, any question about the numbers is a list question: ~(length (filter even? (nt-flatten nt)))~.' }));

write(Object.assign({}, NTRULE, { id: 'nt-map', title: 'Change every number',
  text: NT + 'Write ~nt-map~, which consumes a function and an NTree, and applies the function to every number, keeping the same shape. Don\'t use ~rest~.',
  fns: [{ name: 'nt-map', contract: '(Num -> Num) NTree -> NTree' }],
  ref: ';; Apply f to every number in nt.\n;; nt-map: (Num -> Num) NTree -> NTree\n(define (nt-map f nt)\n  (cond [(number? nt) (f nt)]\n        [else (map (lambda (child) (nt-map f child)) nt)]))',
  tests: [t('(nt-map sqr 7)', 'just a number'), t("(nt-map sqr '(1 (2 3) ((4))))", 'nested', true), t("(nt-map add1 '((0)))", 'deep'), t("(nt-map (lambda (x) 0) '(1 (2)))", 'a lambda')],
  hint: '~nt-map~ takes two arguments, but ~map~ needs a function of one.',
  notes: 'The answer keeps its shape, so there\'s nothing to combine: just ~map~. When your recursive function has extra parameters, wrap it in a ~lambda~ that fixes them: ~(lambda (child) (nt-map f child))~.' }));

write(Object.assign({}, NTRULE, { id: 'nt-depth', title: 'Deepest and largest',
  text: NT + 'Write two functions without ~rest~:\n- ~nt-depth~: how many lists deep the deepest number is. A number on its own has depth 0.\n- ~nt-max~: the largest number in the tree. The numbers can be negative.',
  fns: [{ name: 'nt-depth', contract: 'NTree -> Nat' }, { name: 'nt-max', contract: 'NTree -> Num' }],
  ref: ';; Produce how deeply nested nt is.\n;; nt-depth: NTree -> Nat\n(define (nt-depth nt)\n  (cond [(number? nt) 0]\n        [else (add1 (foldr max 0 (map nt-depth nt)))]))\n\n;; Produce the largest number in nt.\n;; nt-max: NTree -> Num\n(define (nt-max nt)\n  (cond [(number? nt) nt]\n        [else (local [(define answers (map nt-max nt))]\n                (foldr max (first answers) answers))]))',
  tests: [t('(nt-depth 7)', 'depth of a number'), t("(nt-depth '(1 2))", 'depth of a flat list'), t("(nt-depth '(1 (2 3) ((4))))", 'depth', true), t('(nt-max 7)', 'largest of one'), t("(nt-max '(1 (9 3) ((4))))", 'largest', true), t("(nt-max '(-5 (-3 (-8))))", 'all negative', true)],
  hint: 'Work out the answer for each child first. For ~nt-max~, is 0 a safe base?',
  notes: 'A base of 0 is right for depths, which are never negative, but wrong for numbers that can be. Take the first answer as the base. ~local~ matters: calling ~(nt-max (first nt))~ for the base **and** again in the ~map~ would be exponential.' }));

write({ id: 'ntr-org', title: 'Who works here?', group, lec: [15, 19], rules: 'any', mustCall: ['map'],
  text: '```\n;; An Org is a (list Sym (listof Org))     ; a person and their teams\n```\nEach person has a name and a list of the people directly below them, who can have people below them too. Write:\n- ~headcount~: how many people there are altogether\n- ~people~: all the names, with each person before everyone below them',
  fns: [{ name: 'headcount', contract: 'Org -> Nat' }, { name: 'people', contract: 'Org -> (listof Sym)' }],
  ref: ';; Count the people in org.\n;; headcount: Org -> Nat\n(define (headcount org)\n  (add1 (foldr + 0 (map headcount (second org)))))\n\n;; List the names in org, each before everyone below them.\n;; people: Org -> (listof Sym)\n(define (people org)\n  (cons (first org)\n        (foldr append empty (map people (second org)))))',
  tests: [t("(headcount '(ann ()))", 'one person', true), t("(headcount '(ann ((bob ()) (cat ((dan ()))))))", 'four people', true), t("(people '(ann ()))", 'one name'), t("(people '(ann ((bob ()) (cat ((dan ()))))))", 'four names', true), t("(people '(a ((b ((c ((d ()))))))))", 'a chain')],
  hint: '~(second org)~ is a list of Orgs. There\'s no need for a base case: what does ~map~ do with an empty list?',
  notes: 'A tree where each node has a **list** of children is where ~map~ works best. There\'s no ~cond~ at all, because ~(map headcount empty)~ is ~empty~ and stops the recursion. Binary trees can\'t do this, as their children aren\'t in a list.' });

write({ id: 'ntr-boss', title: 'Chain of command', group, lec: [15, 19, 20], rules: 'any',
  text: '```\n;; An Org is a (list Sym (listof Org))     ; a person and their teams\n```\nWrite ~chain~, which consumes a name and an Org, and produces the names from the top person down to that one, or ~empty~ if they aren\'t there. Names are never repeated.',
  fns: [{ name: 'chain', contract: 'Sym Org -> (listof Sym)' }],
  ref: ';; Produce the names from the top of org down to name, or empty.\n;; chain: Sym Org -> (listof Sym)\n(define (chain name org)\n  (cond [(symbol=? name (first org)) (list name)]\n        [else (local [(define found\n                        (filter cons? (map (lambda (o) (chain name o))\n                                           (second org))))]\n                (cond [(empty? found) empty]\n                      [else (cons (first org) (first found))]))]))',
  tests: [t("(chain 'ann '(ann ()))", 'the top person', true), t("(chain 'dan '(ann ((bob ()) (cat ((dan ()))))))", 'two levels down', true), t("(chain 'zed '(ann ((bob ()) (cat ((dan ()))))))", 'not there', true), t("(chain 'bob '(ann ((bob ()) (cat ()))))", 'one level down'), t("(chain 'cat '(ann ((bob ()) (cat ()))))", 'the second branch')],
  hint: 'Ask every team for its chain. Most say ~empty~. Keep the ones that don\'t.',
  notes: 'Try every child, then keep the successes with ~(filter cons? …)~. If there\'s one, put this person on the front of it. Finding a path in a graph uses exactly the same code, with ~neighbours~ in place of ~(second org)~.' });

write({ id: 'ntr-eval', title: 'Work out an expression', group, lec: [15, 19], rules: 'any', bans: ['rest'], banWhy: 'the operands are `(second exp)`, a list, so use `map` or a fold.',
  text: '```\n;; An Exp is one of:\n;; * Num\n;; * (list (anyof \'+ \'*) (listof Exp))\n```\nWrite ~evaluate~, which consumes an Exp and produces its value. With no operands, ~+~ gives 0 and ~*~ gives 1.',
  fns: [{ name: 'evaluate', contract: 'Exp -> Num' }],
  ref: ';; Produce the value of exp.\n;; evaluate: Exp -> Num\n(define (evaluate exp)\n  (cond [(number? exp) exp]\n        [(symbol=? \'+ (first exp)) (foldr + 0 (map evaluate (second exp)))]\n        [else (foldr * 1 (map evaluate (second exp)))]))',
  tests: [t('(evaluate 7)', 'just a number'), t("(evaluate '(+ (1 2 3)))", 'a sum'), t("(evaluate '(+ (1 (* (2 3)) 4)))", 'a product inside a sum', true), t("(evaluate '(* ((+ (1 1)) (+ (2 2)))))", 'sums inside a product'), t("(evaluate '(+ ()))", 'an empty sum'), t("(evaluate '(* ()))", 'an empty product', true)],
  hint: 'Evaluate all the operands first. Then you have an ordinary list of numbers to fold.',
  notes: '~eval~ and ~apply~ from L15 become one function: ~map~ evaluates the operands and the fold combines them. The base of each fold is the answer for no operands.' });

/* =====================================================================================
   12. Graphs and search
   ===================================================================================== */
group = '12 Graphs and search';
const GD = '```\n;; A Graph is a (listof (list Sym (listof Sym)))\n;; (each node with its out-neighbours)\n```\n';
const NB = `;; Produce the out-neighbours of v in g.
;; neighbours: Sym Graph -> (listof Sym)
(define (neighbours v g)
  (second (first (filter (lambda (entry) (symbol=? v (first entry))) g))))`;
const G1 = "'((A (B C)) (B (D)) (C (D E)) (D ()) (E (F)) (F ()))";
const GIVEN = '~neighbours~ is already in the editor, so don\'t change it. ';

write({ id: 'gr-in-degree', title: 'How many arrows in?', group, lec: [19, 20],
  text: GD + 'Write ~in-degree~, which consumes a node and a graph and produces how many edges point **to** that node.',
  fns: [{ name: 'in-degree', contract: 'Sym Graph -> Nat' }],
  ref: ';; Count the edges in g that point to v.\n;; in-degree: Sym Graph -> Nat\n(define (in-degree v g)\n  (length (filter (lambda (s) (symbol=? s v))\n                  (foldr append empty (map second g)))))',
  tests: [t("(in-degree 'A '((A ())))", 'one node'), t(`(in-degree 'D ${G1})`, 'two', true), t(`(in-degree 'A ${G1})`, 'none'), t(`(in-degree 'F ${G1})`, 'one'), t("(in-degree 'A '((A (A)) (B (A))))", 'an edge to itself')],
  hint: 'Every edge ends somewhere, and the ends are all in the neighbour lists. Join those into one list.',
  notes: '~(foldr append empty (map second g))~ is the end of every edge in the graph. Keep it in mind: counting edges is its ~length~, and in-degree is how often a node appears in it.' });

write({ id: 'gr-edges', title: 'List the edges', group, lec: [19, 20],
  text: GD + 'Write ~edges~, which consumes a graph and produces every edge as a ~(list from to)~ pair, in the order they\'re listed.',
  fns: [{ name: 'edges', contract: 'Graph -> (listof (list Sym Sym))' }],
  ref: ';; List the edges of g as pairs.\n;; edges: Graph -> (listof (list Sym Sym))\n(define (edges g)\n  (foldr append empty\n         (map (lambda (entry)\n                (map (lambda (w) (list (first entry) w)) (second entry)))\n              g)))',
  tests: [t('(edges empty)', 'empty graph'), t("(edges '((A ()) (B ())))", 'no edges'), t("(edges '((A (B C)) (B (C)) (C ())))", 'three edges', true), t(`(edges ${G1})`, 'a bigger graph'), t("(edges '((A (A))))", 'an edge to itself')],
  hint: 'First do it for one entry: ~(A (B C))~ should become ~((A B) (A C))~.',
  notes: 'An inner ~map~ for one entry, an outer ~map~ for all of them, and ~append~ to flatten. It\'s the same shape as making every pair from two lists.' });

write({ id: 'gr-remove', title: 'Remove a node', group, lec: [19, 20],
  text: GD + 'Write ~remove-node~, which consumes a node and a graph and produces the graph without that node, **and** without any edges to it.',
  fns: [{ name: 'remove-node', contract: 'Sym Graph -> Graph' }],
  ref: ';; Remove v from g, along with every edge to it.\n;; remove-node: Sym Graph -> Graph\n(define (remove-node v g)\n  (map (lambda (entry)\n         (list (first entry)\n               (filter (lambda (w) (not (symbol=? w v))) (second entry))))\n       (filter (lambda (entry) (not (symbol=? (first entry) v))) g)))',
  tests: [t("(remove-node 'A '((A ())))", 'the only node'), t("(remove-node 'B '((A (B C)) (B (C)) (C (B))))", 'edges from two nodes', true), t("(remove-node 'Z '((A (A))))", 'not there'), t(`(remove-node 'D ${G1})`, 'a bigger graph')],
  hint: 'There are two jobs: drop one entry, and tidy the neighbour lists of the others.',
  notes: 'One ~filter~ on the entries, and another inside a ~map~ for the neighbour lists. Forgetting the second one leaves edges that point at nothing.' });

write({ id: 'gr-two', title: 'Two steps away', group, lec: [19, 20], prelude: NB,
  text: GD + GIVEN + 'Write ~two-steps~, which consumes a node and a graph and produces the nodes you reach by following exactly **two** edges. If there are two ways to reach a node, it appears twice.',
  fns: [{ name: 'two-steps', contract: 'Sym Graph -> (listof Sym)' }],
  ref: withPre(NB, ';; Produce the nodes exactly two edges from v in g.\n;; two-steps: Sym Graph -> (listof Sym)\n(define (two-steps v g)\n  (foldr append empty\n         (map (lambda (n) (neighbours n g)) (neighbours v g))))'),
  tests: [t(`(two-steps 'D ${G1})`, 'no neighbours'), t(`(two-steps 'A ${G1})`, 'D twice', true), t(`(two-steps 'C ${G1})`, 'one', true), t(`(two-steps 'B ${G1})`, 'nowhere after the first step')],
  hint: 'What does ~(map (lambda (n) (neighbours n g)) …)~ give you? It\'s a list of lists.',
  notes: 'One step from a **list** of nodes is ~map~ with ~neighbours~, then ~append~. Every graph search does this step.' });

write({ id: 'gr-reach', title: 'Can you get there?', group, lec: [19, 20], rules: 'any', prelude: NB, bans: ['rest'], banWhy: 'ask about all the neighbours at once, with an abstract list function.',
  text: GD + GIVEN + 'Write ~path?~, which consumes two nodes and a graph with no cycles, and produces ~true~ if you can get from the first to the second. A node can reach itself. Use one recursive function, with no second helper and no ~rest~.',
  fns: [{ name: 'path?', contract: 'Sym Sym Graph -> Bool', alts: ['Sym Sym DAG -> Bool'] }],
  ref: withPre(NB, ';; Is there a path from orig to dest in g?\n;; path?: Sym Sym Graph -> Bool\n(define (path? orig dest g)\n  (or (symbol=? orig dest)\n      (cons? (filter (lambda (n) (path? n dest g))\n                     (neighbours orig g)))))'),
  tests: [t(`(path? 'A 'A ${G1})`, 'already there'), t(`(path? 'A 'F ${G1})`, 'three edges', true), t(`(path? 'B 'F ${G1})`, 'no path', true), t(`(path? 'F 'A ${G1})`, 'the wrong way'), t(`(path? 'A 'D ${G1})`, 'two ways')],
  hint: 'You can get there if **some** neighbour can get there. How do you ask "is there some"?',
  notes: 'The filter keeps the neighbours that can reach ~dest~, and ~cons?~ asks whether there are any. One line replaces the second function in L20\'s pattern. It checks every neighbour even after finding one that works, which is fine unless the question asks for speed.' });

write({ id: 'gr-all-paths', title: 'Every path', group, lec: [19, 20], rules: 'any', prelude: NB, bans: ['rest'], banWhy: 'use `map` on the neighbours.',
  text: GD + GIVEN + 'Write ~every-path~, which consumes two nodes and a graph with no cycles, and produces **all** the paths from the first to the second, each as a list of nodes. The paths can be in any order.',
  same: bag,
  fns: [{ name: 'every-path', contract: 'Sym Sym Graph -> (listof (listof Sym))', alts: ['Sym Sym DAG -> (listof (listof Sym))'] }],
  ref: withPre(NB, ';; Produce every path from orig to dest in g.\n;; every-path: Sym Sym Graph -> (listof (listof Sym))\n(define (every-path orig dest g)\n  (cond [(symbol=? orig dest) (list (list dest))]\n        [else (map (lambda (path) (cons orig path))\n                   (foldr append empty\n                          (map (lambda (n) (every-path n dest g))\n                               (neighbours orig g))))]))'),
  tests: [t(`(every-path 'A 'A ${G1})`, 'already there', true), t(`(every-path 'A 'D ${G1})`, 'two paths', true), t(`(every-path 'B 'F ${G1})`, 'none', true), t(`(every-path 'A 'F ${G1})`, 'one long path'), t("(every-path 'A 'D '((A (B C D)) (B (D)) (C (D)) (D ())))", 'three paths')],
  hint: 'Get all the paths from each neighbour, and join those lists. Then put ~orig~ on the front of every one.',
  notes: 'The base is a list with one path in it, ~(list (list dest))~. A dead end gives ~empty~ by itself, because there\'s nothing to ~map~ over. Compare it with all the paths down a binary tree: ~neighbours~ plays the part of left and right.' });

write({ id: 'gr-find', title: 'Find one path', group, lec: [19, 20], rules: 'any', prelude: NB, mustCall: ['foldl'], bans: ['rest'], banWhy: 'use `foldl` over the neighbours.',
  text: GD + GIVEN + 'Write ~find-path~, which consumes two nodes and a graph with no cycles, and produces one path, or ~empty~ if there isn\'t one. Try the neighbours in the order they\'re listed, and use ~foldl~ so that **once a path is found, no more neighbours are searched**.',
  fns: [{ name: 'find-path', contract: 'Sym Sym Graph -> (listof Sym)', alts: ['Sym Sym DAG -> (listof Sym)'] }],
  ref: withPre(NB, ';; Produce a path from orig to dest in g, or empty.\n;; find-path: Sym Sym Graph -> (listof Sym)\n(define (find-path orig dest g)\n  (cond [(symbol=? orig dest) (list dest)]\n        [else (local [(define found\n                        (foldl (lambda (n so-far)\n                                 (cond [(cons? so-far) so-far]\n                                       [else (find-path n dest g)]))\n                               empty (neighbours orig g)))]\n                (cond [(empty? found) empty]\n                      [else (cons orig found)]))]))'),
  tests: [t(`(find-path 'A 'A ${G1})`, 'already there'), t(`(find-path 'A 'F ${G1})`, 'the first neighbour is a dead end', true), t(`(find-path 'B 'F ${G1})`, 'no path', true), t(`(find-path 'A 'D ${G1})`, 'two paths: the first one found', true), t(`(find-path 'C 'E ${G1})`, 'one edge')],
  hint: 'The accumulator is the path found so far, or ~empty~. If it isn\'t ~empty~, leave it alone.',
  notes: 'This gives the same path as L20\'s pair of functions. A fold can\'t stop, but it can **stop working**: once ~so-far~ is a path, the other neighbours cost nothing, because ~cond~ never evaluates the recursive call.' });

write({ id: 'gr-longest', title: 'The longest walk', group, lec: [19, 20], rules: 'any', prelude: NB, bans: ['rest'], banWhy: 'use `map` on the neighbours.',
  text: GD + GIVEN + 'Write ~longest-walk~, which consumes a node and a graph with no cycles, and produces the number of **edges** on the longest path that starts at that node.',
  fns: [{ name: 'longest-walk', contract: 'Sym Graph -> Nat', alts: ['Sym DAG -> Nat'] }],
  ref: withPre(NB, ';; Produce the number of edges on the longest path from v in g.\n;; longest-walk: Sym Graph -> Nat\n(define (longest-walk v g)\n  (foldr max 0\n         (map (lambda (n) (add1 (longest-walk n g))) (neighbours v g))))'),
  tests: [t(`(longest-walk 'D ${G1})`, 'nowhere to go', true), t(`(longest-walk 'A ${G1})`, 'three edges', true), t(`(longest-walk 'E ${G1})`, 'one edge'), t(`(longest-walk 'C ${G1})`, 'two edges')],
  hint: 'Going to a neighbour costs one edge, and then you take the longest walk from there.',
  notes: 'There\'s no base case to write: a node with no neighbours gives ~(foldr max 0 empty)~, which is 0. It\'s the height of a tree with a list of children. Putting the ~add1~ **inside** the ~map~ is what makes a dead end 0 and not 1.' });

write({ id: 'gr-stairs', title: 'Every way up the stairs', group, lec: [19, 20], rules: 'any',
  text: 'You climb ~n~ stairs, taking 1 or 2 at a time. Write ~climb~, which consumes ~n~ and produces every way to do it, as lists of 1s and 2s. The ways can be in any order.',
  same: bag,
  fns: [{ name: 'climb', contract: 'Nat -> (listof (listof Nat))', alts: ['Nat -> (listof (listof (anyof 1 2)))'] }],
  ref: ';; Produce every way to climb n stairs, 1 or 2 at a time.\n;; climb: Nat -> (listof (listof Nat))\n(define (climb n)\n  (cond [(zero? n) (list empty)]\n        [(= n 1) (list (list 1))]\n        [else (append (map (lambda (way) (cons 1 way)) (climb (- n 1)))\n                      (map (lambda (way) (cons 2 way)) (climb (- n 2))))]))',
  tests: [t('(climb 0)', 'no stairs', true), t('(climb 1)', 'one stair'), t('(climb 3)', 'three stairs', true), t('(climb 4)', 'four stairs'), t('(length (climb 10))', 'ten stairs: 89 ways')],
  hint: 'The first move is either 1 or 2. After a 1, what\'s left to do?',
  notes: 'An implicit graph: each node is the number of stairs left. For "every way", make each first choice, get every way to finish, and put the choice on the front with ~map~. With 0 stairs there\'s **one** way, doing nothing, so the base is ~(list empty)~.' });

write({ id: 'gr-perms', title: 'Every order', group, lec: [19, 20], rules: 'any',
  text: 'Write ~orders~, which consumes a list of different symbols and produces every order they can be put in. The answers can be in any order.',
  same: bag,
  fns: [{ name: 'orders', contract: '(listof Sym) -> (listof (listof Sym))' }],
  ref: ';; Produce every order of the symbols in los.\n;; orders: (listof Sym) -> (listof (listof Sym))\n;; Requires: the symbols are all different\n(define (orders los)\n  (cond [(empty? los) (list empty)]\n        [else\n         (foldr append empty\n                (map (lambda (x)\n                       (map (lambda (order) (cons x order))\n                            (orders (filter (lambda (y) (not (symbol=? x y)))\n                                            los))))\n                     los))]))',
  tests: [t('(orders empty)', 'nothing to order', true), t("(orders (list 'a))", 'one symbol'), t("(orders (list 'a 'b 'c))", 'three symbols', true), t("(length (orders (list 'a 'b 'c 'd 'e)))", 'five symbols: 120')],
  hint: 'Choose who goes first. Then you need every order of the ones that are left.',
  notes: 'The hardest one here, but it\'s built from pieces you\'ve already used: remove one symbol (~filter~), put it on the front of every answer (~map~), do that for each choice (~map~), and join the results (~append~).' });

G.AF_PROBLEMS = P;
})(typeof window !== 'undefined' ? window : globalThis);
