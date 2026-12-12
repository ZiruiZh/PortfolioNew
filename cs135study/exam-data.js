/* The CS135 Fall 2026 self-check final: questions, model answers, hidden tests and marking.
   Needs lab-engine.js. The page itself is exam.html.
   The PDF gives marks per part but no marking scheme, so the rules in "marking" below are our own. */
(function (G) {
'use strict';
const CS = G.CS;
const { read, show, listToArray, isList, isNum, Rat, Pair, EMPTY } = CS;
const t = (call, label) => ({ call, label });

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
const key = (a, b) => { const x = show(a), y = show(b); return x < y ? -1 : x > y ? 1 : 0; };
const norm = v => listToArray(v).slice().sort(key);
const sameBag = (a, b) => isList(a) && isList(b) && norm(a).map(show).join('|') === norm(b).map(show).join('|');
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
const noEmpty = v => !(isList(v)) || (v !== EMPTY && listToArray(v).every(noEmpty));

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
    tip: 'Write the plan as a chain of steps in words, then match each step to a function you already have.' }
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
  'l09-3': ['L09.3', 'Appending one list to another'],
  'l11-1': ['L11.1', 'A list of points: polygon perimeter'],
  'l11-3': ['L11.3', 'Subsets: solve the rest, then expand with the first'],
  'l12-3': ['L12.3', 'Converting between strings and lists of characters'],
  'l12-4': ['L12.4', 'Processing strings as lists of characters'],
  'l12-6': ['L12.6', 'The dictionary abstract data type'],
  'l12-7': ['L12.7', 'Association lists'],
  'l14-5': ['L14.5', 'Mutual recursion'],
  'l14-6': ['L14.6', 'Merge sort'],
  'l15-1': ['L15.1', 'Nested lists as trees: NTree'],
  'l15-2': ['L15.2', 'The NTree question bank'],
  'l15-4': ['L15.4', 'Atoms and (listof Any)'],
  'l15-5': ['L15.5', 'Reading quote notation'],
  'l17-5': ['L17.5', 'filter'],
  'l17-6': ['L17.6', 'Reading contracts for higher-order functions'],
  'l18-4': ['L18.4', 'Stable sorting'],
  'l18-5': ['L18.5', 'Sorting on several keys'],
  'l18-6': ['L18.6', 'The built-in sort'],
  'l19-1': ['L19.1', 'The five abstract list functions'],
  'l19-2': ['L19.2', 'build-list'],
  'l19-4': ['L19.4', 'foldr'],
  'l19-5': ['L19.5', 'Building lists with foldr'],
  'l19-7': ['L19.7', 'Combining them'],
  'l19-8': ['L19.8', '"Without recursion", and stepping'],
  'l21-3': ['L21.3', 'Using random'],
  'l22-1': ['L22.1', 'Calculation'],
  'l22-2': ['L22.2', 'Hilbert\'s three questions'],
  'l22-3': ['L22.3', 'The lambda calculus'],
  'l22-4': ['L22.4', 'The birth of computer science, and programming'],
  'l23-1': ['L23.1', 'Turing machines']
};
const LABS = {
  r09: 'A precise contract',
  r16: 'first, rest and friends',
  r17: 'Scoring a hand',
  r21: 'Sort by length (stable)',
  r31: 'Symmetric difference',
  r42: 'All pairs',
  r43: 'Lists of lists',
  r44: 'Counting a character',
  r46: 'Replace the spaces',
  r48: 'Bump a count',
  r49: 'Word counts',
  r58: 'Every string, however deep',
  r59: 'A new operator for eval',
  r60: 'Quoted lists',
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
  r82: 'Random in a range',
  r83: 'Chance',
  r84: 'Who was it?',
  r85: 'Turing machines'
};

