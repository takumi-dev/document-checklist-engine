# Contributing

Start with a small test in `test/`. Use invented data. Include an example of the input, expected result and what happened. Please keep the public API compatible and document new options in both guides. English and Japanese issue reports are welcome.

```sh
npm ci
npm test
npm run check:examples
node example/run.mjs
npm pack --dry-run
```

Edit `tool/demo.html`, rebuild and commit `docs/index.html` alongside the source. Check keyboard navigation and a narrow screen.
