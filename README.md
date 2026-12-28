# ことばの旅

おとぎ話の一節にある言葉を書き換えながら読み進める、RPG風ゲームの土台です。桃太郎・浦島太郎・赤ずきん・シンデレラの4作品を収録しています。

## 起動

- Node.js 20以上
- npm

```sh
npm install
npm start
```

ブラウザーで `http://localhost:3000` を開きます。`npm run dev` ではNode.jsのwatchモードを使えます。

## 現在の内容

- トップ画面から4作品を選択
- 各作品に4つのシーンデータを用意
- 各シーンに1〜2個の穴埋め欄があり、入力した言葉を使って物語を読み進められる
- 入力した言葉は後のシーンの本文やセリフにも引き継がれる
- 各入力欄の「おまかせ／三択サンプル」から例を選べる
- 空欄はサンプルで補完し、長文は40文字に整形、登録済みの不適切語やHTML風の入力はサンプルに置き換える
- 入力文は画面へ表示する前にHTMLエスケープ
- 入力語の行動や雰囲気から次の場面の導入・反応が変化
- 最終シーン後に入力の傾向に応じた結末と、書き換え履歴を表示
- 逃走・無茶・挑発・和解・ネタなどの入力は、途中エンドへ直接分岐
- シーンデータは `public/stories.js` にあります


## Render

Node.js Web Serviceとして、Build Commandは `npm ci`、Start Commandは `npm start` を指定します。`package.json` の `engines` はNode.js 20以上です。フロントエンドに独立したビルド工程はなく、Expressが `public/` を配信します。

## AI続き生成

`server.js` が参照する環境変数と用途:

- `PORT`: Expressの待受ポート（既定値: `3000`）
- `OPENAI_API_KEY`: Responses APIのBearerキー。RenderのサービスEnvironmentに設定します。`OPENAI_KEY` など別名は読みません
- `OPENAI_MODEL`: 生成モデル（既定値: `gpt-6.3-astra`）
- `NODE_ENV`: `development` のときだけ失敗診断をAPIレスポンスと画面に含めます

AI生成は `POST https://api.openai.com/v1/responses` を呼び出します。サーバー起動時の `story_generation_config` ログにはキーの値を出さず、キーが設定されているか、実際に選ばれたモデル名を記録します。

APIキー未設定・APIエラー・16秒のタイムアウト時は、入力内容を引き継ぐローカルの続きで遊べます。RenderのLogsで `story_generation_failed` を確認すると、HTTPステータス（401/403/404/429など）、APIエラーコード、タイムアウト、応答JSON・生成JSONの解析失敗を切り分けられます。ログに `apiKeyConfigured: false` が出る場合はRenderのサービスEnvironmentに `OPENAI_API_KEY` を設定してください。

ローカルで `npm run dev` を使うと、フォールバックの表示に診断理由とHTTPステータス・エラーコード・モデル名が追加されます。診断情報を返すのは `NODE_ENV=development` のときだけです。本番のAPIレスポンスや画面には診断理由を含めず、APIキーも返しません。キーはRenderのサーバー側環境変数だけに保存してください。
