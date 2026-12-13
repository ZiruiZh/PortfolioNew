/* Practice final 1: the CS135 Fall 2026 self-check final. Questions, model answers and hidden tests.
   Marking is in exam-core.js. The PDF gives marks per part but no marking scheme, so the rules are our own. */
(function (G) {
'use strict';
const CS = G.CS;
const { show, listToArray, isList, isNum, Rat } = CS;
const { t, code, norm, sameBag, noEmpty } = G.ExamKit;

/* ---------------- definitions the exam supplies ---------------- */
const POINT = `;; Get the x coordinate from a Point.
;; get-x: Point -> Num
(define (get-x point) (first point))

;; Get the y coordinate from a Point.
;; get-y: Point -> Num
(define (get-y point) (second point))`;
const CARD = `(define (mk-card suit rank) (list suit rank))

;; Get the suit of a card
;; get-suit: Card -> Suit
(define (get-suit card) (first card))

;; Get the rank of a card
;; get-rank: Card -> Rank
(define (get-rank card) (second card))`;
const MYLISTS = `(define mylist1 (cons 1 (cons (cons 2 empty) (cons 3 (cons 4 empty)))))
(define mylist2 (list (list 1 2) (list 'a (list 'b)) empty))`;
const MYVSL = `(define my-vsl
  (list
   (list 1 (list 3 2))
   (list 3 (list 2 3))
   (list 2 (list 1 4 2))))`;
const NTEG = `(define nt-eg
  (list 6
        (list 8 9 3)
        (list 1
              (list 5 2)
              7)
        4))`;

/* ---------------- model answers ---------------- */
const REF = {
  'distance-sort': `(define (distance-sort lop)
  (local [;; Compute the square of the distance from the origin to p.
          ;; dist2: Point -> Num
          (define (dist2 p) (+ (sqr (get-x p)) (sqr (get-y p))))]
    (sort lop (lambda (p q) (< (dist2 p) (dist2 q))))))`,
  'same-ranks?': `;; Determine if card0 and card1 have the same rank.
;; same-ranks?: Card Card -> Bool
(define (same-ranks? card0 card1)
  (local [(define r0 (get-rank card0))
          (define r1 (get-rank card1))]
    (cond [(and (number? r0) (number? r1)) (= r0 r1)]
          [(and (symbol? r0) (symbol? r1)) (symbol=? r0 r1)]
          [else false])))`,
  'pairs': `;; Produce all pairs of cards in hand that have the same rank.
;; pairs: Hand -> (listof (list Card Card))
(define (pairs hand)
  (cond [(empty? hand) empty]
        [else (append (map (lambda (card) (list (first hand) card))
                           (filter (lambda (card) (same-ranks? (first hand) card))
                                   (rest hand)))
                      (pairs (rest hand)))]))`,
  'insert-vsl': `(define (insert-vsl point vsl)
  (cond [(empty? vsl) (list (list (get-x point) (list (get-y point))))]
        [(= (get-x point) (first (first vsl)))
         (cons (list (get-x point) (cons (get-y point) (second (first vsl))))
               (rest vsl))]
        [else (cons (first vsl) (insert-vsl point (rest vsl)))]))`,
  'build-vsl': `(define (build-vsl lop)
  (foldl insert-vsl empty lop))`,
  'lookup-vsl': `(define (lookup-vsl x vsl)
  (cond [(empty? vsl) empty]
        [(= x (first (first vsl))) (second (first vsl))]
        [else (lookup-vsl x (rest vsl))]))`,
  'nt-contains?': `(define (nt-contains? nt value)
  (cond [(number? nt) (= nt value)]
        [else (lnt-contains? nt value)]))

;; Determine if value is in any of the trees in lnt.
;; lnt-contains?: (listof NTree) Num -> Bool
(define (lnt-contains? lnt value)
  (cond [(empty? lnt) false]
        [else (or (nt-contains? (first lnt) value)
                  (lnt-contains? (rest lnt) value))]))`,
  'nt-depth': `(define (nt-depth nt)
  (cond [(number? nt) 0]
        [else (add1 (max-depth nt))]))

;; Compute the maximum depth of the trees in lnt, or 0 if there are none.
;; max-depth: (listof NTree) -> Nat
(define (max-depth lnt)
  (cond [(empty? lnt) 0]
        [else (max (nt-depth (first lnt)) (max-depth (rest lnt)))]))`,
  'nt-same?': `(define (nt-same? nt0 nt1)
  (cond [(and (number? nt0) (number? nt1)) (= nt0 nt1)]
        [(or (number? nt0) (number? nt1)) false]
        [else (lnt-same? nt0 nt1)]))

;; Determine if lnt0 and lnt1 have the same trees in the same order.
;; lnt-same?: (listof NTree) (listof NTree) -> Bool
(define (lnt-same? lnt0 lnt1)
  (cond [(and (empty? lnt0) (empty? lnt1)) true]
        [(or (empty? lnt0) (empty? lnt1)) false]
        [else (and (nt-same? (first lnt0) (first lnt1))
                   (lnt-same? (rest lnt0) (rest lnt1)))]))`,
  'zzz': `(define (zzz str)
  (length (filter (lambda (c) (or (char=? c #\\z) (char=? c #\\Z)))
                  (string->list str))))`,
  'interval': `(define (interval lon)
  (list (foldr min (first lon) lon)
        (foldr max (first lon) lon)))`,
  'de-dup': `(define (de-dup same? lst)
  (foldr (lambda (x done)
           (cond [(empty? done) (list x)]
                 [(same? x (first done)) done]
                 [else (cons x done)]))
         empty lst))`,
  'list<?': `(define (list<? lon0 lon1)
  (cond [(< (length lon0) (length lon1)) true]
        [(> (length lon0) (length lon1)) false]
        [else (foldr (lambda (x y later)
                       (cond [(< x y) true]
                             [(> x y) false]
                             [else later]))
                     false lon0 lon1)]))`,
  'opinion': `(define (opinion heard)
  (length (de-dup nt-same?
                  (sort (map (lambda (vs) (sort (second vs) <))
                             (build-vsl heard))
                        list<?))))`
};
const RANDOM_REF = '(build-list 100 (lambda (i) (add1 (random 100))))';

/* ---------------- comparisons where order doesn't matter ---------------- */
// each pair of cards in a fixed order, then the pairs in a fixed order
const samePairs = (a, b) => {
  const flat = v => isList(v) ? listToArray(v).map(x => isList(x) ? norm(x).map(show).join(' ') : show(x)).sort().join('|') : null;
  return flat(a) !== null && flat(a) === flat(b);
};
const sameVSL = (a, b) => {
  const flat = v => isList(v) ? listToArray(v).map(vs => {
    const e = isList(vs) ? listToArray(vs) : [];
    return e.length === 2 && isList(e[1]) ? show(e[0]) + ': ' + norm(e[1]).map(show).join(' ') : 'bad ' + show(vs);
  }).sort().join('|') : null;
  return flat(a) !== null && flat(a) === flat(b);
};
// the same points, at the same distances in the same order (so ties may come out either way)
const dist2 = p => { const e = isList(p) ? listToArray(p) : []; return e.length === 2 && e.every(isNum) ? e.map(CS.num.toF).reduce((s, x) => s + x * x, 0) : NaN; };
const sameByDistance = (a, b) => sameBag(a, b) && listToArray(a).map(dist2).join() === listToArray(b).map(dist2).join();
// 100 whole numbers from 1 to 100, not all the same: a mark for each
function judge100(run) {
  const runs = run(null, 25), lists = runs.map(v => isList(v) ? listToArray(v) : null), msgs = [];
  if (lists.some(l => !l)) return { got: 0, msgs: ['this produces `' + show(runs[0]).slice(0, 40) + '`, which isn\'t a list'] };
  let got = 0;
  if (lists.every(l => l.length === 100)) got++; else msgs.push('the list has ' + lists[0].length + ' elements, not 100');
  const all = [].concat(...lists), nums = all.every(v => v instanceof Rat && v.d === 1n);
  const distinct = new Set(all.map(show)).size, spread = lists[0].length < 2 || new Set(lists[0].map(show)).size > 1;
  if (nums && distinct > 1 && spread) got++; else msgs.push(!nums ? 'not every element is a whole number' : 'every element in the list is the same');
  const vals = nums ? all.map(v => Number(v.n)) : [], lo = Math.min(...vals), hi = Math.max(...vals);
  if (nums && vals.length >= 1000 && lo === 1 && hi === 100 && spread) got++; else if (nums && vals.length && spread) msgs.push('the numbers run from ' + lo + ' to ' + hi + ', not 1 to 100');
  return { got, msgs, good: 'Correct: 100 random numbers from 1 to 100.' };
}

/* ---------------- the questions ---------------- */
const QUESTIONS = [
  { n: 1, marks: 2, parts: [
    { id: '1', marks: 2, kind: 'pick', topic: 'sort',
      text: 'Two of the following statements are true. Choose the true statements. One point will be deducted for each false statement chosen.',
      options: ['Insertion sort is O(n log n) in the worst case.', 'It is not possible for insertion sort to be stable.', 'Merge sort is O(n log n) in the worst case.', 'It is not possible for merge sort to be stable.', 'Racket\'s built-in `sort` is stable.'],
      answer: [2, 4],
      why: 'Insertion sort is O(n²) in the worst case. Both insertion sort and merge sort can be written to be stable, by keeping the earlier element first on a tie.' }] },

  { n: 2, marks: 3, parts: [
    { id: '2', marks: 3, kind: 'match', topic: 'history',
      text: 'Consider the following list of major contributions to computer science. Match each contribution with the person who made it.',
      options: ['wrote articles explaining the operation and use of the Analytical Engine', 'developed a model of computation that used an unbounded "tape" and a finite control', 'constructed the first compiler while working for the American Navy', 'developed the λ calculus', 'developed Lisp, a predecessor of Racket', 'posed an important set of mathematical questions'],
      rows: ['Grace Hopper', 'John McCarthy', 'David Hilbert', 'Alan Turing', 'Alonzo Church', 'Ada Augusta Byron (also known as Ada Lovelace)'],
      answer: [2, 4, 5, 1, 3, 0] }] },

  { n: 3, marks: 5, intro: 'Suppose you are given the following definitions:\n```\n' + MYLISTS + '\n```', parts: [
    { id: '3a', marks: 1, kind: 'expr', topic: 'notation', defs: MYLISTS, text: 'Using the abbreviated list notation (i.e. `(list ...)`), give an equivalent expression for `mylist1`. Your expression must not contain `cons` or use quote notation.',
      want: 'mylist1', only: ['list', 'empty'], noQuote: 'all', model: '(list 1 (list 2) 3 4)' },
    { id: '3b', marks: 1, kind: 'expr', topic: 'notation', defs: MYLISTS, text: 'Using the constructor `cons`, give an equivalent expression for `mylist2`. Your expression must not contain `list` or use quote notation.',
      want: 'mylist2', only: ['cons', 'empty'], noQuote: 'lists', model: "(cons (cons 1 (cons 2 empty))\n      (cons (cons 'a (cons (cons 'b empty) empty))\n            (cons empty empty)))" },
    { id: '3c', marks: 1, kind: 'expr', topic: 'notation', defs: MYLISTS, text: 'What value does `(first (rest mylist1))` produce? You can use any notation.',
      want: '(first (rest mylist1))', value: true, model: '(list 2)' },
    { id: '3d', marks: 1, kind: 'expr', topic: 'notation', defs: MYLISTS, text: 'Write an expression using only `mylist2`, `first` and `rest` that produces the value `2`. You may use `first` and `rest` multiple times, if you wish.',
      want: '2', only: ['mylist2', 'first', 'rest'], noQuote: 'all', noLiterals: true, model: '(first (rest (first mylist2)))' },
    { id: '3e', marks: 1, kind: 'expr', topic: 'notation', defs: MYLISTS, text: "Write an expression using only `mylist2`, `first` and `rest` that produces the value `'b`. You may use `first` and `rest` multiple times, if you wish.",
      want: "'b", only: ['mylist2', 'first', 'rest'], noQuote: 'all', noLiterals: true, model: '(first (first (rest (first (rest mylist2)))))' }] },

  { n: 4, marks: 7, last: true, parts: [
    code('4', 7, 'opinion', `**This is the most difficult question on the exam. Attempt the other questions first.**

If a tree falls in the forest, and there's nobody there to hear, does it make a sound? This classic conundrum was coined by George Berkeley (1685-1753), bishop and influential Irish philosopher whose primary philosophical achievement is the advancement of what has come to be called subjective idealism. He wrote a number of works, of which the most widely read are Treatise Concerning the Principles of Human Knowledge (1710) and Three Dialogues between Hylas and Philonous (1713).

A forest contains T trees, numbered from 1 to T, and P people, numbered from 1 to P. Some trees fall, and different people hear them fall. We can express which people hear which tree fall as a list of pairs, where pair (i j) indicates that person i heard tree j fall. You can assume that this list will not contain duplicate pairs. For example, the list \`'((1 2) (3 3) (1 3) (2 2) (3 2) (2 4) (2 1))\` indicates that person 1 heard tree 2 fall, that person 3 heard tree 3 fall, etc.

Write a function \`opinion\` to determine how many different opinions are represented in a list. Two people hold the same opinion if and only if they hear exactly the same set of trees.
\`\`\`
(check-expect
 (opinion '((1 2) (3 3) (1 3) (2 2) (3 2) (2 4) (2 1)))
 2)
\`\`\`
To answer this **very difficult question that you should attempt last**, you may reuse functions written for other questions (you don't need to rewrite them).`,
      { topic: 'combine', tests: [
        t("(opinion '((1 2) (3 3) (1 3) (2 2) (3 2) (2 4) (2 1)))", 'the example from the question'),
        t('(opinion empty)', 'nobody heard anything'),
        t("(opinion '((5 8)))", 'one person, one tree'),
        t("(opinion '((1 4) (2 4) (3 4)))", 'everyone agrees'),
        t("(opinion '((1 1) (2 2) (3 3)))", 'everyone differs'),
        t("(opinion '((1 1) (1 2) (2 2) (2 1)))", 'the same trees in a different order'),
        t("(opinion '((1 1) (1 2) (2 1) (3 2)))", 'one person heard part of what another heard'),
        t("(opinion '((1 1) (1 2) (2 1) (2 3) (3 2) (3 3) (4 4) (4 1)))", 'the same number of trees, but different ones'),
        t("(opinion '((1 7) (2 3) (3 7) (4 3) (5 7) (6 9) (6 7)))", 'people who agree aren\'t next to each other'),
        t("(opinion '((10 12) (2 1) (2 12) (10 1) (7 12) (7 1) (3 5) (4 5) (9 11)))", 'larger numbers, in no particular order')],
        uses: ['build-vsl', 'insert-vsl', 'de-dup', 'list<?', 'nt-same?'],
        notes: 'Every step is already on the exam. The pairs are points, so `build-vsl` (7b) groups the trees by person. Sort each person\'s trees, so the same set always looks the same. Then sort those lists with `list<?` (9e) to put equal ones side by side, and count what `de-dup` (9d) leaves. A sorted list of numbers is also an NTree, so `nt-same?` (8c) can compare two of them.' })] },

  { n: 5, marks: 11, parts: [
    code('5', 11, 'distance-sort', `In class, we gave a data definition and helper functions for a \`Point\` in the plane.
\`\`\`
;; a Point is a (x,y) point in the Cartesian coordinate system
;; a Point is a (list Num Num)

${POINT}
\`\`\`
Write a function \`(distance-sort lop)\` that consumes a list of points and orders them according to increasing distance from the origin.
\`\`\`
(check-expect
 (distance-sort
  (list (list -2 3) (list 1 -1) (list 2 1) (list 0 0)))
 (list (list 0 0) (list 1 -1) (list 2 1) (list -2 3)))
\`\`\`
Remember that you can use **any** of the allowed constructs from the exam instructions.
\`\`\`
;; distance-sort: (listof Point) -> (listof Point)
\`\`\`
(The PDF prints \`-> Num\` here, which is a misprint: the function produces a list.)`,
      { topic: 'sort', given: POINT, same: sameByDistance, starter: ';; distance-sort: (listof Point) -> (listof Point)\n', tests: [
        t('(distance-sort (list (list -2 3) (list 1 -1) (list 2 1) (list 0 0)))', 'the example from the question'),
        t('(distance-sort empty)', 'no points'),
        t('(distance-sort (list (list 4 -7)))', 'one point'),
        t('(distance-sort (list (list 1 0) (list 0 2) (list 3 0)))', 'already in order'),
        t('(distance-sort (list (list 0 9) (list 5 5) (list 4 0) (list 1 1)))', 'in reverse order'),
        t('(distance-sort (list (list -5 -5) (list 3 3) (list -1 0)))', 'negative coordinates'),
        t('(distance-sort (list (list 3 3) (list 0 5) (list 4 1)))', 'adding x and y would give the wrong order'),
        t('(distance-sort (list (list 2 0) (list 1 2) (list 0 -2) (list 0 1)))', 'two points at the same distance'),
        t('(distance-sort (list (list 0.5 0.5) (list 0.1 0) (list -0.4 0.2)))', 'fractions')],
        notes: 'There is no need to write your own sort. Give `sort` a `lambda` that says when one point is closer than another. Comparing squared distances avoids `sqrt` and inexact numbers.' })] },

  { n: 6, marks: 13, intro: `In class, we gave a data definition and helper functions for a playing card.
\`\`\`
;; A Suit is (anyof 'spade 'heart 'diamond 'club)
;; A Rank is (anyof 2 3 4 5 6 7 8 9 10 'jack 'queen 'king 'ace)

;; A Card is a playing card with a suit and a rank
;; A Card is a (list Suit Rank)
${CARD}
\`\`\``, parts: [
    code('6a', 4, 'same-ranks?', `Write a predicate \`same-ranks?\` that compares two cards to determine if they have the same rank. **Include a purpose for your function.**
\`\`\`
(check-expect
 (same-ranks? (mk-card 'heart 10)
              (mk-card 'diamond 'ace))
 false)
(check-expect
 (same-ranks? (mk-card 'heart 'ace)
              (mk-card 'diamond 'ace))
 true)
\`\`\``,
      { topic: 'mixed', given: CARD, purpose: 1, tests: [
        t("(same-ranks? (list 'heart 10) (list 'diamond 'ace))", 'a number and a symbol'),
        t("(same-ranks? (list 'heart 'ace) (list 'diamond 'ace))", 'the same face card'),
        t("(same-ranks? (list 'spade 'king) (list 'club 4))", 'a symbol and a number'),
        t("(same-ranks? (list 'spade 7) (list 'club 7))", 'the same number'),
        t("(same-ranks? (list 'spade 7) (list 'spade 8))", 'different numbers, same suit'),
        t("(same-ranks? (list 'heart 'queen) (list 'heart 'jack))", 'different face cards, same suit'),
        t("(same-ranks? (list 'club 2) (list 'club 2))", 'the same card twice'),
        t("(same-ranks? (list 'club 'jack) (list 'heart 'jack))", 'another matching face card')],
        notes: 'A rank is sometimes a number and sometimes a symbol, so check both types before using `=` or `symbol=?`.' }),
    code('6b', 9, 'pairs', `Consider the following data definition, where the requirement means that no two cards in a Hand have the same Suit and Rank.
\`\`\`
;; A Hand is a (listof Card)
;; Requires: Each card is unique.
\`\`\`
A "pair" is a list of two cards with different suits but the same rank. Write a function \`pairs\` that consumes a \`Hand\` and produces a list of all pairs that can be constructed from the \`Hand\`. The order of pairs in the produced list is not important, and the order of cards in each pair is not important. **Include a contract for your function.**

The test case below illustrates what one possible solution would produce, but the order of pairs and cards produced by your solution can differ.
\`\`\`
(check-expect
 (pairs (list (mk-card 'heart 10) (mk-card 'heart 2)
              (mk-card 'club 2) (mk-card 'heart 3)
              (mk-card 'spade 2) (mk-card 'club '10)))
 (list (list (mk-card 'heart 10) (mk-card 'club '10))
       (list (mk-card 'heart 2) (mk-card 'club 2))
       (list (mk-card 'heart 2) (mk-card 'spade 2))
       (list (mk-card 'club 2) (mk-card 'spade 2))))
\`\`\``,
      { topic: 'allpairs', given: CARD, uses: ['same-ranks?'], same: samePairs,
        contract: { marks: 2, accept: ['Hand -> (listof (list Card Card))', 'Hand -> (listof (listof Card))'],
          types: { Suit: "(anyof 'spade 'heart 'diamond 'club)", Rank: "(anyof 2 3 4 5 6 7 8 9 10 'jack 'queen 'king 'ace)", Card: '(list Suit Rank)', Hand: '(listof Card)' }, params: ['hand'] },
        tests: [
        t("(pairs (list (list 'heart 10) (list 'heart 2) (list 'club 2) (list 'heart 3) (list 'spade 2) (list 'club 10)))", 'the example from the question'),
        t('(pairs empty)', 'an empty hand'),
        t("(pairs (list (list 'spade 'ace)))", 'one card'),
        t("(pairs (list (list 'spade 5) (list 'spade 6) (list 'heart 'king)))", 'no pairs'),
        t("(pairs (list (list 'spade 5) (list 'heart 5)))", 'one pair, side by side'),
        t("(pairs (list (list 'spade 'jack) (list 'heart 4) (list 'club 'queen) (list 'club 'jack)))", 'one pair, first and last'),
        t("(pairs (list (list 'spade 9) (list 'heart 9) (list 'club 9)))", 'three of a kind makes three pairs'),
        t("(pairs (list (list 'spade 'king) (list 'heart 'king) (list 'club 'king) (list 'diamond 'king)))", 'four of a kind makes six pairs'),
        t("(pairs (list (list 'spade 3) (list 'heart 'ace) (list 'club 3) (list 'diamond 'ace) (list 'club 8)))", 'two pairs mixed together')],
        notes: 'Pair the first card with every later card of the same rank, then do the same for the rest of the hand. Looking only at later cards stops a pair from turning up twice. No two cards are the same, so equal ranks already means different suits.' })] },

  { n: 7, marks: 17, intro: `The line segment between points (x₀, y₀) and (x₁, y₁) is vertical if x₀ = x₁. Given a list of unique points, i.e., no two points in the list are the same, we want to find all the vertical line segments. For each x value in the list, we want a list of y values for those points that share an x value. For example, given the list of points:
\`\`\`
(list (list 1 2) (list 3 3) (list 1 3) (list 2 2)
      (list 3 2) (list 2 4) (list 2 1))
\`\`\`
we see that the points \`(list 2 2)\`, \`(list 2 4)\`, and \`(list 2 1)\` are vertical. We will represent this relationship as a list with two elements, where the first element is the x value and the second element is a list of y values: \`(list 2 (list 1 4 2))\`.

The order of the list of y values doesn't matter. They can be in any order. We call this format for a set of vertical points a Vertical Stack (VS). We call a list of VS a Vertical Stack List (VSL).
\`\`\`
;; A Vertical Stack (VS) is a (list Num (listof Num))
;; A Vertical Stack List (VSL) is a (listof VS)
\`\`\`
The order of VS elements in a VSL doesn't matter, they can be in any order. For example, a VSL (one of many) corresponding to the list of points above is
\`\`\`
${MYVSL}
\`\`\`
We will use this example (\`my-vsl\`) throughout this question. The data definition for a \`Point\` is the same as the definition from class, which can also be found in Question 5 of this exam, with \`get-x\` and \`get-y\`.

We know in class we said never to use \`=\` to compare numbers that might be inexact, but you can assume it's safe to do so in this question.`, parts: [
    code('7a', 7, 'insert-vsl', `Write a function \`insert-vsl\` that consumes a point and a VSL and produces a new VSL with that point added.
\`\`\`
(check-expect
 (insert-vsl (list 3 4)
             (insert-vsl (list 4 1) my-vsl))
 (list (list 1 (list 3 2))
       (list 3 (list 4 2 3))
       (list 2 (list 1 4 2))
       (list 4 (list 1))))
\`\`\`
Remember that the order of the VS in a VSL is arbitrary, and that the order of y values in a VS is arbitrary. The example above illustrates the lists that our sample solution generates, but your solution need not generate lists in this order. You can assume that we will not insert a point already in the VSL.
\`\`\`
;; insert-vsl: Point VSL -> VSL
\`\`\``,
      { topic: 'assoc', given: POINT + '\n\n' + MYVSL, same: sameVSL, starter: ';; insert-vsl: Point VSL -> VSL\n', tests: [
        t('(insert-vsl (list 3 4) (list (list 1 (list 3 2)) (list 3 (list 2 3)) (list 2 (list 1 4 2)) (list 4 (list 1))))', 'the x value is in the middle'),
        t('(insert-vsl (list 4 1) (list (list 1 (list 3 2)) (list 3 (list 2 3)) (list 2 (list 1 4 2))))', 'a new x value'),
        t('(insert-vsl (list 5 6) empty)', 'into an empty VSL'),
        t('(insert-vsl (list 1 9) (list (list 1 (list 3 2)) (list 3 (list 2 3))))', 'the x value comes first'),
        t('(insert-vsl (list 2 0) (list (list 1 (list 3)) (list 2 (list 7))))', 'the x value comes last'),
        t('(insert-vsl (list 8 8) (list (list 2 (list 1))))', 'one VS, with a different x value'),
        t('(insert-vsl (list -1 5) (list (list 1 (list 5)) (list -1 (list -5))))', 'negative numbers'),
        t('(insert-vsl (list 3 1) (list (list 1 (list 3)) (list 2 (list 3))))', 'the x value only appears as a y value')],
        notes: 'This is adding to an association list, with x as the key. Match the first entry, add the y value to its list, and keep the rest. If you reach `empty`, the key is new.' }),
    code('7b', 5, 'build-vsl', `Write a function \`build-vsl\` that consumes a list of points and builds a VSL corresponding to those points.
\`\`\`
(check-expect
 (build-vsl (list (list 1 2) (list 3 3) (list 1 3) (list 2 2)
                  (list 3 2) (list 2 4) (list 2 1)))
 my-vsl)
\`\`\`
Remember that the order of the lists is arbitrary. Our sample solution generates \`my-vsl\` from this list of points, but your solution can generate any equivalent VSL. You may use \`insert-vsl\` from part a) of this question even if you did not complete that part of the question.
\`\`\`
;; build-vsl: (listof Point) -> VSL
\`\`\``,
      { topic: 'assoc', given: POINT + '\n\n' + MYVSL, uses: ['insert-vsl'], same: sameVSL, starter: ';; build-vsl: (listof Point) -> VSL\n', tests: [
        t('(build-vsl (list (list 1 2) (list 3 3) (list 1 3) (list 2 2) (list 3 2) (list 2 4) (list 2 1)))', 'the example from the question'),
        t('(build-vsl empty)', 'no points'),
        t('(build-vsl (list (list 4 4)))', 'one point'),
        t('(build-vsl (list (list 1 1) (list 2 1) (list 3 1)))', 'every x value is different'),
        t('(build-vsl (list (list 6 1) (list 6 2) (list 6 3)))', 'every x value is the same'),
        t('(build-vsl (list (list 0 5) (list 1 0) (list 0 -5)))', 'matching points that aren\'t next to each other')],
        notes: '`insert-vsl` already has the shape of a fold function: one element and the answer so far. `(foldr insert-vsl empty lop)` works just as well, because order doesn\'t matter.' }),
    code('7c', 5, 'lookup-vsl', `Write a function \`lookup-vsl\` that consumes an x value and a VSL, producing a list of y values for points with that x value.
\`\`\`
(check-expect (lookup-vsl 2 my-vsl) (list 1 4 2))
\`\`\`
\`\`\`
;; lookup-vsl: Num VSL -> (listof Num)
\`\`\``,
      { topic: 'assoc', given: POINT + '\n\n' + MYVSL, same: sameBag, starter: ';; lookup-vsl: Num VSL -> (listof Num)\n', tests: [
        t('(lookup-vsl 2 (list (list 1 (list 3 2)) (list 3 (list 2 3)) (list 2 (list 1 4 2))))', 'the example from the question (last in the list)'),
        t('(lookup-vsl 1 (list (list 1 (list 3 2)) (list 3 (list 2 3)) (list 2 (list 1 4 2))))', 'first in the list'),
        t('(lookup-vsl 3 (list (list 1 (list 3 2)) (list 3 (list 2 3)) (list 2 (list 1 4 2))))', 'in the middle'),
        t('(lookup-vsl 9 (list (list 1 (list 3 2)) (list 3 (list 2 3))))', 'no points with that x value'),
        t('(lookup-vsl 4 empty)', 'an empty VSL'),
        t('(lookup-vsl 7 (list (list 7 (list 0))))', 'one VS with one point')],
        notes: 'If no point has that x value, the list of y values is `empty`.' })] },

  { n: 8, marks: 19, intro: `Recall from class the definition of a tree of numbers (\`NTree\`):
\`\`\`
;; A tree of numbers (NTree) is one of
;; * Num
;; * (cons NTree (listof NTree))
\`\`\`
That is, an \`NTree\` is a number or a non-empty list of \`NTree\`. For example,
\`\`\`
${NTEG}
\`\`\``, parts: [
    code('8a', 6, 'nt-contains?', `Write a predicate \`(nt-contains? nt value)\` that consumes an \`NTree\` and a number. It produces \`true\` if the \`value\` is contained in the \`NTree\` and \`false\` otherwise.
\`\`\`
(check-expect (nt-contains? nt-eg 3) true)
(check-expect (nt-contains? nt-eg 9999999) false)
(check-expect (nt-contains? 1 1) true)
\`\`\`
\`\`\`
;; nt-contains?: NTree Num -> Bool
\`\`\``,
      { topic: 'trees', given: NTEG, valid: a => noEmpty(a[0]), starter: ';; nt-contains?: NTree Num -> Bool\n', tests: [
        t('(nt-contains? (list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4) 3)', 'inside a subtree'),
        t('(nt-contains? (list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4) 9999999)', 'not in the tree'),
        t('(nt-contains? 1 1)', 'the tree is just that number'),
        t('(nt-contains? 1 2)', 'the tree is just a different number'),
        t('(nt-contains? (list 6 (list 8 9 3) 4) 6)', 'the first number'),
        t('(nt-contains? (list 6 (list 8 9 3) 4) 4)', 'after a subtree'),
        t('(nt-contains? (list 1 (list 2 (list 3 (list 4)))) 4)', 'in the deepest subtree'),
        t('(nt-contains? (list (list (list 5))) 5)', 'nested lists with one number'),
        t('(nt-contains? (list (list 1 2) (list 3 4) (list 5 6)) 7)', 'only subtrees, not found'),
        t('(nt-contains? (list 0 (list 10 -1)) 1)', 'close, but not found')],
        notes: 'A tree is a number or a list of trees, so write one function for each and let them call each other.' }),
    code('8b', 6, 'nt-depth', `The depth of an \`NTree\` consisting of a number alone is zero. Otherwise, the depth of an \`NTree\` is one plus the maximum depth of its subtrees. Write a function \`(nt-depth nt)\` that consumes an \`NTree\` and produces its depth.
\`\`\`
(check-expect (nt-depth nt-eg) 3)
(check-expect (nt-depth (list 10 11 12)) 1)
(check-expect (nt-depth 1) 0)
\`\`\`
\`\`\`
;; nt-depth: NTree -> Nat
\`\`\``,
      { topic: 'trees', given: NTEG, valid: a => noEmpty(a[0]), starter: ';; nt-depth: NTree -> Nat\n', tests: [
        t('(nt-depth (list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4))', 'the example from the question'),
        t('(nt-depth (list 10 11 12))', 'a flat list'),
        t('(nt-depth 1)', 'just a number'),
        t('(nt-depth (list 7))', 'a list of one number'),
        t('(nt-depth (list (list (list (list 5)))))', 'nested four deep'),
        t('(nt-depth (list (list (list 1)) 2 3))', 'the deepest subtree comes first'),
        t('(nt-depth (list 1 2 (list 3 (list 4 (list 5 (list 6))))))', 'the deepest subtree comes last'),
        t('(nt-depth (list (list 1) (list 2) (list 3)))', 'several subtrees of the same depth')],
        notes: 'The tree function adds one. The list function takes the largest depth and adds nothing.' }),
    code('8c', 7, 'nt-same?', `Write a predicate \`(nt-same? nt0 nt1)\` that determines if two NTrees are "the same", i.e. equal. To be more precise, two NTrees are the same if and only if they are the same number or if they have the same subtrees in the same order.
\`\`\`
(check-expect (nt-same? nt-eg nt-eg) true)
(check-expect (nt-same? (list 2 3) (list 2 3)) true)
(check-expect (nt-same? (list 2 3) (list 2 3 4)) false)
(check-expect (nt-same? (list 1 (list 2 3) 4) 6) false)
\`\`\`
\`\`\`
;; nt-same?: NTree NTree -> Bool
\`\`\``,
      { topic: 'trees', given: NTEG, valid: a => a.every(noEmpty), starter: ';; nt-same?: NTree NTree -> Bool\n', tests: [
        t('(nt-same? (list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4) (list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4))', 'two equal trees'),
        t('(nt-same? (list 2 3) (list 2 3))', 'two equal flat lists'),
        t('(nt-same? (list 2 3) (list 2 3 4))', 'the second is longer'),
        t('(nt-same? (list 2 3 4) (list 2 3))', 'the first is longer'),
        t('(nt-same? (list 1 (list 2 3) 4) 6)', 'a list and a number'),
        t('(nt-same? 6 (list 6))', 'a number and a list holding it'),
        t('(nt-same? 5 5)', 'the same number'),
        t('(nt-same? 5 6)', 'different numbers'),
        t('(nt-same? (list 1 2 3) (list 3 2 1))', 'the same numbers in a different order'),
        t('(nt-same? (list 1 (list 2 3)) (list (list 1 2) 3))', 'the same numbers, nested differently'),
        t('(nt-same? (list 1 (list 2 (list 3))) (list 1 (list 2 (list 4))))', 'a difference deep inside'),
        t('(nt-same? (list (list 1) (list (list 2))) (list (list 1) (list (list 2))))', 'equal trees made of subtrees')],
        notes: 'There are three cases for the trees: two numbers, one of each, two lists. There are three more for the lists: both empty, one empty, neither.' })] },

  { n: 9, marks: 23, intro: 'You cannot use any kind of recursion, including mutual recursion, to answer any of the parts of this question. For this question only, you cannot reuse functions written elsewhere in the exam. Apart from these restrictions, you can use any of the allowed constructs listed in the instructions, **especially** the abstract list functions.', parts: [
    { id: '9a', marks: 3, kind: 'sim', topic: 'random', noRec: true, judge: judge100, text: 'Write an expression that generates a list of 100 random numbers between 1 and 100.', model: RANDOM_REF,
      notes: '`(random 100)` produces 0 to 99, so add 1. `build-list` ignores its position here, but the `lambda` must still take it.' },
    code('9b', 5, 'zzz', `Write a function \`zzz\` that consumes a string and counts the number of times the character "z" or "Z" appears in it (i.e., both lower and upper case). Remember that you are limited to the list of allowed constructs.
\`\`\`
(check-expect (zzz "I'm lazy. I need to sleep... ZZZZ") 5)
\`\`\`
\`\`\`
;; zzz: Str -> Nat
\`\`\``,
      { topic: 'strings', noRec: true, starter: ';; zzz: Str -> Nat\n', tests: [
        t('(zzz "I\'m lazy. I need to sleep... ZZZZ")', 'the example from the question'),
        t('(zzz "")', 'the empty string'),
        t('(zzz "hello")', 'no z at all'),
        t('(zzz "z")', 'one lower-case z'),
        t('(zzz "Zoo")', 'one upper-case Z, at the start'),
        t('(zzz "zZz")', 'nothing but z and Z'),
        t('(zzz "buzz Pizza")', 'double z in two words')],
        notes: 'Convert to a list of characters, keep the ones you want with `filter`, and take the `length`.' }),
    code('9c', 5, 'interval', `We define the "interval" of a non-empty list of numbers as a list with two elements: The first element is the minimum value in the list; the second element is the maximum value in the list. Write a function \`interval\` that consumes a list of numbers and produces its interval.
\`\`\`
(check-expect (interval (list -4 3 19 2 8 -11 7)) (list -11 19))
\`\`\`
\`\`\`
;; interval: (listof Num) -> (list Num Num)
;; Requires: list is not empty
\`\`\``,
      { topic: 'alf', noRec: true, starter: ';; interval: (listof Num) -> (list Num Num)\n;; Requires: list is not empty\n', tests: [
        t('(interval (list -4 3 19 2 8 -11 7))', 'the example from the question'),
        t('(interval (list 5))', 'one number'),
        t('(interval (list 1 2 3 4))', 'in increasing order'),
        t('(interval (list 9 6 2))', 'in decreasing order'),
        t('(interval (list -3 -8 -5))', 'all negative (a base of 0 breaks this)'),
        t('(interval (list 12 40 33))', 'all positive (a base of 0 breaks this)'),
        t('(interval (list 4 4 4))', 'all equal'),
        t('(interval (list 0.5 -2.5 1))', 'fractions')],
        notes: 'Start each fold from `(first lon)`, not 0: zero may not be in the list.' }),
    code('9d', 5, 'de-dup', `Write a function \`de-dup\` that consumes an equality predicate and a list, producing a de-duplicated list. You can assume the list is ordered so that all equal elements are adjacent, i.e., you do not need to sort the list as part of your answer.
\`\`\`
(check-expect (de-dup = (list 1 2 2 3 3 3 4 4 4 4))
              (list 1 2 3 4))
(check-expect (de-dup string=?
                      (list "a" "a" "the" "me" "me" "U"))
              (list "a" "the" "me" "U"))
\`\`\`
\`\`\`
;; de-dup: (X X -> Bool) (listof X) -> (listof X)
\`\`\`
(The PDF prints the first type as \`(X -> Bool)\`, which is a misprint: an equality predicate consumes two values.)`,
      { topic: 'alf', noRec: true, starter: ';; de-dup: (X X -> Bool) (listof X) -> (listof X)\n', tests: [
        t('(de-dup = (list 1 2 2 3 3 3 4 4 4 4))', 'the first example'),
        t('(de-dup string=? (list "a" "a" "the" "me" "me" "U"))', 'the second example'),
        t('(de-dup = empty)', 'the empty list'),
        t('(de-dup symbol=? (list \'x))', 'one element'),
        t('(de-dup = (list 7 7 7))', 'every element equal'),
        t('(de-dup = (list 3 1 2))', 'nothing to remove'),
        t('(de-dup symbol=? (list \'a \'b \'b))', 'the duplicates come last'),
        t('(de-dup char=? (list #\\a #\\a #\\b))', 'the duplicates come first')],
        notes: 'Fold from the right and compare each element with the first of the answer so far. Check for `empty` before you look at its first element.' }),
    code('9e', 5, 'list<?', `Write a predicate \`list<?\` that compares two lists of numbers to determine if the first is "less than" the second. Lists are compared first by length and then by element lexicographically. If one list is shorter than the other, then the shorter list is less than the longer list. Otherwise, the lists are compared element by element from left to right to find the first element that is different. If the value of this element in the first list is less than the value of this element in the second list, then the first list is less than the second. If the elements are all the same, the lists are equal, and neither is less than the other.
\`\`\`
(check-expect (list<? (list 2 3) (list 1 2 4)) true)
(check-expect (list<? (list 1 2 3) empty) false)
(check-expect (list<? (list 1 2 3) (list 1 2 4)) true)
(check-expect (list<? (list 1 2 3) (list 1 2 3)) false)
(check-expect (list<? (list 1 3 4) (list 1 2 4)) false)
(check-expect (list<? (list 1 2 4) (list 1 3 4)) true)
\`\`\`
\`\`\`
;; list<?: (listof Num) (listof Num) -> Bool
\`\`\``,
      { topic: 'alf', noRec: true, starter: ';; list<?: (listof Num) (listof Num) -> Bool\n', tests: [
        t('(list<? (list 2 3) (list 1 2 4))', 'the first is shorter'),
        t('(list<? (list 1 2 3) empty)', 'the second is empty'),
        t('(list<? empty (list 0))', 'the first is empty'),
        t('(list<? empty empty)', 'both are empty'),
        t('(list<? (list 1 2 3) (list 1 2 4))', 'smaller at the last element'),
        t('(list<? (list 1 2 3) (list 1 2 3))', 'equal lists'),
        t('(list<? (list 1 3 4) (list 1 2 4))', 'larger in the middle'),
        t('(list<? (list 1 2 4) (list 1 3 4))', 'smaller in the middle'),
        t('(list<? (list 1 9 9) (list 2 0 0))', 'the first difference decides: smaller, then larger'),
        t('(list<? (list 2 0 0) (list 1 9 9))', 'the first difference decides: larger, then smaller'),
        t('(list<? (list 9 9) (list 1 1 1))', 'the first is shorter but has larger numbers')],
        notes: 'After comparing lengths, `foldr` can walk both lists at once. Folding from the right lets the leftmost difference have the final say.' })] }
];

G.addExam({ id: '2026', title: 'Fall 2026 self-check', minutes: 150, QUESTIONS, REF, givens: [POINT, CARD, MYLISTS, MYVSL, NTEG],
  blurb: 'The course\'s own example final, copied from the PDF.',
  about: 'Lists, association lists, trees, strings and abstract list functions.',
  scheme: ['The PDF gives the marks for each question but no marking scheme, so these rules are this page\'s own.', 'Recursion in Question 9 earns 0.'] });
})(typeof window !== 'undefined' ? window : globalThis);
