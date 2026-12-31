# tree-sitter-likec4

[Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for the [LikeC4](https://likec4.dev) architecture-as-code DSL.

It powers syntax highlighting, outline and indentation in [LikeC4 for Zed](https://github.com/Lenivvenil/zed-likec4). The highlight queries live there, in `languages/likec4/`.

## Status

The grammar does not cover all of the current LikeC4 syntax yet. The known gaps are listed in [#2](https://github.com/Lenivvenil/tree-sitter-likec4/issues/2).

## Development

```bash
npm ci
npx tree-sitter generate   # after every change in grammar.js
npm test                   # runs test/corpus
```

`src/` is generated but checked in, because editors build the grammar from it. Commit `grammar.js` and `src/` together. CI fails when they differ.

## Contributing

Pull requests are welcome. Please add a case to `test/corpus` that fails without your change.

## License

[MIT](LICENSE)
