# Document Checklist Engine 日本語ガイド

必要書類の不足と代替の組み合わせを判定。 [操作デモ](https://takumi-dev.github.io/document-checklist-engine/) ・ [英語のAPI解説](README.md#how-it-works) ・ [サンプル](example/)

本人確認に免許証かパスポート、住所確認に免許証か公共料金の明細を使える架空の例です。免許証を持っていれば、明細を足す方法と、パスポートを追加して免許証を住所確認に回す方法の両方を表示します。

- `reuse` は既定で無効です。1点で複数条件を満たせる場合だけ有効にします。
- 有効期限や発行日を使うときは基準日 `asOf` を指定します。
- `status` が `conflict` の場合はルール自体の見直しが必要です。探索上限を超えると例外になります。
- 書類の画像や氏名は不要です。制度の定義、書類の真偽確認、正式な審査は利用側で行います。

## 導入

```sh
npm install github:takumi-dev/document-checklist-engine#v0.1.0
```

Node.js 22以上とGitを用意してください。インストール時のビルドを有効にします。デモの設定を変えて「Copy code」を押すと、その設定でのコードを取得できます。ローカルでは `docs/index.html` を直接開けます。

```ts
import { evaluateDocuments } from 'document-checklist-engine';

const result = evaluateDocuments({
  requirements: [
    { id: 'identity', accept: ['license', 'passport'] },
    { id: 'address', accept: ['license', 'bill'] },
    { id: 'permission', accept: ['consent'], when: { minor: true } }
  ],
  submitted: ['license'],
  facts: { minor: false }
});
console.log(result.status, result.alternatives.map(plan => plan.missing));
// missing [ ['bill'], ['passport'] ]
```
