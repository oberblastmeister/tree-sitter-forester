# Forester Language Built-ins

This document summarizes the built-in `\...` forms that Forester ships in the
language itself, based on the implementation in:

- `lib/parser/Lexer.mll`
- `lib/parser/Grammar.mly`
- `lib/compiler/Expand.ml`
- `lib/compiler/Eval.ml`
- `lib/core/Types.ml`
- `lib/compiler/Forest.ml`

It covers syntax that Forester recognizes out of the box. It does not try to
document:

- User-defined bindings created with `\def`, `\let`, or imported from other
  trees.
- Non-`\` surface syntax such as `[[...]]`, `#{...}`, `##{...}`, or `#tag`.
- Every possible control sequence accepted in TeX mode via fallback parsing;
  only the explicitly prebound TeX names from `Expand.tex_builtin_words` and
  `Expand.tex_builtin_symbols` are listed here.

Forester's built-ins come from three different places:

- Parser keywords, which get their own syntax in `Grammar.mly`.
- Names preloaded into the initial visible scope in `Expand.initial_visible_trie`.
- A large family of TeX pass-through control sequences that expand to literal
  TeX commands.

## Parser-level built-ins

These are recognized directly by the lexer/parser rather than by normal name
resolution.

- `\import{addr}` loads another tree into the current scope as a private import.
  In `Expand.ml` this becomes `Sc.import_subtree [] tree`.
- `\export{addr}` loads another tree into the current scope as a public include.
  In `Expand.ml` this becomes `Sc.include_subtree [] tree`.
- `\namespace\foo/bar{...}` evaluates the body inside the namespace path
  `foo/bar`.
- `\open\foo/bar` opens an existing namespace into the current scope.
- `\scope{...}` evaluates the body in a fresh nested scope.
- `\def\name[arg1][arg2]{body}` defines a named binding in the current visible
  scope.
- `\let\name[arg1][arg2]{body}` defines a local binding in a nested scope and
  does not publish it globally.
- `\fun[arg1][arg2]{body}` creates an anonymous function/closure value.
- `\alloc\name` allocates a fresh symbol value and binds it to `\name`.
- `\put\key{value} ...` dynamically binds a fluid symbol for the remaining tape
  in the current group.
- `\put?\key{value} ...` sets a default fluid binding only if `\key` is not
  already present.
- `\get\key` reads a fluid symbol and fails if it is unbound.
- `\subtree[addr]{...}` creates a subtree. With `[addr]`, Forester emits a real
  child article at that URI and inserts a full transclusion of it. Without an
  address, Forester evaluates the body inline as a section.
- `\object[self]{ [method]{...} ... }` creates an object with optional `self`
  binding and bracketed method definitions.
- `\patch{obj}[self][super]{ [method]{...} ... }` creates a patched object with
  a prototype link to `obj`.
- `\call{obj}{method}` invokes the named method on an object value.
- `\datalog{...}` parses a Datalog sequent or query value. This is not rendered
  by itself; it is meant to feed commands such as `\query`, `\execute`, or the
  syndication commands.
- `\verbHERALD| ... HERALD|` creates a verbatim node. The delimiter text after
  `\verb` is user-chosen.
- `\startverb ... \stopverb` is the block-style verbatim form.
- `\xmlns:prefix{uri}` declares an XML namespace binding in the current scope.
- `\<tag>`, `\<prefix:tag>`, and the same forms followed by repeated
  `[attr]{value}` pairs plus an optional `{body}` construct XML elements.

## Built-ins from the initial visible scope

These names are registered in `Expand.builtins`.

### Structural and inline HTML commands

