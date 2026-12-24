# 状況（会話が要約されたら、ここから続ける）

頼み（12/24 12:20）：AIだけで動きのある3Dゲーム。週95%・5時間95%まで。GitHub の公開は許可（stm28355-ux/cloud-collie、Pages は main の /）。始めの使用量：週71%・5時間枠30%（12:50 に戻る）。

済み：`src/core/`（sim.js 世界を1/60秒ずつ進める・stack.js 塔の計算・kinds.js・places.js・bot.js）、`tools/bot.mjs`（並列の測り）、`src/gfx/`（sdf.js・models.js 形・build.js・assets.js・poster.js 質感・herd.js 群れ・rig.js 四つ足・sky.js・land.js）、`tools/gallery.html`（?m=sheep|cloud|quad）、`tools/shotn.mjs`（まとめて撮る）。

次：
1. `src/gfx/view.js`：目（群れを追う・塔が伸びたら引いて見上げる・右ドラッグで回す）・雲（got('cloud',種類)、影は land.js の LU.uC/uCk）・雷・粒・羊の姿勢（sim の m: walk/slot/roll/air/held）・犬（Quad）・おおかみ。
2. `src/ui/`：入力（キー・マウス・指の棒＋ボタン・コントローラー）、HUD（稜線の時計・下の数字・雲の要るボルトの札）、ポスターの題名、登山地図（場所・犬・連れていく羊・図鑑）、結果、設定、音（カウベル・ホルン・3拍子）、操作の記録（種と入力を残す）。
3. 釣り合い：ボットで「光る段まで積む」「種類を選ぶ」が得になるように。1種類だけ・連れていく羊ごと・犬ごとの表。単調さ。
4. 確かめ：shots・check（本物のキーと指）・monkey・perf。README・ふり返り・成績表・顔の一覧・手順書の付録（動く立体）・記憶。

決まり：下請けは使わない（人が頼んでいない）。長い測りは分けて同時に回し、1分以内に。書き換えはファイルのスクリプト（scratchpad の *.mjs）か編集の道具で。
