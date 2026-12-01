# Reactで作ったシューティングゲーム

doldol.spaceで制作したレトロ風シューティングゲームです。敵の弾を避けながら敵を倒し、全4ラウンドのクリアを目指します。ラウンドが進むと、敵の横方向の並びが増えます。

## 操作

- 「スタート」でゲームを開始します。
- ←・→キーで自機を移動し、スペースキーで発射します。
- ゲームオーバーまたはクリア後は、「スタート画面に戻る」から再挑戦できます。

## ソースコード

- [InvaderGame.jsx](InvaderGame.jsx) — ラウンド進行、入力、当たり判定、開始・結果画面
- [InvaderBoard.jsx](InvaderBoard.jsx) — 盤面、自機、敵、弾の描画
- [InvaderGame.css](InvaderGame.css) — ゲーム画面の配置と中央寄せ

React + Viteのプロジェクトに3ファイルを同じフォルダーに置き、`InvaderGame` をインポートして `<InvaderGame />` を描画します。

[doldol.space](https://doldol.space/)
