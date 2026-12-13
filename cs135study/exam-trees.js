/* Practice final 2: binary trees, general trees and directed graphs. Written for this site in the style of the
   course. Questions, model answers and hidden tests; marking is in exam-core.js. */
(function (G) {
'use strict';
const CS = G.CS;
const { show, listToArray, isList, isNum, EMPTY } = CS;
const { t, code, sameBag, noEmpty, treePicture, graphPicture } = G.ExamKit;
const N = v => CS.num.toF(v);

/* ---------------- definitions the exam supplies ---------------- */
const BT = `(define (mk-node label left right) (list label left right))
(define (get-label bt) (first bt))
(define (get-left bt) (second bt))
(define (get-right bt) (third bt))`;
const ADD = `;; bst-add: Nat BST -> BST
(define (bst-add n bst)
  (cond [(empty? bst) (mk-node n empty empty)]
        [(= (get-label bst) n) bst]
        [(> (get-label bst) n)
         (mk-node (get-label bst) (bst-add n (get-left bst)) (get-right bst))]
        [else
         (mk-node (get-label bst) (get-left bst) (bst-add n (get-right bst)))]))`;
const T = `(define T
  (mk-node 20
           (mk-node 8 (mk-node 5 empty empty)
                      (mk-node 13 (mk-node 10 empty empty) (mk-node 17 empty empty)))
           (mk-node 31 (mk-node 25 empty (mk-node 28 empty empty))
                       (mk-node 40 empty empty))))`;
const T_PIC = treePicture([20, [8, [5], [13, [10], [17]]], [31, [25, null, [28]], [40]]], 'A binary search tree. 20 is the root, with children 8 and 31. 8 has children 5 and 13, and 13 has children 10 and 17. 31 has children 25 and 40, and 25 has only a right child, 28.');
const GRAPH = `;; A Graph is a (listof (list Sym (listof Sym)))
;; Requires: the first symbols (the nodes) are unique, and every
;;           out-neighbour is also a node of the graph`;
const IN = `;; Is sym in los?
;; in?: Sym (listof Sym) -> Bool
(define (in? sym los)
  (cond [(empty? los) false]
        [else (or (symbol=? sym (first los)) (in? sym (rest los)))]))`;
const NBR = `;; Look up the out-neighbours of a node.
;; neighbours: Sym Graph -> (listof Sym)
(define (neighbours v g)
  (cond [(empty? g) empty]
        [(symbol=? v (first (first g))) (second (first g))]
        [else (neighbours v (rest g))]))

${IN}`;
const FIND = `(define (find-path/acc orig dest g seen)
  (cond [(symbol=? orig dest) (list dest)]
        [else (local [(define path (find-path/list (neighbours orig g) dest g
                                                   (cons orig seen)))]
                (cond [(empty? path) empty]
                      [else (cons orig path)]))]))

(define (find-path/list nbrs dest g seen)
  (cond [(empty? nbrs) empty]
        [(in? (first nbrs) seen) (find-path/list (rest nbrs) dest g seen)]
        [else (local [(define path (find-path/acc (first nbrs) dest g seen))]
                (cond [(empty? path) (find-path/list (rest nbrs) dest g seen)]
                      [else path]))]))

(define (find-path orig dest g) (find-path/acc orig dest g empty))`;
const G1 = `(define g
  '((A (B C))
    (B (D E))
    (C (E F))
    (D ())
    (E (G))
    (F (G H))
    (G ())
    (H ())))`;
const G1_EDGES = ['AB', 'AC', 'BD', 'BE', 'CE', 'CF', 'EG', 'FG', 'FH'];
const G1_PIC = graphPicture(430, 215, { A: [30, 108], B: [140, 50], C: [140, 166], D: [260, 24], E: [260, 100], F: [260, 188], G: [390, 100], H: [390, 188] }, G1_EDGES, 'A directed graph. A points to B and C. B points to D and E. C points to E and F. E points to G. F points to G and H. D, G and H point to nothing.');
const NTEG = `(define nt-eg
  (list 6
        (list 8 9 3)
        (list 1
              (list 5 2)
              7)
        4))`;
const BEXP = `;; A Boolean expression (BExp) is one of:
;; * Bool
;; * Sym                                    ; a variable
;; * (list 'not BExp)
;; * (cons (anyof 'and 'or) (listof BExp))
;; Requires: no variable is named 'not, 'and or 'or

;; An Env is a (listof (list Sym Bool))     ; the value of each variable
;; Requires: the symbols are unique`;

/* ---------------- model answers ---------------- */
const REF = {
  'mirror?': `(define (mirror? bt0 bt1)
  (cond [(and (empty? bt0) (empty? bt1)) true]
        [(or (empty? bt0) (empty? bt1)) false]
        [else (and (= (get-label bt0) (get-label bt1))
                   (mirror? (get-left bt0) (get-right bt1))
                   (mirror? (get-right bt0) (get-left bt1)))]))`,
  'sum-paths': `(define (sum-paths bt n)
  (cond [(empty? bt) empty]
        [(and (empty? (get-left bt)) (empty? (get-right bt)))   ; a leaf
         (cond [(= (get-label bt) n) (list (list n))]
               [else empty])]
        [else (local [(define left-over (- n (get-label bt)))]
                (map (lambda (path) (cons (get-label bt) path))
                     (append (sum-paths (get-left bt) left-over)
                             (sum-paths (get-right bt) left-over))))]))`,
  'bst?': `(define (bst? bt)
  (local [;; The labels of bt from left to right.
          ;; labels: BT -> (listof Nat)
          (define (labels bt)
            (cond [(empty? bt) empty]
                  [else (append (labels (get-left bt))
                                (list (get-label bt))
                                (labels (get-right bt)))]))
          ;; Is every number smaller than the next?
          ;; increasing?: (listof Nat) -> Bool
          (define (increasing? lon)
            (cond [(or (empty? lon) (empty? (rest lon))) true]
                  [else (and (< (first lon) (second lon))
                             (increasing? (rest lon)))]))]
    (increasing? (labels bt))))`,
  'bst-trim': `(define (bst-trim lo hi bst)
  (cond [(empty? bst) empty]
        [(< (get-label bst) lo) (bst-trim lo hi (get-right bst))]
        [(> (get-label bst) hi) (bst-trim lo hi (get-left bst))]
        [else (mk-node (get-label bst)
                       (bst-trim lo hi (get-left bst))
                       (bst-trim lo hi (get-right bst)))]))`,
  'nt-level': `(define (nt-level k nt)
  (cond [(number? nt) (cond [(zero? k) (list nt)]
                            [else empty])]
        [(zero? k) empty]
        [else (lnt-level (sub1 k) nt)]))

;; The numbers at depth k of every tree in lnt, from left to right.
;; lnt-level: Nat (listof NTree) -> (listof Num)
(define (lnt-level k lnt)
  (cond [(empty? lnt) empty]
        [else (append (nt-level k (first lnt))
                      (lnt-level k (rest lnt)))]))`,
  'holds?': `(define (holds? exp env)
  (local [;; Look up the value of a variable.
          ;; value-of: Sym Env -> Bool
          (define (value-of v env)
            (cond [(symbol=? v (first (first env))) (second (first env))]
                  [else (value-of v (rest env))]))
          ;; all?, any?: (listof BExp) -> Bool
          (define (all? lst)
            (or (empty? lst) (and (holds? (first lst) env) (all? (rest lst)))))
          (define (any? lst)
            (and (cons? lst) (or (holds? (first lst) env) (any? (rest lst)))))]
    (cond [(boolean? exp) exp]
          [(symbol? exp) (value-of exp env)]
          [(symbol=? (first exp) 'not) (not (holds? (second exp) env))]
          [(symbol=? (first exp) 'and) (all? (rest exp))]
          [else (any? (rest exp))])))`,
  'reverse-graph': `(define (reverse-graph g)
  (local [;; Which nodes of g have an edge to w?
          ;; in-neighbours: Sym -> (listof Sym)
          (define (in-neighbours w)
            (map first (filter (lambda (entry) (in? w (second entry))) g)))]
    (map (lambda (entry) (list (first entry) (in-neighbours (first entry)))) g)))`,
  'count-paths': `(define (count-paths v w g)
  (cond [(symbol=? v w) 1]
        [else (foldr + 0 (map (lambda (n) (count-paths n w g))
                              (neighbours v g)))]))`,
  'order-ok?': `(define (order-ok? los g)
  (cond [(empty? los) true]
        [else (and (empty? (filter (lambda (w) (not (in? w (rest los))))
                                   (neighbours (first los) g)))
                   (order-ok? (rest los) g))]))`,
  'moves': `(define (moves pos n blocked)
  (local [;; Is p one of the blocked squares?
          ;; blocked?: Pos -> Bool
          (define (blocked? p)
            (cons? (filter (lambda (b) (and (= (first b) (first p))
                                            (= (second b) (second p))))
                           blocked)))]
    (filter (lambda (p) (and (<= (first p) n) (<= (second p) n) (not (blocked? p))))
            (list (list (first pos) (add1 (second pos)))
                  (list (add1 (first pos)) (second pos))))))`,
  'route': `(define (route pos n blocked)
  (cond [(and (= (first pos) n) (= (second pos) n)) (list pos)]
        [else (local [(define path (route/list (moves pos n blocked) n blocked))]
                (cond [(empty? path) empty]
                      [else (cons pos path)]))]))

;; A route to the last square from any one of the squares in options, or empty.
;; route/list: (listof Pos) Nat (listof Pos) -> (listof Pos)
(define (route/list options n blocked)
  (cond [(empty? options) empty]
        [else (local [(define path (route (first options) n blocked))]
                (cond [(empty? path) (route/list (rest options) n blocked)]
                      [else path]))]))`,
  'reachable?': `(define (reachable? orig dest g seen)
  (cond [(symbol=? orig dest) true]
        [(in? orig seen) false]
        [else (any-reaches? (neighbours orig g) dest g (cons orig seen))]))

(define (any-reaches? nbrs dest g seen)
  (cond [(empty? nbrs) false]
        [else (or (reachable? (first nbrs) dest g seen)
                  (any-reaches? (rest nbrs) dest g seen))]))`,
  'all-reachable': `(define (all-reachable v g)
  (local [;; Add to seen everything reachable from the nodes in todo.
          ;; visit: (listof Sym) (listof Sym) -> (listof Sym)
          (define (visit todo seen)
            (cond [(empty? todo) seen]
                  [(in? (first todo) seen) (visit (rest todo) seen)]
                  [else (visit (append (neighbours (first todo) g) (rest todo))
                               (cons (first todo) seen))]))]
    (visit (list v) empty)))`
};

/* ---------------- comparisons and checks ---------------- */
const parts = v => isList(v) ? listToArray(v) : null;
// the labels from left to right, or null if it isn't a binary tree of numbers
function inorder(v) {
  if (v === EMPTY) return [];
  const a = parts(v); if (!a || a.length !== 3 || !isNum(a[0])) return null;
  const l = inorder(a[1]), r = inorder(a[2]); return l && r ? l.concat(N(a[0]), r) : null;
}
// a search tree with the same labels, whatever its shape
const sameBST = (a, b) => { const x = inorder(a), y = inorder(b); return !!x && !!y && x.join() === y.join(); };
// the same nodes with the same out-neighbours, in any order
const sameGraph = (a, b) => {
  const flat = v => { const g = parts(v); return g && g.map(e => { const p = parts(e); return p && p.length === 2 && isList(p[1]) ? show(p[0]) + ':' + listToArray(p[1]).map(show).sort().join(' ') : 'bad ' + show(e); }).sort().join('|'); };
  return flat(a) !== null && flat(a) === flat(b);
};
// right or down one square at a time, from the start to the last square, missing the blocked ones
const routeTest = (from, n, blocked, label) => {
  const sq = p => '(list ' + p.join(' ') + ')';
  return t('(route ' + sq(from) + ' ' + n + ' ' + (blocked.length ? '(list ' + blocked.map(sq).join(' ') + ')' : 'empty') + ')', label, (v, model) => {
    if (model === EMPTY) return v === EMPTY;
    const r = (parts(v) || []).map(p => { const a = parts(p); return a && a.length === 2 && a.every(isNum) ? a.map(N) : [0, 0]; });
    return r.length > 0 && r[0].join() === from.join() && r[r.length - 1].join() === [n, n].join()
      && r.every((p, i) => !i || (p[0] - r[i - 1][0] === 1 && p[1] === r[i - 1][1]) || (p[1] - r[i - 1][1] === 1 && p[0] === r[i - 1][0]))
      && !r.some(p => blocked.some(b => b.join() === p.join()));
  });
};
// 1 to 7 in an order that builds a tree of height 3 or less
function bushy(v) {
  const a = parts(v); if (!a || a.length !== 7 || !a.every(isNum) || a.map(N).sort().join() !== '1,2,3,4,5,6,7') return 'Use each of the numbers 1 to 7 exactly once.';
  const add = (n, bt) => !bt ? [n, null, null] : n < bt[0] ? [bt[0], add(n, bt[1]), bt[2]] : [bt[0], bt[1], add(n, bt[2])];
  const deep = bt => bt ? 1 + Math.max(deep(bt[1]), deep(bt[2])) : 0, h = deep(a.map(N).reduce((bt, n) => add(n, bt), null));
  return h > 3 ? 'In the tree this builds, some searches compare ' + h + ' labels.' : null;
}
function forwards(v) {
  const a = (parts(v) || []).map(x => show(x).slice(1));
  if (a.slice().sort().join('') !== 'ABCDEFGH') return 'Use each of the eight nodes exactly once.';
  const e = G1_EDGES.find(([x, y]) => a.indexOf(x) > a.indexOf(y));
  return e ? 'The edge from ' + e[0] + ' to ' + e[1] + ' goes backwards.' : null;
}

/* ---------------- the questions ---------------- */
const SIDE = `(define (side bt)
  (local [(define left (second bt))
          (define n (first bt))]
    (cond [(empty? left) n]
          [else (+ n (first left))])))`;
const DEPTH = `(define (depth bt)
  (cond [(empty? bt) 0]
        [else (add1 (max (depth (second bt)) (depth (third bt))))]))`;
const SCOPE = `(define x 3)
(define (f x)
  (local [(define y (* x 2))
          (define (g x) (+ x y))]
    (g (add1 x))))`;
const BIG = '(list 20 (list 8 (list 5 empty empty) (list 13 (list 10 empty empty) (list 17 empty empty))) (list 31 (list 25 empty (list 28 empty empty)) (list 40 empty empty)))';
const DIAMOND = "'((A (B C)) (B (D)) (C (D)) (D (E F)) (E (H)) (F (H)) (H ()))";

const QUESTIONS = [
  { n: 1, marks: 8, parts: [
    { id: '1a', marks: 5, kind: 'value', topic: 'bst', defs: BT + '\n' + ADD + '\n' + T, fig: T_PIC,
      text: 'Give the value of each of these for the binary search tree `T` in the picture. `bst-add` is the function from class. You can use any list notation, and write a missing subtree as `empty`.',
      items: [
        { marks: 1, q: 'You search `T` for 27 using the ordering property. List the labels that 27 is compared with, in order.', want: '(list 20 31 25 28)', why: '27 is larger than 20, smaller than 31, larger than 25 and smaller than 28. The left subtree of 28 is `empty`, so the search ends.' },
        { marks: 2, expr: '(get-right (get-left (bst-add 15 T)))', why: '15 goes left at 20, right at 8, right at 13 and left at 17, so it becomes the left child of 17. The expression asks for the subtree whose root is 13.' },
        { marks: 2, q: 'List the numbers 1 to 7 in an order that, when you add them one at a time to `empty` with `bst-add`, builds a tree where **no** search compares more than 3 labels.', check: bushy, model: '(list 4 2 6 1 3 5 7)', why: 'Seven labels only fit in three levels if every level is full. So 4 has to come first, 2 before 1 and 3, and 6 before 5 and 7. There are many such orders.' }],
      notes: 'New labels always become leaves, so the order you add them in decides the shape of the tree.' },
    { id: '1b', marks: 3, kind: 'pick', topic: 'graphs',
      text: 'Three of these statements are true. Choose the true statements. One mark will be deducted for each false statement chosen.',
      options: [
        'If you draw an edge from each node of a binary tree to each of its children, the result is always a DAG.',
        'A DAG with n nodes has at most n − 1 edges.',
        'A binary tree is a binary search tree if every label is larger than its left child\'s label and smaller than its right child\'s label.',
        'Every DAG with at least one node has a node with no out-neighbours.',
        '`find-path` from class always produces the shortest path.',
        'Searching a binary search tree with n labels can take n comparisons.',
        'Reversing every edge of a DAG can create a cycle.'],
      answer: [0, 3, 5],
      why: 'A tree with n nodes has n − 1 edges, but a DAG can have many more: three nodes with edges A to B, A to C and B to C already have three. The ordering property covers whole subtrees, not only children. `find-path` gives the first path it finds. A cycle is still a cycle when you walk it backwards, so reversing can\'t make a new one. If every node had an out-neighbour you could keep walking forever, and with finitely many nodes that means a cycle. A search tree that is one long chain needs n comparisons.' }] },

  { n: 2, marks: 9, intro: 'This question uses the graph `g` and the version of `find-path` from class that also works on graphs with cycles. The functions `neighbours` and `in?` are the ones from class: `neighbours` gives the out-neighbours in the order they are listed.\n```\n' + G1 + '\n\n' + FIND + '\n```', fig: G1_PIC, parts: [
    { id: '2a', marks: 7, kind: 'value', topic: 'paths', defs: NBR + '\n' + FIND + '\n' + G1,
      text: 'Give the value of each of these. Write a list of nodes as a list of symbols, such as `(list \'A \'B)` or `\'(A B)`.',
      items: [
        { marks: 1, expr: "(find-path 'A 'H g)", why: 'Everything below B is a dead end. From C, E leads only to G, so the search backs up and goes through F.' },
        { marks: 2, q: 'All the nodes that `find-path/acc` is applied to while working out `(find-path \'A \'H g)`, in order. If it\'s applied to a node more than once, list that node each time.', want: "(list 'A 'B 'D 'E 'G 'C 'E 'G 'F 'G 'H)", why: 'E and G are searched again through C. `seen` only holds the nodes on the current path, so it doesn\'t stop the search from repeating a dead end.' },
        { marks: 2, q: 'The value of `seen` when `find-path/acc` is applied to `H` during that call.', want: "(list 'F 'C 'A)", why: 'Each call adds its own node to the front before moving on. B, D, E and G aren\'t there, because they aren\'t on the path from A to H.' },
        { marks: 1, q: 'How many different paths are there from A to G?', want: '3', why: 'A B E G, A C E G and A C F G.' },
        { marks: 1, q: 'All eight nodes in an order where every edge of `g` goes from an earlier node to a later one.', check: forwards, model: "(list 'A 'B 'C 'D 'E 'F 'G 'H)", why: 'Every DAG has at least one order like this. Here A must come first, and G and H must come after F.' }] },
    { id: '2b', marks: 2, kind: 'pick', topic: 'graphs', what: 'edge', text: 'Two of these edges would create a cycle if you added that edge, on its own, to `g`. Choose them. One mark will be deducted for each wrong choice.',
      options: ['from E to F', 'from G to B', 'from D to C', 'from H to C', 'from D to H'], answer: [1, 3],
      why: 'A new edge from v to w makes a cycle exactly when you can already get from w to v. B reaches G through E, and C reaches H through F. F doesn\'t reach E, C doesn\'t reach D, and H doesn\'t reach anything.' }] },

  { n: 3, marks: 12, intro: 'This question uses **Intermediate Student**, without `lambda`. Applying a function you have defined is one step, and so is replacing a `local`.', parts: [
    { id: '3a', marks: 4, kind: 'step', topic: 'stepping', lambda: false, defs: DEPTH, expr: '(depth (list 7 empty empty))', gaps: true, ask: [3, 5, 6, 8],
      text: 'Here is a full trace with four lines missing. Write the missing lines.\n```\n' + DEPTH + '\n```',
      notes: 'Every application of `depth` copies in the whole body, with the argument in place of `bt`. The leftmost part that isn\'t a value is always the one that changes.' },
    { id: '3b', marks: 5, kind: 'step', topic: 'stepping', lambda: false, defs: SIDE, expr: '(side (list 4 empty empty))', ask: 'all',
      text: 'Write **every** step in the evaluation of `(side (list 4 empty empty))`, ending with its value.\n```\n' + SIDE + '\n```\nWhen a step creates or changes a definition, write that definition above the expression. You can leave out definitions that stay the same.',
      notes: 'Replacing the `local` is one step: rename both definitions, lift them, and keep the body. Then the lifted constants are simplified from top to bottom before anything happens in the `cond`.' },
    { id: '3c', marks: 3, kind: 'value', topic: 'tracing', defs: SCOPE, text: 'Give the value of each expression, using these definitions.\n```\n' + SCOPE + '\n```',
      items: [
        { marks: 1, expr: '(f 5)', why: '`y` is 10. `g` is applied to 6, and its own `x` hides the others: 6 + 10.' },
        { marks: 1, expr: '(- (f x) x)', why: 'Outside `f`, `x` is 3. `(f 3)` is 4 + 6.' },
        { marks: 1, expr: '(local [(define x 1) (define z (f (add1 x)))] (+ x z))', why: 'Inside this `local`, `x` is 1, so `z` is `(f 2)`, which is 3 + 4.' }] }] },

  { n: 4, marks: 11, intro: 'Recall the data definition and helper functions for a binary tree. The labels in this question are numbers.\n```\n;; A binary tree (BT) is one of:\n;; * empty\n;; * (list Num BT BT)            ; label, left, right\n\n' + BT + '\n```', parts: [
    code('4a', 5, 'mirror?', `A tree is the mirror image of another if it is the same tree with left and right swapped at every node. Write a predicate \`(mirror? bt0 bt1)\` that determines if \`bt1\` is the mirror image of \`bt0\`.
\`\`\`
(check-expect
 (mirror? (mk-node 1 (mk-node 2 empty (mk-node 3 empty empty)) empty)
          (mk-node 1 empty (mk-node 2 (mk-node 3 empty empty) empty)))
 true)
(check-expect
 (mirror? (mk-node 1 (mk-node 2 empty empty) empty)
          (mk-node 1 (mk-node 2 empty empty) empty))
 false)
\`\`\`
\`\`\`
;; mirror?: BT BT -> Bool
\`\`\``,
      { topic: 'bt', given: BT, shrink: 'bt', starter: ';; mirror?: BT BT -> Bool\n', tests: [
        t('(mirror? (list 1 (list 2 empty (list 3 empty empty)) empty) (list 1 empty (list 2 (list 3 empty empty) empty)))', 'the first example'),
        t('(mirror? (list 1 (list 2 empty empty) empty) (list 1 (list 2 empty empty) empty))', 'the second example: the same tree, not its mirror image'),
        t('(mirror? empty empty)', 'two empty trees'),
        t('(mirror? empty (list 1 empty empty))', 'the first is empty'),
        t('(mirror? (list 1 empty empty) empty)', 'the second is empty'),
        t('(mirror? (list 5 empty empty) (list 5 empty empty))', 'one node'),
        t('(mirror? (list 5 empty empty) (list 6 empty empty))', 'one node, different labels'),
        t('(mirror? (list 1 empty (list 2 empty (list 3 empty empty))) (list 1 (list 2 (list 3 empty empty) empty) empty))', 'a chain that leans the other way'),
        t('(mirror? (list 1 (list 2 empty empty) (list 2 empty empty)) (list 1 (list 2 empty empty) (list 2 empty empty)))', 'a tree that is its own mirror image'),
        t('(mirror? (list 1 (list 2 empty empty) (list 3 empty empty)) (list 1 (list 3 empty empty) (list 2 empty empty)))', 'two children, swapped'),
        t('(mirror? (list 1 (list 2 empty empty) (list 3 empty empty)) (list 1 (list 2 empty empty) (list 3 empty empty)))', 'two children, not swapped'),
        t('(mirror? (list 1 (list 2 (list 4 empty empty) (list 5 empty empty)) (list 3 empty empty)) (list 1 (list 3 empty empty) (list 2 (list 5 empty empty) (list 4 empty empty))))', 'swapped at every level'),
        t('(mirror? (list 1 (list 2 (list 4 empty empty) (list 5 empty empty)) (list 3 empty empty)) (list 1 (list 3 empty empty) (list 2 (list 4 empty empty) (list 5 empty empty))))', 'swapped only at the root'),
        t('(mirror? (list 1 (list 2 (list 4 empty empty) empty) (list 3 empty empty)) (list 1 (list 3 empty empty) (list 2 empty empty)))', 'a node is missing')],
        notes: 'This is recursion on two trees, so start with the cases: both empty, one empty, neither. Then compare the left of one with the **right** of the other.' }),
    code('4b', 6, 'sum-paths', `Write a function \`(sum-paths bt n)\` that produces every path from the root **to a leaf** whose labels add up to \`n\`. A path is the list of its labels, starting at the root. The order of the paths doesn't matter.
\`\`\`
;;        5
;;      /   \\
;;     4     8
;;    /     / \\
;;   11    3   1
;;   / \\        \\
;;  7   2        6
(define bt-eg
  (mk-node 5
           (mk-node 4 (mk-node 11 (mk-node 7 empty empty) (mk-node 2 empty empty))
                      empty)
           (mk-node 8 (mk-node 3 empty empty)
                      (mk-node 1 empty (mk-node 6 empty empty)))))

(check-expect (sum-paths bt-eg 22) (list (list 5 4 11 2)))
(check-expect (sum-paths bt-eg 9) empty)
\`\`\`
The second example is \`empty\` because the path 5, 4 stops at a node that isn't a leaf.
\`\`\`
;; sum-paths: BT Num -> (listof (listof Num))
\`\`\``,
      { topic: 'bt', given: BT, same: sameBag, shrink: 'bt', starter: ';; sum-paths: BT Num -> (listof (listof Num))\n', tests: (() => {
        const E = '(list 5 (list 4 (list 11 (list 7 empty empty) (list 2 empty empty)) empty) (list 8 (list 3 empty empty) (list 1 empty (list 6 empty empty))))';
        return [
          t('(sum-paths ' + E + ' 22)', 'the first example'),
          t('(sum-paths ' + E + ' 9)', 'the second example: the total is reached before a leaf'),
          t('(sum-paths empty 0)', 'the empty tree'),
          t('(sum-paths (list 7 empty empty) 7)', 'one node that matches'),
          t('(sum-paths (list 7 empty empty) 8)', 'one node that doesn\'t'),
          t('(sum-paths (list 1 (list 2 empty empty) (list 2 empty empty)) 3)', 'two paths with the same labels'),
          t('(sum-paths (list 1 (list 4 empty empty) (list 3 (list 1 empty empty) empty)) 5)', 'two paths of different lengths'),
          t('(sum-paths (list 3 (list 2 empty empty) empty) 3)', 'a node with one child isn\'t a leaf'),
          t('(sum-paths (list 5 (list -5 (list 5 empty empty) empty) (list 0 empty empty)) 5)', 'negative labels and zero'),
          t('(sum-paths ' + E + ' 20)', 'down the right side'),
          t('(sum-paths (list 2 (list 2 (list 2 empty empty) (list 2 empty empty)) (list 2 empty (list 2 empty empty))) 6)', 'every path matches')]; })(),
        notes: 'Pass the amount that is still needed down the tree. A leaf has two empty children, and it\'s the only place a path can end. Each path that comes back gets the current label added to its front.' })] },

  { n: 5, marks: 12, intro: 'Recall the data definition for a binary search tree. The helper functions are the ones for a binary tree.\n```\n;; A binary search tree (BST) is one of:\n;; * empty\n;; * (list Nat BST BST)\n;; Requires: label is > every label in the left subtree\n;;           and < every label in the right subtree\n\n' + BT + '\n```', parts: [
    code('5a', 6, 'bst?', `Write a predicate \`bst?\` that consumes a binary tree of natural numbers and determines if it is a binary search tree.
\`\`\`
(check-expect
 (bst? (mk-node 5 (mk-node 2 empty (mk-node 4 empty empty))
                  (mk-node 8 empty empty)))
 true)
(check-expect
 (bst? (mk-node 5 (mk-node 2 empty (mk-node 6 empty empty))
                  (mk-node 8 empty empty)))
 false)
\`\`\`
\`\`\`
;; bst?: BT -> Bool
\`\`\``,
      { topic: 'bst', given: BT, shrink: 'bt', starter: ';; bst?: BT -> Bool\n', tests: [
        t('(bst? (list 5 (list 2 empty (list 4 empty empty)) (list 8 empty empty)))', 'the first example'),
        t('(bst? (list 5 (list 2 empty (list 6 empty empty)) (list 8 empty empty)))', 'the second example: too large for the left subtree'),
        t('(bst? empty)', 'the empty tree'),
        t('(bst? (list 3 empty empty))', 'one node'),
        t('(bst? (list 3 (list 4 empty empty) empty))', 'the left child is larger'),
        t('(bst? (list 3 empty (list 2 empty empty)))', 'the right child is smaller'),
        t('(bst? (list 5 (list 3 empty empty) (list 9 (list 4 empty empty) empty)))', 'too small for the right subtree'),
        t('(bst? (list 5 (list 5 empty empty) empty))', 'the same label on the left'),
        t('(bst? (list 5 empty (list 5 empty empty)))', 'the same label on the right'),
        t('(bst? ' + BIG + ')', 'a larger search tree'),
        t('(bst? (list 20 (list 8 (list 5 empty empty) (list 13 (list 10 empty empty) (list 21 empty empty))) (list 31 empty empty)))', 'one label out of place, three levels down'),
        t('(bst? (list 1 empty (list 2 empty (list 3 empty (list 4 empty empty)))))', 'a chain')],
        notes: 'Comparing each node with its children isn\'t enough: a label has to be right for every node above it. In a search tree the labels come out in increasing order from left to right, so list them and check that. Passing down the smallest and largest labels allowed works too.' }),
    code('5b', 6, 'bst-trim', `Write a function \`(bst-trim lo hi bst)\` that produces a binary search tree holding only the labels of \`bst\` from \`lo\` to \`hi\`, including \`lo\` and \`hi\` themselves.
\`\`\`
(check-expect
 (bst-trim 3 7 (mk-node 8 (mk-node 2 (mk-node 1 empty empty)
                                     (mk-node 5 empty (mk-node 7 empty empty)))
                          (mk-node 9 empty empty)))
 (mk-node 5 empty (mk-node 7 empty empty)))
\`\`\`
There can be several search trees with the right labels. Any one of them is fine.
\`\`\`
;; bst-trim: Nat Nat BST -> BST
;; Requires: lo <= hi
\`\`\``,
      { topic: 'bst', given: BT, same: sameBST, anyRight: true, shrink: 'bt', starter: ';; bst-trim: Nat Nat BST -> BST\n;; Requires: lo <= hi\n', tests: [
        t('(bst-trim 3 7 (list 8 (list 2 (list 1 empty empty) (list 5 empty (list 7 empty empty))) (list 9 empty empty)))', 'the example from the question'),
        t('(bst-trim 1 9 empty)', 'the empty tree'),
        t('(bst-trim 1 9 (list 5 empty empty))', 'one label, kept'),
        t('(bst-trim 6 9 (list 5 empty empty))', 'one label, too small'),
        t('(bst-trim 1 4 (list 5 empty empty))', 'one label, too large'),
        t('(bst-trim 0 50 ' + BIG + ')', 'everything is kept'),
        t('(bst-trim 41 50 ' + BIG + ')', 'nothing is kept'),
        t('(bst-trim 10 28 ' + BIG + ')', 'both ends are labels'),
        t('(bst-trim 9 16 ' + BIG + ')', 'only labels inside the left subtree'),
        t('(bst-trim 27 35 ' + BIG + ')', 'only labels inside the right subtree'),
        t('(bst-trim 17 17 ' + BIG + ')', 'exactly one label')],
        notes: 'If the root is smaller than `lo`, so is everything to its left, and the answer is the trimmed right subtree. If it\'s larger than `hi`, the answer is the trimmed left subtree. Otherwise keep the node and trim both sides.' })] },

  { n: 6, marks: 13, parts: [
    code('6a', 6, 'nt-level', `Recall the definition of a tree of numbers:
\`\`\`
;; A tree of numbers (NTree) is one of
;; * Num
;; * (cons NTree (listof NTree))

${NTEG}
\`\`\`
A number on its own is at depth 0, and every list around it makes it one deeper. In \`nt-eg\`, 6 and 4 are at depth 1, and 5 and 2 are at depth 3. Write a function \`(nt-level k nt)\` that produces the numbers at depth \`k\`, from left to right.
\`\`\`
(check-expect (nt-level 2 nt-eg) (list 8 9 3 1 7))
(check-expect (nt-level 0 nt-eg) empty)
(check-expect (nt-level 0 12) (list 12))
\`\`\`
\`\`\`
;; nt-level: Nat NTree -> (listof Num)
\`\`\``,
      { topic: 'trees', given: NTEG, shrink: 'off', starter: ';; nt-level: Nat NTree -> (listof Num)\n', tests: (() => {
        const E = '(list 6 (list 8 9 3) (list 1 (list 5 2) 7) 4)';
        return [t('(nt-level 2 ' + E + ')', 'the first example'), t('(nt-level 0 ' + E + ')', 'a list has no numbers at depth 0'), t('(nt-level 0 12)', 'a number at depth 0'), t('(nt-level 1 12)', 'too deep for a number'),
          t('(nt-level 1 ' + E + ')', 'the top list'), t('(nt-level 3 ' + E + ')', 'the deepest numbers'), t('(nt-level 4 ' + E + ')', 'deeper than the tree'), t('(nt-level 1 (list 1 2 3))', 'a flat list'),
          t('(nt-level 1 (list (list 1) (list 2)))', 'only lists at this depth'), t('(nt-level 3 (list (list (list 5 6)) 7 (list (list 8))))', 'several subtrees')]; })(),
        notes: 'One function for a tree and one for a list of trees. Going into a list is the only thing that uses up a level, so `sub1` belongs in the call from the tree function to the list function, not in the list function\'s own recursion.' }),
    code('6b', 7, 'holds?', `Expression trees can also hold Boolean expressions with variables.
\`\`\`
${BEXP}
\`\`\`
Write a predicate \`(holds? exp env)\` that determines the value of \`exp\` when each variable has the value given in \`env\`. An \`'and\` is true if all its arguments are true, and an \`'or\` is true if at least one is. Either may have any number of arguments, including none.
\`\`\`
(define env1 (list (list 'p true) (list 'q false)))
(check-expect (holds? (list 'and 'p (list 'not 'q)) env1) true)
(check-expect (holds? (list 'or 'q (list 'and 'p 'q)) env1) false)
(check-expect (holds? (list 'and) env1) true)
\`\`\`
\`\`\`
;; holds?: BExp Env -> Bool
;; Requires: every variable in exp is in env
\`\`\``,
      { topic: 'exprs', shrink: 'off', starter: ';; holds?: BExp Env -> Bool\n;; Requires: every variable in exp is in env\n', tests: (() => {
        const V = "(list (list 'p true) (list 'q false) (list 'r true))";
        return [t("(holds? (list 'and 'p (list 'not 'q)) " + V + ')', 'the first example'), t("(holds? (list 'or 'q (list 'and 'p 'q)) " + V + ')', 'the second example'), t('(holds? true empty)', 'just a Boolean'), t("(holds? 'q " + V + ')', 'just a variable'),
          t("(holds? 'r " + V + ')', 'the last variable in the list'), t("(holds? (list 'not true) empty)", 'not'), t("(holds? (list 'and) " + V + ')', 'and with no arguments'), t("(holds? (list 'or) " + V + ')', 'or with no arguments'),
          t("(holds? (list 'and 'p 'r true 'p) " + V + ')', 'and with many true arguments'), t("(holds? (list 'or 'q false 'q 'r) " + V + ')', 'or with one true argument, at the end'), t("(holds? (list 'and 'p 'r 'q) " + V + ')', 'and with one false argument, at the end'),
          t("(holds? (list 'not (list 'or 'q (list 'and 'p (list 'not 'r)))) " + V + ')', 'nested three deep'), t("(holds? (list 'not (list 'not (list 'not 'p))) " + V + ')', 'not inside not')]; })(),
        notes: 'Check for a Boolean and a symbol before using `first`, because the other two cases are lists. `\'and` with no arguments is true and `\'or` with none is false, which gives you the base cases. `map` followed by a `foldr` works well here too.' })] },

  { n: 7, marks: 16, intro: 'Recall the data definition for a graph. You may use both of these functions from class in this question and in Question 9.\n```\n' + GRAPH + '\n\n' + NBR + '\n```', parts: [
    code('7a', 6, 'reverse-graph', `Write a function \`reverse-graph\` that consumes a graph and produces the graph with the same nodes and every edge turned around. The order of the nodes, and of each list of out-neighbours, doesn't matter.
\`\`\`
(check-expect (reverse-graph '((A (B C)) (B (C)) (C ())))
              '((A ()) (B (A)) (C (A B))))
\`\`\`
\`\`\`
;; reverse-graph: Graph -> Graph
\`\`\``,
      { topic: 'graphs', given: NBR, same: sameGraph, shrink: 'off', starter: ';; reverse-graph: Graph -> Graph\n', tests: [
        t("(reverse-graph '((A (B C)) (B (C)) (C ())))", 'the example from the question'),
        t('(reverse-graph empty)', 'the empty graph'),
        t("(reverse-graph '((A ())))", 'one node, no edges'),
        t("(reverse-graph '((A (A))))", 'an edge from a node to itself'),
        t("(reverse-graph '((A (B)) (B (A))))", 'two nodes that point to each other'),
        t("(reverse-graph '((A (B)) (B ()) (C ())))", 'a node with no edges at all'),
        t("(reverse-graph '((A (D)) (B (D)) (C (D)) (D ())))", 'everything points to one node'),
        t("(reverse-graph '((D (A B C)) (A ()) (B ()) (C ())))", 'one node points to everything'),
        t("(reverse-graph '((A (B C)) (B (D E)) (C (E F)) (D ()) (E (G)) (F (G H)) (G ()) (H ())))", 'the graph from Question 2')],
        notes: 'The out-neighbours of w in the new graph are the nodes that point **to** w in the old one. So for each node, go through the whole graph and keep the entries whose list contains it. Every node needs an entry, even if nothing points to it.' }),
    code('7b', 4, 'count-paths', `Write a function \`(count-paths v w g)\` that consumes two nodes and a **DAG**, and produces the number of different paths from \`v\` to \`w\`. There is one path from a node to itself.
\`\`\`
(define diamond '((A (B C)) (B (D)) (C (D)) (D (E)) (E ())))
(check-expect (count-paths 'A 'E diamond) 2)
(check-expect (count-paths 'E 'A diamond) 0)
(check-expect (count-paths 'D 'D diamond) 1)
\`\`\`
\`\`\`
;; count-paths: Sym Sym DAG -> Nat
\`\`\``,
      { topic: 'paths', given: NBR, shrink: 'off', starter: ';; count-paths: Sym Sym DAG -> Nat\n', tests: [
        t("(count-paths 'A 'E '((A (B C)) (B (D)) (C (D)) (D (E)) (E ())))", 'the first example'),
        t("(count-paths 'E 'A '((A (B C)) (B (D)) (C (D)) (D (E)) (E ())))", 'edges only go one way'),
        t("(count-paths 'D 'D '((A (B C)) (B (D)) (C (D)) (D (E)) (E ())))", 'a node to itself'),
        t("(count-paths 'A 'B '((A (B)) (B ())))", 'one edge'),
        t("(count-paths 'A 'C '((A (B C)) (B (C)) (C ())))", 'a short way and a long way'),
        t("(count-paths 'A 'H " + DIAMOND + ')', 'two diamonds in a row'),
        t("(count-paths 'B 'H " + DIAMOND + ')', 'starting part of the way along'),
        t("(count-paths 'A 'G '((A (B C)) (B (D E)) (C (E F)) (D ()) (E (G)) (F (G H)) (G ()) (H ())))", 'the graph from Question 2'),
        t("(count-paths 'A 'D '((A (B C D)) (B (C D)) (C (D)) (D ())))", 'every possible edge')],
        notes: 'Every path from v starts with one of its out-neighbours, so add up the paths from each of them. The recursion stops at w, or at a node with no out-neighbours, where the sum of nothing is 0.' }),
    code('7c', 6, 'order-ok?', `A course timetable has to put prerequisites first. Suppose a graph has an edge from each course to every course that needs it. Write a predicate \`(order-ok? los g)\` that consumes a list of nodes and a graph, and determines if every edge of the graph goes from an earlier node in the list to a later one.
\`\`\`
(define cs '((C135 (C136)) (C136 (C246)) (M135 (M239)) (M239 (C246)) (C246 ())))
(check-expect (order-ok? '(C135 M135 C136 M239 C246) cs) true)
(check-expect (order-ok? '(C135 M135 C136 C246 M239) cs) false)
\`\`\`
\`\`\`
;; order-ok?: (listof Sym) Graph -> Bool
;; Requires: los contains every node of g exactly once
\`\`\``,
      { topic: 'graphs', given: NBR, shrink: 'off', starter: ';; order-ok?: (listof Sym) Graph -> Bool\n;; Requires: los contains every node of g exactly once\n', tests: (() => {
        const CSG = "'((C135 (C136)) (C136 (C246)) (M135 (M239)) (M239 (C246)) (C246 ()))";
        return [t("(order-ok? '(C135 M135 C136 M239 C246) " + CSG + ')', 'the first example'), t("(order-ok? '(C135 M135 C136 C246 M239) " + CSG + ')', 'the second example'), t("(order-ok? '(M135 M239 C135 C136 C246) " + CSG + ')', 'another order that works'),
          t("(order-ok? '(C136 C135 M135 M239 C246) " + CSG + ')', 'the first two are the wrong way round'), t("(order-ok? '(C246 M239 C136 M135 C135) " + CSG + ')', 'completely backwards'), t('(order-ok? empty empty)', 'no nodes'),
          t("(order-ok? '(B A C) '((A ()) (B ()) (C ())))", 'no edges'), t("(order-ok? '(A B) '((A (B)) (B (A))))", 'a cycle'), t("(order-ok? '(A) '((A (A))))", 'an edge from a node to itself'), t("(order-ok? '(A B C D) '((D ()) (C (D)) (B (D)) (A (D C B))))", 'the graph lists its nodes in another order'),
          t("(order-ok? '(C A B D) '((A (D)) (B (C)) (C ()) (D ())))", 'a node points back past its neighbour'), t("(order-ok? '(D B C A) '((A (D)) (B ()) (C ()) (D ())))", 'the last node points to the first'), t("(order-ok? '(B A D C) '((B (C)) (A (D)) (D ()) (C ())))", 'edges that skip over other nodes')]; })(),
        notes: 'Take the first node of the list: all its out-neighbours must be in the rest of the list. If they are, ask the same question about the rest. A graph with a cycle has no order that works.' })] },

  { n: 8, marks: 9, intro: `A robot is on an n by n grid. A position is a row and a column, both counted from 1.
\`\`\`
;; A Pos is a (list Nat Nat)        ; row, column
;; Requires: both are at least 1
\`\`\`
The robot can move one square right (the next column) or one square down (the next row). It can't leave the grid, and it can't move onto a blocked square. It wants to get to the last square, \`(list n n)\`.`, parts: [
    code('8a', 3, 'moves', `Write a function \`(moves pos n blocked)\` that produces the positions the robot can move to from \`pos\` in one move. \`blocked\` is a list of the blocked squares. The order of the positions doesn't matter.
\`\`\`
(check-expect (moves (list 1 1) 3 empty) (list (list 1 2) (list 2 1)))
(check-expect (moves (list 2 3) 3 empty) (list (list 3 3)))
(check-expect (moves (list 1 1) 3 (list (list 1 2))) (list (list 2 1)))
\`\`\`
\`\`\`
;; moves: Pos Nat (listof Pos) -> (listof Pos)
\`\`\``,
      { topic: 'implicit', same: sameBag, shrink: 'off', starter: ';; moves: Pos Nat (listof Pos) -> (listof Pos)\n', tests: [
        t('(moves (list 1 1) 3 empty)', 'right and down'), t('(moves (list 2 3) 3 empty)', 'the last column'), t('(moves (list 3 1) 3 empty)', 'the last row'), t('(moves (list 3 3) 3 empty)', 'the last square'),
        t('(moves (list 1 1) 3 (list (list 1 2)))', 'the square to the right is blocked'), t('(moves (list 1 1) 3 (list (list 3 3) (list 2 1)))', 'the square below is blocked'), t('(moves (list 2 2) 4 (list (list 3 2) (list 2 3)))', 'both are blocked'), t('(moves (list 1 2) 4 (list (list 2 1) (list 3 1)))', 'a blocked square with row and column swapped')],
        notes: 'Make both candidate positions, then `filter` out the ones that are off the grid or blocked. Two positions are the same if both numbers match.' }),
    code('8b', 6, 'route', `Write a function \`(route pos n blocked)\` that produces a route from \`pos\` to \`(list n n)\`, as a list of every position along the way, including both ends. If there's no route, produce \`empty\`. If there are several, any one of them is fine. You may use \`moves\` even if you didn't write it.
\`\`\`
;; 1 2 X
;; . 3 X        X is a blocked square
;; X 4 5
(check-expect (route (list 1 1) 3 (list (list 1 3) (list 3 1) (list 2 3)))
              (list (list 1 1) (list 1 2) (list 2 2) (list 3 2) (list 3 3)))
\`\`\`
\`\`\`
;; route: Pos Nat (listof Pos) -> (listof Pos)
;; Requires: pos isn't blocked
\`\`\``,
      { topic: 'implicit', uses: ['moves'], shrink: 'off', anyRight: true, starter: ';; route: Pos Nat (listof Pos) -> (listof Pos)\n;; Requires: pos isn\'t blocked\n', tests: [
        routeTest([1, 1], 3, [[1, 3], [3, 1], [2, 3]], 'the example from the question'),
        routeTest([1, 1], 1, [], 'already there'),
        routeTest([1, 1], 2, [], 'either way round'),
        routeTest([1, 1], 3, [[3, 3]], 'the last square is blocked'),
        routeTest([2, 1], 4, [[2, 4], [3, 3]], 'starting somewhere else'),
        routeTest([1, 1], 4, [[1, 4], [2, 3], [4, 3]], 'a dead end either way'),
        routeTest([1, 1], 5, [[1, 5], [2, 4], [4, 3], [5, 1], [5, 3]], 'a larger grid with several dead ends'),
        routeTest([1, 1], 4, [[2, 4], [3, 3], [4, 2]], 'a wall across the grid: no route'),
        routeTest([1, 1], 4, [[2, 2], [2, 3], [2, 4]], 'going right first is a dead end'),
        routeTest([1, 1], 4, [[2, 2], [3, 2], [4, 2]], 'going down first is a dead end'),
        routeTest([1, 1], 4, [[2, 1], [1, 4], [2, 3], [3, 1], [4, 2]], 'only one way through')],
        notes: 'The same two functions as `find-path` and `find-path/list`, with `moves` instead of `neighbours`. Every move increases the row or the column, so a position can\'t come up twice and there\'s no need for `seen`.' })] },

  { n: 9, marks: 10, intro: 'Use the data definition for a graph, and the functions `neighbours` and `in?`, from Question 7. The graphs in this question **can have cycles**.', parts: [
    code('9a', 3, 'reachable?', `This predicate should determine if you can get from \`orig\` to \`dest\` by following edges. The first call always uses \`empty\` for \`seen\`. It works on every DAG, but there's a mistake that shows up on some graphs with cycles. Fix it. Change as little as you can.
\`\`\`
(define loop '((A (B)) (B (C)) (C (A)) (D ())))
(check-expect (reachable? 'A 'C loop empty) true)
(check-expect (reachable? 'A 'D loop empty) false)
\`\`\``,
      { topic: 'paths', given: NBR, shrink: 'off', fix: true, starter: `;; reachable?: Sym Sym Graph (listof Sym) -> Bool
(define (reachable? orig dest g seen)
  (cond [(symbol=? orig dest) true]
        [(in? orig seen) false]
        [else (any-reaches? (neighbours orig g) dest g seen)]))

;; any-reaches?: (listof Sym) Sym Graph (listof Sym) -> Bool
(define (any-reaches? nbrs dest g seen)
  (cond [(empty? nbrs) false]
        [else (or (reachable? (first nbrs) dest g seen)
                  (any-reaches? (rest nbrs) dest g seen))]))
`, tests: [
        t("(reachable? 'A 'C '((A (B)) (B (C)) (C (A)) (D ())) empty)", 'the first example'),
        t("(reachable? 'A 'D '((A (B)) (B (C)) (C (A)) (D ())) empty)", 'the second example: round and round the cycle'),
        t("(reachable? 'A 'A '((A (A))) empty)", 'a node to itself'),
        t("(reachable? 'A 'B '((A (A)) (B ())) empty)", 'an edge from a node to itself, and no path'),
        t("(reachable? 'A 'D '((A (B)) (B (A D)) (D ())) empty)", 'the way out comes after the way back'),
        t("(reachable? 'D 'A '((A (B)) (B (C)) (C (A)) (D ())) empty)", 'no edges out'),
        t("(reachable? 'A 'E '((A (B C)) (B (D)) (C (D)) (D ()) (E (A))) empty)", 'a DAG with no path'),
        t("(reachable? 'A 'E '((A (B)) (B (A C)) (C (B E)) (E ())) empty)", 'two small cycles on the way'),
        t("(reachable? 'C 'E '((A (B)) (B (C)) (C (A D)) (D (C)) (E (A))) empty)", 'every node leads back into a cycle')],
        notes: '`seen` is checked but nothing is ever added to it, so it stays `empty`. Add the node when you leave it: pass `(cons orig seen)` to `any-reaches?`. The job of `seen` is split over two places, adding and checking, and both have to be there.' }),
    code('9b', 7, 'all-reachable', `**This is the most difficult question on the exam.**

Write a function \`(all-reachable v g)\` that produces a list of every node you can get to from \`v\` by following edges, including \`v\` itself. Each node must be in the list exactly once, in any order.
\`\`\`
(define web '((A (B C)) (B (A D)) (C (D)) (D (B)) (E (A))))
(check-expect (all-reachable 'A web) '(C D B A))
(check-expect (all-reachable 'E web) '(C D B A E))
\`\`\`
\`\`\`
;; all-reachable: Sym Graph -> (listof Sym)
\`\`\``,
      { topic: 'paths', given: NBR, uses: ['reachable?'], same: sameBag, shrink: 'off', starter: ';; all-reachable: Sym Graph -> (listof Sym)\n', tests: [
        t("(all-reachable 'A '((A (B C)) (B (A D)) (C (D)) (D (B)) (E (A))))", 'the first example'),
        t("(all-reachable 'E '((A (B C)) (B (A D)) (C (D)) (D (B)) (E (A))))", 'the second example'),
        t("(all-reachable 'A '((A ())))", 'nowhere to go'),
        t("(all-reachable 'A '((A (A)) (B (A))))", 'an edge from a node to itself'),
        t("(all-reachable 'A '((A (B)) (B (C)) (C (D)) (D ())))", 'a chain'),
        t("(all-reachable 'C '((A (B)) (B (C)) (C (D)) (D ())))", 'starting part of the way along'),
        t("(all-reachable 'A " + DIAMOND + ')', 'several ways to reach the same node'),
        t("(all-reachable 'B '((A (B)) (B (C)) (C (A)) (D (A))))", 'one big cycle'),
        t("(all-reachable 'A '((A (B C D)) (B (C D A)) (C (D A B)) (D (A B C))))", 'every node points to every other'),
        t("(all-reachable 'A '((A (C)) (B (D)) (C (A)) (D (B))))", 'two separate pieces')],
        notes: 'Keep two lists: the nodes still to visit, and the nodes already seen. Take one from the first list. If it has been seen, drop it; otherwise mark it as seen and add its neighbours to the list. When nothing is left to visit, `seen` is the answer. A shorter way is to `filter` all the nodes with `(reachable? v n g empty)` from part (a).' })] }
];

G.addExam({ id: 'trees', title: 'Trees and graphs', minutes: 150, QUESTIONS, REF, givens: [BT, NBR],
  blurb: 'Written for this site, and a little harder than the course\'s example.',
  about: 'Binary trees, search trees, expression trees, DAGs, graph search and an implicit graph, with stepping and short understanding questions.',
  scheme: ['In "write every step", you get marks for each step that\'s right, even after a mistake. Half a mark comes off for a line that isn\'t a step only if all the steps are there.', 'Question 9(a) only counts the tests that the original code fails.'] });
})(typeof window !== 'undefined' ? window : globalThis);