- `\p{...}` emits an XHTML `<p>`.
- `\em{...}` emits an XHTML `<em>`.
- `\strong{...}` emits an XHTML `<strong>`.
- `\ol{...}` emits an XHTML `<ol>`.
- `\ul{...}` emits an XHTML `<ul>`.
- `\li{...}` emits an XHTML `<li>`.
- `\code{...}` emits an XHTML `<code>`.
- `\blockquote{...}` emits an XHTML `<blockquote>`.
- `\pre{...}` emits an XHTML `<pre>`.
- `\figure{...}` emits an XHTML `<figure>`.
- `\figcaption{...}` emits an XHTML `<figcaption>`.

### Tree metadata and references

- `\title{...}` sets the current tree or subtree title.
- `\taxon{...}` sets the current tree or subtree taxon.
- `\date{...}` parses a human-readable date string and appends it to the
  current frontmatter.
- `\meta{key}{value}` appends an arbitrary metadata pair to frontmatter.
- `\author{uri}` records a linked author attribution.
- `\author/literal{...}` records an unlinked author attribution.
- `\contributor{uri}` records a linked contributor attribution.
- `\contributor/literal{...}` records an unlinked contributor attribution.
- `\parent{uri}` sets the designated parent URI for the current tree or
  subtree.
- `\number{text}` sets the displayed number string in frontmatter.
- `\tag{...}` appends a tag value built from rendered content. In the current
  implementation there is no separately registered URI-taking `\tag/...`
  variant.
- `\ref{uri}` emits a link whose content is the target tree's taxon plus its
  contextual number.
- `\transclude{uri}` emits a full transclusion of the target tree. The result is
  affected by transclusion flags such as `\transclude/toc` and
  `\transclude/heading`.

### TeX and assets

- `\tex{preamble}{body}` creates a LaTeX-to-SVG build job and emits an `<img>`
  whose `src` points at the generated artefact.
- `\route-asset{path}` routes an asset source path through Forester's asset
  router and emits the resulting route URI.

### Datalog and syndication

- `\query{...}` expects a Datalog query value, usually produced by
  `\datalog{...}`, and emits a query-results node.
- `\execute{...}` expects a Datalog sequent value, usually produced by
  `\datalog{...}`, and emits a Datalog script node. During forest analysis,
  `Forest.analyse_content_node` executes that script against the graph database.
- `\syndicate-query-as-json-blob{name}{...}` expects a blob name and a Datalog
  query. It registers a syndication job that writes the query results to
  `name.json` under the forest's base URL.
- `\syndicate-current-tree-as-atom-feed` registers a syndication job that emits
  an Atom feed for the current tree at `atom.xml` beneath that tree's route.
- `\current-tree` emits the URI of the current tree.

### Built-in relation names for Datalog

These expand to plain text relation names and are mainly useful inside
`\datalog{...}`, `\query{...}`, and `\execute{...}`.

- `\rel/has-tag`
- `\rel/has-taxon`
- `\rel/has-author`
- `\rel/has-direct-contributor`
- `\rel/transcludes`
- `\rel/transcludes/transitive-closure`
- `\rel/transcludes/reflexive-transitive-closure`
- `\rel/links-to`
- `\rel/is-reference`
- `\rel/is-person`
- `\rel/is-node`
- `\rel/is-article`
- `\rel/is-asset`
- `\rel/in-host`

### Built-in transclusion control symbols

These are prebound symbols, not standalone rendering commands. Forester reads
them from the fluid environment immediately before evaluating `\transclude` and
addressed `\subtree` nodes.

- `\transclude/expanded` overrides the `expanded` section flag.
- `\transclude/heading` overrides whether the transcluded heading is shown.
- `\transclude/toc` overrides whether the transclusion is included in a table of
  contents.
- `\transclude/numbered` overrides numbering.
- `\transclude/metadata` overrides whether transcluded metadata is shown.

`Eval.extract_bool` requires these values to reduce to the literal text
`true` or `false`. If unset, Forester falls back to the default section flags.
At the time of writing, `metadata_shown` defaults to `false` and the other
flags default to `None`.

### Built-in namespace bindings

These are predeclared namespace bindings in the initial visible scope.

