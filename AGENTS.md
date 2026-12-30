# aquarium 開発ルール

ClaudeとCodexが共通で読む説明書です。ルールを変えるときは、このファイルだけを直します（`CLAUDE.md`はここを読み込むだけです）。

## 作品の目標

three.jsで作る、写真のようにリアルで神秘的な海の中。主役はイワシの大群です。

- 目標は水族館の大水槽の写真。青緑の光、大きくうねる群れ、岩と砂にゆらめく光。
- 動画のくり返しに見せない。位置・高さ・待ち時間はランダムにする。
- CGっぽく見える物は入れない。迷ったら、見た目の自然さを優先する。

## 相手について

持ち主はJavaScriptの基礎を学んだプログラミング学生です。

- 返事とコードのコメントは日本語で、短くやさしく書く。
- 変更したら「何を、なぜ変えたか」を説明する。穴あきクイズは出さない。

## 動かし方

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # 公開用に書き出せるかの確認
```

自動テストはありません。変更後は必ずビルドし、ブラウザで画面とConsoleのエラーを確認します。

## ファイルの役割

| ファイル | 役割 |
|---|---|
| `src/main.js` | 全体をまとめて毎フレーム動かす。ここに作り込みを書かない |
| `src/camera.js` | カメラの画角と、ゆっくり漂う動き |
| `src/shared.js` | 時間 `clock`、乱数、素材の場所 `asset` |
| `src/stage.js` | 水の色とかすみ、カメラ、レンダラー、光 |
| `src/sardines.js` | イワシの群れ |
| `src/manta.js` | マンタ |
| `src/avoid.js` | マンタや指をよける計算 |
| `src/pointer.js` | マウスや指の位置と、魚への影響の強さ |
| `src/daytime.js` | 時刻と、朝、昼、夕方、夜の色 |
| `src/controls.js`、`src/controls.css` | 右下の操作ボタンの置き場所と見た目 |
| `src/credits.js` | 素材の作者名。「i」ボタンで開く |
| `src/hint.js`、`src/hint.css` | スマホが縦の時だけ出す、横向きの案内 |
| `src/quality.js` | 画質（描く細かさ）と、選ぶボタン |
| `src/dial.js` | 海の時刻を変える時計 |
| `src/plankton.js` | 夜に光るプランクトン |
| `src/sound.js` | 海の音（水中の録音と、その場で作る波と泡）と、音のボタン |
| `src/seabed.js` | 岩と砂、岩の藻、生き物を付ける場所を探す `findGround` |
| `src/coral.js` | 岩に付くサンゴ |
| `src/caustics.js` | 岩と砂にゆらめく光の模様 |
| `src/rays.js` | 水面から差す光の筋 |
| `src/surface.js` | 頭の上にゆらめく水面 |
| `src/dust.js` | 水中のちり |
| `src/finish.js` | にじみ、差し込む光、明暗、フィルムの粒などの仕上げ |

新しい生き物は1種類1ファイルで作り、`main.js`から`update(dt)`を呼びます。

## 気をつけること

- 背景の色は`stage.js`に2か所あります（背景の絵と、かすみのシェーダー）。必ず両方を同じ色に直す。
- かすみの色は`finish.js`の仕上げを通る前提で計算している。`renderer.render`で直接描くと色が変わる。
- `updatePointer`、`manta.update`、`updateCamera`は`updateCrowd`より先に呼ぶ。
- 時刻の色は`finish.js`で最後に重ねる。背景やかすみの色は、昼の色のままにしておく。
- 音は、見る人がボタンを押すまで出さない。
- three.jsは0.187系のまま使う。`onBeforeCompile`で中のシェーダーを書き換えているため、更新すると壊れることがある。
- 動きは必ず`dt`か`clock.value`で計算する。
- 輪郭をなめらかにする`samples`は、`finish.js`の`SeaPass`だけで使う。ほかの工程にも付けると、とても重くなる。
- イワシは画面に映る分だけを詰めて登録するので、シェーダーの`gl_InstanceID`は使わない。魚ごとの番号は`seed`を使う。
- `public/`の素材は`asset('fish/…')`のように読む。`/fish/…`と直接書くと、公開先で読めない。
- 描く細かさは`quality.js`で決める（標準はスマホ2.5、PC1.5）。「標準」でとても遅い時は、`watchSpeed`が下げる。
- `public/share.jpg`は、Xなどで共有した時に出る画像。見た目を大きく変えたら撮り直す。公開先が変わったら、`index.html`の`og:`の住所も直す。
- 重さに注意する。目安はMacBook Air M4で45fps以上。重い処理を足したら前後のfpsを測る。

## 素材のライセンス

| 素材 | 条件 |
|---|---|
| `public/fish/`（[なちゃっと水族館](https://cda-social.github.io/aquarium/models-gallery.html)「Fish Kit」） | CC0 |
| `public/rock/`（Poly Haven「Rock Face 01」） | CC0 |
| `public/coral/`（スミソニアン博物館の立体スキャン。標本番号：branch=USNM 1171477、brain=USNM 74947、leaf=USNM 93447、bush=USNM 93379） | CC0 |
| `public/sound/`（Freesound「[Underwater [Loop] AMB](https://freesound.org/people/DCSFX/sounds/366159/)」DCSFX。圧縮して使用） | CC0 |
| `public/manta/`（DigitalLife3D「Model 84B - Manta Ray Swimming」） | CC BY-NC 4.0。作者名の表示が必要、営利目的は不可 |

- 画面の「i」ボタン（`src/credits.js`）で、マンタの作者名、[元のページ](https://sketchfab.com/3d-models/model-84b-manta-ray-swimming-73e539c7ac5940e5aad4c58257df9725)、[ライセンス](https://creativecommons.org/licenses/by-nc/4.0/)を表示している。消さない。
- 新しい素材は、入れる前にライセンスを確認してこの表に足す。
- Fab / Megascansのファイルは、公開するリポジトリに入れない。

## 共同開発のしかた

1. 作業の前に`git status`を見る。自分の物でない変更があれば、触らずに持ち主へ確認する。
2. 1つの作業につき1つのブランチ。名前は`claude/内容`か`codex/内容`（例：`codex/turtle`）。
3. 同じファイルを2人で同時に直さない。特に`main.js`と`stage.js`。
4. 同時に進めるときは、`git worktree`でフォルダを分ける。
5. 作った側と別のAIが差分をレビューしてから、`main`に合わせる。
6. コミット、プッシュ、`main`への合流は、持ち主に頼まれたときだけ行う。
7. 相手の変更を消したり、履歴を書き換えたりしない。
