# Document Checklist Engine 日本語ガイド

申請条件と提出済みの書類を照合し、追加で必要な書類を調べます。いくつかの方法で条件を満たせる場合は、組み合わせごとに案内できます。

[操作デモ](https://takumi-dev.github.io/document-checklist-engine/?lang=ja) ・ [English](README.md) ・ [MIT](LICENSE) ・ [サンプル](example/)

## 使用例　図書館の利用カードを申し込む

手元に免許証がある場合、公共料金の請求書を追加すれば住所を確認できます。パスポートで本人確認をすれば、免許証を住所確認に回せます。架空の図書館の申請で、どちらの方法も試せます。

[docs/index.html](docs/index.html) を保存して開き、「書類の兼用あり・なしを比較」を押してください。架空のデータを端末内で処理します。「コードをコピー」で同じ条件をアプリでも試せます。

## 導入

```sh
npm install github:takumi-dev/document-checklist-engine#v0.1.0
```

Node.js 22以上とGitを用意してください。インストール時にESMと型宣言をビルドするため、スクリプトの実行を有効にします。実行時の外部依存はありません。

手元のソースから使う場合は、リポジトリ直下で `npm ci`、`npm pack` の順に実行します。アプリのフォルダで `npm install /path/to/document-checklist-engine-0.1.0.tgz` を実行してください。

免許証を提出済みの成人に、追加で提出できる書類を案内します。兼用を許す場合は `reuse` を `true` に変えると、追加の提出が不要になります。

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

## 期限切れと未提出を区別する

提出済みの免許証が昨日で期限切れになった例です。`alternatives` の各案には、どの条件（`requirement`）に何の書類（`document`）を使うかが `assignments` に入ります。`action` はそのまま使える場合が `keep`、新たに提出する場合が `supply`、差し替える場合が `renew` です。

`complete` が真なら追加提出は不要です。`minimumAdditionalDocuments` は最少の追加枚数、結果直下の `missing` は最初の案で必要な書類です。ほかの案も提示する場合は `alternatives` を順に表示します。

次の例をアプリのフォルダに `example.mts` として保存し、Node.js 22.18以降で `node example.mts` を実行すると、末尾のコメントと同じ結果になります。

```ts
import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [{ id: 'identity', accept: ['license'] }],
  submitted: [{ id: 'license', expiresOn: '2026-04-30' }],
  asOf: '2026-05-01',
});
console.log(result.status, result.alternatives[0]?.assignments[0]?.action); // => missing renew
```

## 判定の仕組み

| 設定 | 動作 |
|---|---|
| `requirements` | 有効な各行で `accept` の中から1件が必要です。行同士はAND、行内はORです。 |
| `when` / `facts` | すべての真偽条件が一致する場合に適用。必要な事実が未指定なら例外。 |
| `submitted` | 一意のID文字列か `{ id: "bill", issuedOn: "2026-11-04", expiresOn: "2027-01-01" }` など。別の書類には別IDを指定。 |
| `reuse` | 既定はfalse。trueで1枚を複数の条件に兼用できます。 |
| `asOf` | 日付を扱う場合に必須の基準日（YYYY-MM-DD）。発行日と期限当日を含み、未来・期限切れ・経過日数制限があるのに発行日が不明な書類は差し替えが必要。 |
| `maxAgeDays` | 行ごとの発行日からの経過日数上限。暦日で数えます。 |
| `maxSteps` | 探索上限。既定は50,000で、超過時は `ChecklistLimitError`。 |

`status` は `complete`（完備）、`missing`（不足）、`conflict`（条件の矛盾）です。矛盾は全書類がそろっても割り当てが不可能な状態で、最小枚数はnullです。`missing` の参照前に状態を確認します。

`alternatives` は、それ以上減らせない追加IDの組ごとに割り当てを1つ、枚数が少ない順に返します。入手が難しい1枚の代わりに複数枚で満たす方法も残ります。各条件で既存書類を使うか、追加・更新するかも分かります。`skipped` は対象外の行です。IDの表示名はアプリ側で翻訳できます。

入力順に探索し、すでに成立した組を含む大きな組は除きます。最悪時の計算量は指数的です。信頼できる小さな規則（最大100行）で使い、探索上限の例外を処理してください。書類の識別子と日付だけを渡し、規則の決定、真偽確認、最終審査はアプリ側で行います。

## 手元で実行する

リポジトリ直下で次を実行します。

```sh
npm ci
npm test
npm run check:examples
node example/run.mjs
npm pack --dry-run
```

[テスト・サンプルの追加](CONTRIBUTING.md) · [変更履歴](CHANGELOG.md)