- `\xmlns/html` is bound to `http://www.w3.org/1999/xhtml`.
- `\xmlns/mml` is bound to `http://www.w3.org/1998/Math/MathML`.

They matter when you use XML element syntax such as `\<html:span>{...}` or
`\<mml:math>{...}`.

## `\datalog` mini-language

Inside `\datalog{...}`, the parser recognizes a few non-command forms that are
important for the built-ins above:

- `?name` is a Datalog variable.
- `'{...}` creates a content vertex constant.
- `@{...}` creates a URI vertex constant.
- `-:` separates premises from a conclusion or query variable.
- `#` introduces the negative-premise block in a query.

`Eval.ml` distinguishes two main result shapes:

- A sequent, consumed by `\execute`.
- A query, consumed by `\query` and `\syndicate-query-as-json-blob`.

## TeX pass-through built-ins

Forester also preloads a large family of TeX control sequences. All of these
names share the same behavior:

- They resolve to `Syn.TeX_cs`.
- `Eval.ml` prints them back out as literal TeX control sequences.
- They are mainly useful inside math and TeX-oriented content, but because they
  are prebound they can also appear in ordinary Forester content without
  triggering an unresolved-identifier diagnostic.

The explicit prebound TeX set consists of:

- 679 word commands from `Expand.tex_builtin_words`
- 3 symbol commands from `Expand.tex_builtin_symbols`: `\_`, `\,`, and `\;`

One important nuance: in TeX mode, `Eval.ml` also has a fallback that treats any
unresolved single-segment control sequence as literal TeX. So the list below is
the explicit built-in set, not the full set of names that may pass through in
math mode.

### Word commands