/* ---------------- the questions ---------------- */
const CONSTRUCTS = `( ) [ ] + - * / = < > <= >= ; '
abs acos add1 and append asin atan boolean? build-list char? char=?
char<? check-expect check-within cond cons cons? cos define e else
empty empty? even? exp expt false filter first foldl foldr inexact?
lambda length list list? local log map max min not number? odd? or
pi quotient random remainder rest reverse second sin sort sqr sqrt
string? string=? string<? string->list list->string string-append
sub1 symbol? symbol=? tan third true zero?`;

const code = (id, marks, name, text, o) => Object.assign({ id, marks, kind: 'code', name, text, starter: '', given: '', uses: [] }, o);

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
      people: ['Grace Hopper', 'John McCarthy', 'David Hilbert', 'Alan Turing', 'Alonzo Church', 'Ada Augusta Byron (also known as Ada Lovelace)'],
      answer: [2, 4, 5, 1, 3, 0] }] },

  { n: 3, marks: 5, intro: 'Suppose you are given the following definitions:\n```\n' + MYLISTS + '\n```', parts: [
    { id: '3a', marks: 1, kind: 'expr', topic: 'notation', text: 'Using the abbreviated list notation (i.e. `(list ...)`), give an equivalent expression for `mylist1`. Your expression must not contain `cons` or use quote notation.',
      want: 'mylist1', only: ['list', 'empty'], noQuote: 'all', model: '(list 1 (list 2) 3 4)' },
    { id: '3b', marks: 1, kind: 'expr', topic: 'notation', text: 'Using the constructor `cons`, give an equivalent expression for `mylist2`. Your expression must not contain `list` or use quote notation.',
      want: 'mylist2', only: ['cons', 'empty'], noQuote: 'lists', model: "(cons (cons 1 (cons 2 empty))\n      (cons (cons 'a (cons (cons 'b empty) empty))\n            (cons empty empty)))" },
    { id: '3c', marks: 1, kind: 'expr', topic: 'notation', text: 'What value does `(first (rest mylist1))` produce? You can use any notation.',
      want: '(first (rest mylist1))', value: true, model: '(list 2)' },
    { id: '3d', marks: 1, kind: 'expr', topic: 'notation', text: 'Write an expression using only `mylist2`, `first` and `rest` that produces the value `2`. You may use `first` and `rest` multiple times, if you wish.',
      want: '2', only: ['mylist2', 'first', 'rest'], noQuote: 'all', noLiterals: true, model: '(first (rest (first mylist2)))' },
    { id: '3e', marks: 1, kind: 'expr', topic: 'notation', text: "Write an expression using only `mylist2`, `first` and `rest` that produces the value `'b`. You may use `first` and `rest` multiple times, if you wish.",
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
          types: { Suit: "(anyof 'spade 'heart 'diamond 'club)", Rank: "(anyof 2 3 4 5 6 7 8 9 10 'jack 'queen 'king 'ace)", Card: '(list Suit Rank)', Hand: '(listof Card)' } },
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
    { id: '9a', marks: 3, kind: 'random', topic: 'random', text: 'Write an expression that generates a list of 100 random numbers between 1 and 100.', model: RANDOM_REF,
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

const PARTS = new Map();
QUESTIONS.forEach(q => q.parts.forEach((p, i) => { p.q = q.n; p.letter = q.parts.length > 1 ? p.id.slice(-1) : ''; PARTS.set(p.id, p); }));
// which part each required function belongs to
const HOME = {}; PARTS.forEach(p => { if (p.kind === 'code') HOME[p.name] = p.id; });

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

/* ---------------- marking ---------------- */
const BANS = ['char<=?', 'char>?', 'char>=?', 'string<=?', 'string>?', 'string>=?'];
const half = x => Math.round(x * 2) / 2;
const listing = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const REFPOOL = new Map(); Object.values(REF).forEach(src => defsOf(src).forEach((d, n) => REFPOOL.set(n, d)));
// definitions the exam supplies, for borrowed functions that rely on them
const GIVENS = defsOf([POINT, CARD, MYLISTS, MYVSL, NTEG].join('\n'));
const specs = new Map();
function specFor(part) {
  if (specs.has(part.id)) return specs.get(part.id);
  const given = part.given ? oneLine(part.given) + ' ' : '';
  const s = supportFor(REF[part.name], [defsOf(part.given), GIVENS, REFPOOL]);
  const extra = s.names.filter(n => !defsOf(part.given).has(n));
  const ref = given + extra.map(n => (GIVENS.get(n) || REFPOOL.get(n)).text).join(' ') + '\n' + REF[part.name];
  const spec = { id: 'final-' + part.id, kind: 'write', isl: true, level: 23, title: part.name, fns: [{ name: part.name }], ref, tests: part.tests, same: part.same, valid: part.valid,
    rules: part.noRec ? 'none' : 'any', bans: BANS, banWhy: 'it isn\'t on this exam\'s list of allowed constructs.' };
  specs.set(part.id, spec);
  return spec;
}
// Passing tests that a constant answer such as false would also pass earn nothing.
function freeTests(tests) {
  const count = {}; tests.forEach(x => { count[x.expected] = (count[x.expected] || 0) + 1; });
  const most = Math.max(...Object.values(count));
  return most > 1 ? most : 0;
}
function testFraction(tests) {
  const free = freeTests(tests), passed = tests.filter(x => x.pass).length;
  return Math.max(0, (passed - free) / (tests.length - free));
}
// Other answers this one may call: not from other questions for Question 9, as the exam says.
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
function commentLines(src) { return src.split('\n').filter(l => /^\s*;/.test(l)).map(l => l.replace(/^\s*;+\s?/, '').trim()).filter(Boolean); }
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
  const cmp = CS.compareContract(pc, c.accept, c.types, ['hand']);
  if (cmp.ok && !pc.notes.length) return { got: c.marks, msg: 'The contract is right.' };
  return { got: c.marks / 2, msg: cmp.ok ? pc.notes[0] : 'The contract isn\'t quite right. A precise one is `' + part.name + ': ' + c.accept[0] + '`.' };
}

function markCode(part, answers) {
  const raw = answers[part.id] || '';
  const bonus = (part.purpose || 0) + (part.contract ? part.contract.marks : 0), max = part.marks - bonus;
  const out = { got: 0, max: part.marks, lost: [], notes: [], code: { got: 0, max } };
  if (isBlank(raw)) out.blank = true;
  if (bonus) {
    const m = out.blank && !commentLines(raw).length ? { got: 0, msg: '' } : part.purpose ? markPurpose(part, raw) : markContract(part, raw);
    out.recipe = { got: m.got, max: bonus, msg: m.msg };
    if (m.got < bonus) out.lost.push({ why: out.blank ? 'blank' : 'recipe', marks: bonus - m.got });
  }
  if (out.blank) { out.lost.push({ why: 'blank', marks: max }); out.got = out.recipe ? out.recipe.got : 0; out.summary = 'No answer.'; return out; }
  let src = raw, off = 0;
  const fixed = fixBrackets(raw);
  if (fixed) { src = fixed; off = 1; }
  // first with the functions you wrote elsewhere, then with correct ones: a mistake is only paid for once
  const mine = otherAnswers(part, answers), model = new Map(Array.from(REFPOOL).filter(([n]) => n !== part.name && (!part.noRec || (HOME[n] && PARTS.get(HOME[n]).q === part.q))));
  const score = r => r.tests && r.tests.length ? testFraction(r.tests) : 0;
  let r = runCode(part, src, [mine]);
  if (score(r) < 1) {
    const r2 = runCode(part, src, [model, mine]);
    if (score(r2) > score(r)) {
      const names = r2.borrowed.filter(n => REF[n]);
      r = r2; if (names.length) out.notes.push('Marked using our ' + listing(names.map(n => '`' + n + '`')) + ', so a problem there isn\'t counted twice.');
    }
  }
  const f = score(r);
  out.result = r;
  let got = max * f, why = null;
  if (!r.tests.length) { why = r.verdict === 'syntax' ? 'syntax' : r.verdict === 'missing' ? 'missing' : 'crash'; }
  else if (f < 1) { const bad = r.tests.filter(x => !x.pass); why = bad.filter(x => x.error).length * 2 > bad.length ? 'crash' : 'wrong'; got = Math.min(half(got), max - 0.5); }
  if (why) out.lost.push({ why, marks: max - got });
  const stray = part.noRec && r.error && /^(\S+): this (function|variable) is not defined/.exec(r.error.msg);
  if (stray && PARTS.get(HOME[stray[1]])) out.notes.push('`' + stray[1] + '` is from another question. Question 9 doesn\'t let you reuse those.');
  const rules = (r.issues || []).filter(i => i.sev === 'error' && (i.cat === 'restriction' || (i.cat === 'rules' && part.noRec)));
  if (got && rules.length) {
    const cut = rules.some(i => i.cat === 'rules') ? 0 : half(got / 2);
    out.lost.push({ why: 'rules', marks: got - cut }); got = cut;
  }
  rules.forEach(i => out.notes.push(i.msg));
  if (off) { const cut = Math.min(off, got); if (cut) out.lost.push({ why: 'syntax', marks: cut }); got -= cut; out.notes.push('The brackets didn\'t match. It was marked with them fixed' + (cut ? ', for 1 mark off.' : '.')); }
  (r.issues || []).filter(i => i.cat === 'efficiency' && i.sev === 'error').forEach(i => out.notes.push(i.msg + ' (No marks off: the question doesn\'t ask for speed.)'));
  out.code = { got, max };
  out.got = got + (out.recipe ? out.recipe.got : 0);
  const n = r.tests.length, k = r.tests.filter(x => x.pass).length;
  out.summary = n ? (k === n ? 'All ' + n + ' tests pass.' : k + ' of ' + n + ' tests pass' + (k && !f ? ', no more than one fixed answer would.' : '.')) : r.summary + '.';
  return out;
}

function markExpr(part, answers) {
  const raw = (answers[part.id] || '').trim(), out = { got: 0, max: part.marks, lost: [], notes: [] };
  const lose = (why, msg, marks) => { out.lost.push({ why, marks: marks || part.marks }); out.summary = msg; return out; };
  if (isBlank(raw)) { out.blank = true; return lose('blank', 'No answer.'); }
  if (part.value) {
    const g = CS.grade.gradeValue({ defs: MYLISTS, isl: true, parts: [{ expr: part.want }] }, [raw]).parts[0];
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
  const L = CS.loadProgram(MYLISTS, { isl: true });
  const ev = s => { try { L.I.resetBudget(1e5); return L.I.evalSource(s); } catch (e) { return e; } };
  const v = ev(src), want = ev(part.want);
  if (v instanceof Error) return lose('crash', 'This causes an error: ' + v.message);
  if (!CS.sameResult(v, want)) return lose('wrong', 'This produces `' + show(v) + '`, not `' + show(want) + '`.');
  if (off) { out.got = part.marks - off; return lose('syntax', 'Right, but the brackets don\'t match.', off); }
  out.got = part.marks; out.summary = 'Correct.'; return out;
}

function markRandom(part, answers) {
  const raw = answers[part.id] || '', out = { got: 0, max: part.marks, lost: [], notes: [] };
  const lose = (why, msg, got) => { out.got = got || 0; out.lost.push({ why, marks: part.marks - out.got }); out.summary = msg; return out; };
  if (isBlank(raw)) { out.blank = true; return lose('blank', 'No answer.'); }
  let src = raw, off = 0;
  const fixed = fixBrackets(raw); if (fixed) { src = fixed; off = 1; }
  const runs = [];
  for (let k = 0; k < 25; k++) {
    const I = new CS.Interp({ isl: true }); let last;
    try { I.load(src); I.resetBudget(2e5); I.runProgram((n, v) => { last = v; }); if (last === undefined) I.vals.forEach(v => { last = v; }); }
    catch (e) { const x = e instanceof CS.BSLError ? e : CS.wrapJsError(e); return lose(x.kind === 'runtime' ? 'crash' : 'syntax', 'This causes an error: ' + x.message); }
    if (last === undefined) return lose('wrong', 'This doesn\'t produce a value.');
    runs.push(last);
    if (k === 0) {
      const an = I.an, spec = { isl: true, level: 23, bans: BANS, rules: 'none', fns: [] };
      const hit = CS.grade.lintRestrictions(src, an, spec).concat(CS.grade.lintRecursion(src, an, spec)).find(i => i.sev === 'error');
      if (hit) out.notes.push(hit.msg), out.broke = hit.cat;
    }
  }
  const lists = runs.map(v => isList(v) ? listToArray(v) : null);
  if (lists.some(l => !l)) return lose('wrong', 'This produces `' + show(runs[0]).slice(0, 40) + '`, not a list.');
  let got = 0; const msgs = [];
  if (lists.every(l => l.length === 100)) got++; else msgs.push('the list has ' + lists[0].length + ' elements, not 100');
  const all = [].concat(...lists), nums = all.every(v => v instanceof Rat && v.d === 1n);
  const distinct = new Set(all.map(show)).size, spread = lists[0].length < 2 || new Set(lists[0].map(show)).size > 1;
  if (nums && distinct > 1 && spread) got++; else msgs.push(!nums ? 'not every element is a whole number' : 'every element in the list is the same');
  const vals = nums ? all.map(v => Number(v.n)) : [], lo = Math.min(...vals), hi = Math.max(...vals);
  if (nums && vals.length >= 1000 && lo === 1 && hi === 100 && spread) got++; else if (nums && vals.length && spread) msgs.push('the numbers run from ' + lo + ' to ' + hi + ', not 1 to 100');
  if (out.broke) got = out.broke === 'rules' ? 0 : half(got / 2);
  if (off && got) { got = Math.max(0, got - off); out.notes.push('The brackets didn\'t match. It was marked with them fixed, for 1 mark off.'); }
  if (got === part.marks) { out.got = got; out.summary = 'Correct: 100 random numbers from 1 to 100.'; return out; }
  return lose(out.broke ? 'rules' : msgs.length ? 'wrong' : 'syntax', msgs.length ? 'Not quite: ' + msgs.join(', and ') + '.' : 'Right numbers, with a problem below.', got);
}

function markPick(part, answers) {
  const a = answers[part.id] || [], right = a.filter(i => part.answer.includes(i)).length, wrong = a.length - right;
  const got = Math.max(0, right - wrong), out = { got, max: part.marks, lost: [], notes: [] };
  if (!a.length) out.blank = true;
  if (got < part.marks) out.lost.push({ why: a.length ? 'wrong' : 'blank', marks: part.marks - got });
  out.summary = !a.length ? 'No answer.' : right + ' true statement' + (right === 1 ? '' : 's') + ' chosen' + (wrong ? ', minus ' + wrong + ' for a false one' + (wrong > 1 ? ' each' : '') : '') + '.';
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
    return { code: markCode, expr: markExpr, random: markRandom, pick: markPick, match: markMatch }[part.kind](part, answers);
  } catch (e) {
    if (G.console) console.error(e);
    return { got: 0, max: part.marks, lost: [{ why: 'syntax', marks: part.marks }], notes: [], summary: 'This couldn\'t be marked automatically (' + e.message + '). Set the mark yourself.' };
  }
}
const answered = (id, answers) => {
  const p = PARTS.get(id), a = answers[id];
  if (p.kind === 'pick') return !!(a && a.length);
  if (p.kind === 'match') return !!a && p.answer.every((x, i) => a[i] !== undefined && a[i] !== null);
  return !isBlank(a || '');
};
const model = p => p.kind === 'code' ? REF[p.name] : p.model;

G.EXAM = { id: 'final-2026', minutes: 150, total: 100, QUESTIONS, PARTS, TOPICS, READS, LABS, CONSTRUCTS, REF, mark, answered, model, specFor, oneLine, fixBrackets, isBlank };
})(typeof window !== 'undefined' ? window : globalThis);
