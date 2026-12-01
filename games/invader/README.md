# Reactで作ったシューティングゲーム

doldol.spaceで制作したレトロ風シューティングゲームの初期版です。自機を左右に動かして敵を撃ち、スコアを獲得します。

## 操作

盤面をクリックしてから、←・→で移動し、スペースキーで発射します。

## ソースコード

- [InvaderGame.jsx](InvaderGame.jsx) — ゲームの進行、入力、当たり判定
- [InvaderBoard.jsx](InvaderBoard.jsx) — 盤面、自機、敵、弾の描画
- [InvaderGame.css](InvaderGame.css) — この版では空です。盤面のスタイルはJSX内で指定しています。

React + Viteのプロジェクトに3ファイルを同じフォルダーに置き、`InvaderGame` をインポートして `<InvaderGame />` を描画できます。このフォルダーは既存のReactプロジェクトに組み込むためのソース集です。

この初期版にはスタート画面、ゲームオーバー画面、ラウンド制は含まれていません。

[doldol.space](https://doldol.space/)
