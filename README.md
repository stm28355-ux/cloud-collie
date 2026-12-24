# Cloud Collie

牧羊犬になって、空の島で羊の群れを連れまわす3Dゲーム。雲の下で押しつづけると羊が塔に積み上がり、離すと「ワン！」で電気がかけ上がって、雲がはじけて羊になる。朝から夜まで約5分。点は、その日いちばん大きかった一発。

- 遊ぶ：https://stm28355-ux.github.io/cloud-collie/
- 操作：動く（WASD・矢印／左の指／左スティック）と、押す・離す（Space・左クリック／右の指／A）だけ
- 遊び方：ゲームの中の「遊び方」

## 中身

| 物 | 数 | 場所 |
|---|---|---|
| 場所 | 4（ひなた丘・すりばち谷・風車の尾根・氷の肩） | `src/core/places.js` |
| 羊 | 12種 | `src/core/kinds.js` |
| 犬 | 4 | `src/core/kinds.js`・形は `src/gfx/models.js` |
| きょうの天気 | 8 | `src/core/weather.js` |
| 印（集めると場所・犬・柵がふえる） | 12 | `src/core/meta.js` |

作り：`src/core/` は画面を知らない純粋な計算（1/60秒ずつ進む。同じ種と入力なら同じ1日）。`src/gfx/` は three.js（同梱）で描く所：形は式（SDF）から開いた時に網目を作り、群れは種類ごとに1回で描く。四つ足の骨と歩き方は `rig.js`。`src/ui/` は入力・画面・音（全部その場で合成）。画像や音のファイルはない。

## 道具

| 道具 | すること |
|---|---|
| `npm test` | 心臓部・4場所×8天気の1日・言葉・記録の組み立て直しなど |
| `npm run serve` | 確かめ用のサーバー（http://localhost:5300/、`?test=場面名`） |
| `node tools/bot.mjs 回数 --brief` | 腕前の違うボットで釣り合いを測る（`--place --skill --only --dog --party --sky`） |
| `node tools/mono.mjs a.json b.json c.json` | 単調さの記録（場所・時刻・天気ごと） |
| `npm run check` | 本物のキー・マウス・指の合図で通す |
| `node tools/monkey.mjs` | でたらめに押して、こわれないか |
| `npm run shots -- <フォルダ>` | 全部の場面を5つの大きさで撮り、はみ出しを測る |
| `node tools/film.mjs` ／ `shotn.mjs` | 続き写真（動きを見る）／何枚もまとめて撮る |
| `node tools/perf.mjs [--soft]` ／ `sound.mjs` | 1コマの時間／音ごとの大きさ |
| `node tools/replay.mjs <記録.json>` | 遊んだ人の回を、種と入力から丸ごと組み立て直す |
| `tools/gallery.html` | 立体の見本（`?m=sheep`・`cloud`・`quad`） |

遊んだ人の操作の記録は、設定の「操作の記録を書き出す」で出る（押した物・キー・時刻と、最近10回の種と入力だけ）。

three.js は MIT（`src/vendor/three-LICENSE.txt`）。

## 版

- 1.0.0（2026-12-24）はじめの公開
