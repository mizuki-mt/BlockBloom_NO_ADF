# Block Bloom

PC・スマートフォン向けのローグライト型ブロックパズル。ブロックを消し、自分だけのビルドを構築して10ステージのクリアを目指す。

ADFを使用しない独立したAI開発の比較用プロジェクト。ゲーム仕様と既存原画5体を引き継ぎ、プログラムは新規に開発する。

- [ゲーム仕様](SPEC.md)
- [技術・品質基準](DESIGN.md)
- [AI向け指示](AGENTS.md)
- [進捗・残課題](TASKS.md)
- [キャラクター原画](characters/)

参照元: [BlockBloom 4e0d4b7](https://github.com/mizuki-mt/BlockBloom/commit/4e0d4b7bd5b8220ff766e58fdf120b1d385c7260)。元のソースコード、試作、テスト実装、工程管理データは移植しない。

## ローカル起動

Node.js 22.12以降の22系または24系を使用。

```sh
npm ci
npm run dev
```

表示されたURLをブラウザで開く。型チェック・テスト・ビルドは `npm run typecheck`、`npm test`、`npm run build`。E2Eは `npm run build` と `npx playwright install` 後に `npm run test:e2e`（配布用サブパスで静的ビルドを検証）。

## 実機確認（公開せずに試す）

```sh
npm ci
npm run build
npm run preview -- --host 0.0.0.0
```

PCは表示されたLocal URL、同じWi-FiのスマートフォンはNetwork URL（例: http://192.168.1.10:4173/）を使用する。Windowsで接続できない場合はプライベートネットワークのファイアウォール設定を確認。信頼できるLAN内だけで使用し、確認後はCtrl+Cで停止する。PCとスマートフォン、異なるURL間でセーブは共有されない。

実機チェック: Windows Chrome/Edge、Android Chrome、iPhone Safariでドラッグとタップ配置、能力の確定/取消、画面回転、ポーズ/復帰、報酬/分岐/救済の再開を確認。スマートフォン各30分の連続操作、5キャラ・複数ビルドでの攻略時間と難易度を評価する。操作不能・クラッシュ・セーブ消失の有無を記録する。

GitHub Pages公開は未実施。公開前に実機・素材・バランスを確認する。
