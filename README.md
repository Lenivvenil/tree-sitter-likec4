# tree-sitter-likec4

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for the [LikeC4](https://likec4.dev) architecture-as-code DSL. It turns a `.c4` file into a syntax tree that editors use for highlighting, outline and indentation.

[LikeC4 for Zed](https://github.com/Lenivvenil/zed-likec4) is built on it. The highlight queries live there, in `languages/likec4/`.

## Status

The grammar does not cover all of the current LikeC4 syntax. Of the 125 `.c4` files in LikeC4 v1.62.0 it parses 98 without an error. The other 27 are listed in [`test/upstream-gaps.txt`](test/upstream-gaps.txt), most of the missing constructs in [#2](https://github.com/Lenivvenil/tree-sitter-likec4/issues/2). Tree-sitter recovers from an error, so an editor still highlights the rest of such a file.

A known bug gives a wrong tree without an error: two triple-quoted strings in one file, `'''` or `"""`, are read as one string, together with everything between them. [#1](https://github.com/Lenivvenil/tree-sitter-likec4/pull/1) works on it.

The parser is not published to npm or any other registry, and there are no language bindings yet. Editors build it from `src/`.

## Try it

```bash
git clone https://github.com/Lenivvenil/tree-sitter-likec4.git
cd tree-sitter-likec4
npm ci
cat > /tmp/shop.c4 <<'C4'
model {
  customer = actor 'Customer'
  shop = system 'Shop'
  customer -> shop 'orders'
}
C4
npx tree-sitter parse /tmp/shop.c4
```

You need Node.js and a C compiler. The command prints the tree with positions. The part for the relation is:

```text
(relation [3, 2] - [3, 27]
```

## Use it in an editor

An editor needs three things:

- the repository and a commit: the generated parser is in `src/parser.c`, there is no external scanner
- the language name `likec4` and the file extension `.c4`
- queries: start from the ones in LikeC4 for Zed. Capture names differ between editors

Pin the commit. Node names can change until the first release.

## Development

```bash
npm ci
npx tree-sitter generate   # after every change in grammar.js
npm test                   # test/corpus: source on top, expected tree below
npm run test:coverage      # which parts of the grammar have no corpus case
npm run test:upstream      # parses the files of the LikeC4 repository; needs git and a network
```

`src/` is generated but checked in, because editors build the grammar from it. Commit `grammar.js` and `src/` together. CI fails when they differ.

`test:coverage` does not count lines, because a grammar has no executable lines. It counts what the parser can produce according to `src/node-types.json`: every node, every kind of child inside a node, every keyword. CI requires a corpus case for 95% of them. It cannot see alternatives inside one token, for example the four ways to quote a string.

`test:upstream` compares the files that fail with `test/upstream-gaps.txt`. It fails on a new error, and also when a listed file starts to parse. After an improvement run `node test/upstream.js --update` and commit the shorter list.

## Contributing

Pull requests are welcome. Please add a case to `test/corpus` that fails without your change. Write the source and any tree, then let `npx tree-sitter test --update` fill in the real tree and check that it is what you meant.

## License

[MIT](LICENSE)
