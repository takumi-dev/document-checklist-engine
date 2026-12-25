# Document Checklist Engine

Compare submitted documents with application requirements. If several combinations work, show applicants their options.

[Try it now](https://takumi-dev.github.io/document-checklist-engine/) · [Copy the example](example/) · [日本語ガイド](README.ja.md) · [MIT](LICENSE)

## Example · Apply for a library card

Imagine a library accepting a license or passport for identity and a license or utility bill for address. If you have only a license, a fixed checklist might ask for a bill. A passport works too, because you can then use the license for address. This solver finds both routes.

![One license, two alternatives. Supply either a utility bill or a passport.](https://raw.githubusercontent.com/takumi-dev/document-checklist-engine/main/docs/playground.png)

In the [demo](docs/index.html), select **Toggle document reuse** to see how the result changes. Select **Copy code** to reuse the example.

## Quick start

Use Node 22+ and Git with install scripts enabled. The package builds its ESM and TypeScript declarations on install. No runtime dependencies.

```sh
npm install github:takumi-dev/document-checklist-engine#v0.1.0
```

To install from a checkout, run `npm ci` and `npm pack` in the repository. In your app, run `npm install /path/to/document-checklist-engine-0.1.0.tgz`.

Show an adult applicant which additional documents are accepted. Change `reuse` to true to let the license cover both requirements.

```ts
import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [
    { id: 'identity', accept: ['license', 'passport'] },
    { id: 'address', accept: ['license', 'bill'] },
    { id: 'permission', accept: ['consent'], when: { minor: true } },
  ],
  submitted: ['license'],
  facts: { minor: false },
  reuse: false,
});
const choices = result.alternatives.map(plan => plan.missing.join(' + '));
console.log(result.status === 'missing' ? choices.join(' / ') : result.status); // => bill / passport
```

## Distinguish expired and missing documents

The submitted license expired yesterday. Each plan in `alternatives` contains `assignments` linking a `requirement` to a `document`. The `action` tells the applicant to keep an existing document (`keep`), provide a new one (`supply`) or replace it (`renew`).

When `complete` is true, no additional documents are required. `minimumAdditionalDocuments` gives the smallest count and top-level `missing` lists the first plan's documents. Iterate over `alternatives` to show other options.

Save the following block as `example.mts` in your app and run `node example.mts` with Node.js 22.18 or later. The last comment shows the expected output.

```ts
import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [{ id: 'identity', accept: ['license'] }],
  submitted: [{ id: 'license', expiresOn: '2026-04-30' }],
  asOf: '2026-05-01',
});
console.log(result.status, result.alternatives[0]?.assignments[0]?.action); // => missing renew
```

## How it works

| Option | Meaning |
| --- | --- |
| `requirements` | Each active row needs one ID in `accept`. Rows combine with AND, choices with OR. |
| `when` / `facts` | All boolean conditions must match. Missing facts throw rather than silently skipping a rule. |
| `submitted` | Unique ID strings or objects like `{ id: 'bill', issuedOn: '2026-11-04', expiresOn: '2027-01-01' }`. Use separate IDs for distinct copies. |
| `reuse` | Defaults to false. Set true to let one ID cover multiple rows. |
| `asOf` | Required for dates. Use YYYY-MM-DD. Both endpoints are inclusive. Future, expired or undated age-limited documents need replacement. |
| `maxAgeDays` | Optional per row. Counts calendar days since issue. |
| `maxSteps` | Search budget, default 50,000. Throws `ChecklistLimitError` on overflow. |

`status` is `complete`, `missing` or `conflict`. A conflict means no assignment is possible even with every document. The minimum is then null. Check status before using `missing`.

`alternatives` returns one assignment per inclusion-minimal set of additional IDs, shortest first. A longer plan can be useful when a shorter option is hard to obtain. Each assignment explains which requirement to cover and whether to keep, supply or renew the document. `skipped` lists inactive rows. IDs are opaque so your UI can translate labels.

The search explores assignments in input order and prunes supersets of successful plans. Worst-case cost is exponential. Use small, trusted policies (at most 100 rows) and handle the search limit. Pass document identifiers and dates only. The host owns policy, verification and final decisions.

## Run locally

Download [docs/index.html](docs/index.html) and open it directly, even offline. Adjust the inputs and select **Copy code** to reproduce the result. The page runs the compiled library with fictional examples. It sends no form data anywhere.

From a checkout, run the following commands.

```sh
npm ci
npm test
npm run check:examples
node example/run.mjs
npm pack --dry-run
```

[Contribute a test or example](CONTRIBUTING.md) · [Changes](CHANGELOG.md)