```text
\Alpha
\Beta
\Big
\Bigg
\Biggl
\Biggr
\Bigl
\Bigr
\Box
\Bumpeq
\Cap
\Colonapprox
\Coloneq
\Coloneqq
\Colonsim
\Cup
\Del
\Delta
\Diamond
\Downarrow
\Eqcolon
\Eqqcolon
\Eta
\Gamma
\Im
\Intersection
\Iota
\Kappa
\Lambda
\Leftarrow
\Leftrightarrow
\Lleftarrow
\Longleftrightarrow
\Lsh
\Mu
\Nu
\Omega
\Oplus
\Otimes
\Perp
\Phi
\Pi
\Pr
\Psi
\Re
\Rho
\Rightarrow
\Rrightarrow
\Rsh
\Sigma
\Subset
\Supset
\Tau
\Theta
\Union
\Uparrow
\Updownarrow
\Upsi
\Upsilon
\VDash
\Vbar
\Vdash
\Vee
\Vert
\Vvdash
\Wedge
\Xi
\Zeta
\aleph
\align
\alpha
\amalg
\angle
\approx
\approxeq
\arccos
\arcsin
\arctan
\arg
\array
\arrayopts
\ast
\asymp
\atop
\backepsilon
\backprime
\backsim
\backsimeq
\backslash
\bar
\barwedge
\because
\begin
\begintoggle
\beta
\beth
\between
\bgcolor
\bghighlight
\bghilight
\big
\bigcap
\bigcirc
\bigcup
\bigg
\biggl
\biggr
\biginterleave
\bigl
\bigodot
\bigoplus
\bigotimes
\bigr
\bigsqcap
\bigsqcup
\bigstar
\bigtriangledown
\bigtriangleup
\biguplus
\bigvee
\bigwedge
\binom
\blacklozenge
\blacksquare
\blacktriangle
\blacktriangledown
\blacktriangleleft
\blacktriangleright
\boldsymbol
\bot
\bottom
\bowtie
\boxdot
\boxed
\boxminus
\boxplus
\boxtimes
\bullet
\bumpeq
\cap
\cdot
\cdots
\cellopts
\check
\chi
\circ
\circeq
\circlearrowleft
\circlearrowright
\circledast
\circledcirc
\circleddash
\closure
\clubsuit
\colalign
\collayout
\collines
\colon
\colonapprox
\coloneq
\coloneqq
\colonsim
\color
\colspan
\cong
\conint
\contourintegral
\coprod
\coproduct
\cos
\cosh
\cot
\coth
\csc
\cup
\curlyeqprec
\curlyeqsucc
\curlyvee
\curlywedge
\curvearrowbotright
\curvearrowleft
\curvearrowright
\dagger
\darr
\dashleftarrow
\dashrightarrow
\dashv
\dblcolon
\ddagger
\ddddot
\dddot
\ddot
\ddots
\deg
\delta
\det
\diamond
\diamondsuit
\digamma
\dim
\displaystyle
\div
\divideontimes
\dlap
\dot
\doteq
\doteqdot
\dotplus
\dots
\doublebarwedge
\doubleintegral
\downarrow
\downdownarrows
\downharpoonleft
\downharpoonright
\downuparrow
\duparr
\ell
\embedsin
\empty
\emptyset
\end
\endtoggle
\epsilon
\eqcirc
\eqcolon
\eqqcolon
\eqslantgtr
\eqslantless
\equalcols
\equalrows
\equiv
\eta
\eth
\exists
\exp
\fallingdotseq
\fghighlight
\fghilight
\flat
\forall
\frac
\frame
\frown
\gamma
\gcd
\ge
\geq
\geqq
\geqslant
\gg
\ggg
\gnapprox
\gneq
\gneqq
\gnsim
\gt
\gtrapprox
\gtrdot
\gtreqless
\gtreqqless
\gtrless
\gtrsim
\gvertneqq
\hat
\hbar
\heartsuit
\hom
\hookleftarrow
\hookrightarrow
\iff
\iiiint
\iiint
\iint
\imath
\impliedby
\implies
\in
\includegraphics
\inf
\infinity
\infty
\int
\integral
\intercal
\intersection
\invamp
\iota
\jmath
\kappa
\ker
\lVert
\lambda
\land
\lang
\langle
\lbrace
\lceil
\ldots
\le
\left
\leftarrow
\leftarrowtail
\leftharpoondown
\leftharpoonup
\leftleftarrows
\leftrightarrow
\leftrightarrows
\leftrightharpoons
\leftrightsquigarrow
\leftsquigarrow
\leftthreetimes
\lefttorightarrow
\leq
\leqq
\leqslant
\lessapprox
\lessdot
\lesseqgtr
\lesseqqgtr
\lessgtr
\lesssim
\lfloor
\lg
\lhd
\lim
\liminf
\limsup
\ll
\llangle
\llap
\llbracket
\lll
\lmoustache
\ln
\lnapprox
\lneq
\lneqq
\lnsim
\log
\longleftarrow
\longrightarrow
\looparrowleft
\looparrowright
\lor
\lozenge
\lparen
\lt
\ltimes
\lvert
\lvertneqq
\map
\mapsto
\mathbb
\mathbf
\mathbin
\mathcal
\mathclap
\mathfr
\mathfrak
\mathit
\mathllap
\mathop
\mathord
\mathpunct
\mathraisebox
\mathrel
\mathrlap
\mathrm
\mathscr
\mathsf
\mathtt
\max
\measuredangle
\medspace
\mho
\mid
\middle
\min
\minusb
\mod
\models
\mp
\mu
\multimap
\multiscripts
\nLeftarrow
\nLeftrightarrow
\nRightarrow
\nVDash
\nabla
\natural
\ncong
\ne
\neArr
\neArrow
\nearr
\nearrow
\neg
\negmedspace
\negspace
\negthickspace
\negthinspace
\neq
\nequiv
\nexists
\ngeq
\ngeqq
\ngeqslant
\ngtr
\ni
\nleftarrow
\nleftrightarrow
\nleq
\nleqq
\nleqslant
\nless
\nmid
\not
\notin
\notni
\nparallel
\nprec
\npreceq
\nrightarrow
\nshortmid
\nshortparallel
\nsim
\nsubset
\nsubseteq
\nsubseteqq
\nsucc
\nsucceq
\nsupset
\nsupseteq
\ntriangleleft
\ntrianglelefteq
\ntriangleright
\ntrianglerighteq
\nu
\nvDash
\nvdash
\nwArr
\nwArrow
\nwarr
\nwarrow
\odash
\odot
\oint
\omega
\omicron
\ominus
\operatorname
\oplus
\oslash
\otimes
\over
\overbrace
\overleftarrow
\overleftrightarrow
\overline
\overrightarrow
\overset
\padding
\parallel
\parr
\partial
\perp
\phantom
\phi
\pi
\pitchfork
\plusb
\pm
\pmod
\prec
\precapprox
\preccurlyeq
\preceq
\precnapprox
\precnsim
\precsim
\prime
\prod
\product
\propto
\psi
\qed
\qquad
\quad
\quadrupleintegral
\rVert
\rang
\rangle
\rbrace
\rceil
\rfloor
\rhd
\rho
\right
\rightarrow
\rightarrowtail
\rightharpoondown
\rightharpoonup
\rightleftarrows
\rightleftharpoons
\rightrightarrows
\rightsquigarrow
\rightthreetimes
\righttoleftarrow
\risingdotseq
\rlap
\rmoustache
\root
\rowalign
\rowlines
\rowopts
\rowspan
\rparen
\rrangle
\rrbracket
\rtimes
\rvert
\scriptscriptsize
\scriptsize
\seArr
\seArrow
\searr
\searrow
\sec
\setminus
\sharp
\shortmid
\shortparallel
\sigma
\sim
\simeq
\sin
\sinh
\slash
\smallfrown
\smallsetminus
\smallsmile
\smile
\space
\spadesuit
\sphericalangle
\sqcap
\sqcup
\sqrt
\sqsubset
\sqsubseteq
\sqsupset
\sqsupseteq
\square
\sslash
\stackrel
\star
\statusline
\subset
\subseteq
\subseteqq
\subsetneq
\subsetneqq
\substack
\succ
\succapprox
\succcurlyeq
\succeq
\succnapprox
\succnsim
\succsim
\sum
\sup
\supset
\supseteq
\supseteqq
\supsetneq
\supsetneqq
\swArr
\swArrow
\swarr
\swarrow
\tan
\tanh
\tau
\tbinom
\tensor
\text
\textsize
\textstyle
\tfrac
\therefore
\theta
\thickapprox
\thicksim
\thickspace
\thinspace
\tilde
\times
\timesb
\to
\toggle
\tooltip
\top
\triangle
\triangledown
\triangleleft
\trianglelefteq
\triangleq
\triangleright
\trianglerighteq
\tripleintegral
\twoheadleftarrow
\twoheadrightarrow
\udots
\ulap
\underbrace
\underleftarrow
\underleftrightarrow
\underline
\underoverset
\underrightarrow
\underset
\union
\unlhd
\unrhd
\uparr
\uparrow
\updarr
\updownarrow
\upharpoonleft
\upharpoonright
\uplus
\upsilon
\upuparrows
\vDash
\varepsilon
\varkappa
\varnothing
\varphi
\varpi
\varpropto
\varrho
\varsigma
\varsubsetneq
\varsubsetneqq
\varsupsetneq
\varsupsetneqq
\vartheta
\vartriangleleft
\vartriangleright
\vdash
\vdots
\vec
\vee
\veebar
\vert
\wedge
\widebar
\widecheck
\widehat
\widetilde
\widevec
\wp
\wr
\xLeftarrow
\xLeftrightarrow
\xRightarrow
\xhookleftarrow
\xhookrightarrow
\xi
\xleftarrow
\xleftrightarrow
\xleftrightharpoons
\xmapsto
\xrightarrow
\xrightleftharpoons
\zeta
```

### Symbol commands

```text
\_
\,
\;
```
