# ことばバトル

短いセリフで家族キャラクターと戦う、Node.js製のWebゲームMVPです。弟・母・父との3連戦を突破すると、祖父母タッグ戦へ進みます。

## 必要なもの

- Node.js 20以上
- npm
- OpenAI APIキー（任意。未設定でもデモ用の判定・セリフで遊べます）

## ローカル起動

```sh
npm install
cp .env.example .env.local
```

`.env.local` にAPIキーを設定します。キーを設定しない場合はデモモードで起動します。

```text
OPENAI_API_KEY=your_api_key
OPENAI_MODEL=gpt-6-luna
```

起動します。

```sh
npm start
```

ブラウザーで `http://localhost:3000` を開きます。開発時は `npm run dev` でNode.jsのwatchモードを使えます。

## ゲーム仕様

- プレイヤーのメンタルHPは100。各ラウンド突破時に最大25回復します。
- 通常の3人はHP 58、各ラウンド5ターン。祖父母はHP 48ずつ、最大6ターンです。
- 入力は100文字まで。相性判定からダメージ区分をサーバー側で計算します。
- AI出力は分析結果と短いセリフを一度に取得します。HP、勝敗、スコアはサーバーで評価します。
- スコアは通常ラウンド各100点、タッグ戦300点、未使用ターン加点、クリア時の残HP加点です。評価はS/A/B/C。
- ランキングは全4戦クリア時のみ登録し、上位10件を `.rankings.json` に保存します。
- 対戦中の状態はメモリに保持します。サーバー再起動で進行中の対戦は消えます。

## Render

Node.js Web Serviceとしてデプロイし、Build Commandに `npm install`、Start Commandに `npm start` を指定します。`PORT` はRenderから渡される環境変数を使います。OpenAI APIを使う場合は `OPENAI_API_KEY` と任意の `OPENAI_MODEL` を環境変数に設定してください。

このMVPのランキングJSONは、デプロイ先のファイルシステムが保持される場合に限り再起動後も残ります。Render上でランキングを永続運用する場合は、PostgreSQL等へ保存先を移してください。
