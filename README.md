# Tarkov Task Tracker (Ver 2.0)

Escape from Tarkov のタスク・必要アイテム・インタラクティブマップ・シーズン機能（アレルギー体質トラッカー／モディファイアプランナー）を一元管理できる、ビルド不要の静的Webアプリです。GitHub Pages にそのまま公開できます。

## Ver 2.0 の主な新機能（メジャーアップデート）
- **アレルギー管理タブ (`js/allergy.js`)**
  - **Season 2 (4枠)** / **Season 1 (3枠)** の切替に対応。
  - 主要消耗品 73種（食料・飲料・注射器・鎮痛剤）＋ 任意の医療品 16種を「未検証／安全／アレルギー」で記録。
  - 残り未検証アイテムの発症確率、確定アレルゲン一覧、同カテゴリの安全な代替品候補を自動表示。
  - `tarkov.dev` 静的JSON（`pvp-season/items_en` / `regular/items_en`）から実ゲームアイコンを自動取得＆キャッシュ（**アイコン再取得**対応）。
- **モディファイアプランナー (`js/modifiers.js`)**
  - **Season 2: UNTAR Control（Patch 1.4.0.0 実装版数値）** のグローバル6種＋プラス31種＋マイナス25種、および **Season 1: Kord Breach**（プラス19種＋マイナス14種）に対応。
  - 合計ポイント収支（`0 pt` 以上で出撃可能）のリアルタイム計算、検索・絞り込み・並び替え・ビルドコピーに対応。
  - **併用不可自動ロック（Season 2: 46組 / Season 1: 17組）**: 選択したモディファイアと同時選択できないカードを自動でグレーアウト＆ロック表示。
  - 「アレルギー」カードからワンクリックでアレルギー管理タブへ移動可能。
- **データ永続化・バックアップ統合**: アレルギー記録・モディファイア構成も `localStorage` と JSON エクスポート／インポート（`version: "2.0"`）に統合。

## 既存機能（Ver 1.5 から継承）
- **タスク・マップ管理**: 進行中タスクの色分け・コンパクト識別コード（A1/B1）・ホバー連動ハイライト・マップ上ピンからの直接完了トグル・複数マップ維持。
- **アイテム管理**: Collector（Kappa）・タスク納品・ハイドアウト設備別必要アイテム管理。
- **マップ管理**: 2D SVG / 衛星マップ切替、階層レイヤー表示、脱出地点・ルートコンテナ表示、フル表示ロック。

## ディレクトリ構成
```text
.
├── index.html          # メインHTML（5タブ構成）
├── css/
│   └── style.css       # カスタムスタイル（マップピン・アレルギー・モディファイアロック等）
├── js/
│   ├── config.js       # 定数・API設定・マップ定義・フォールバックデータ
│   ├── state.js        # 状態管理・localStorage永続化・共通ユーティリティ
│   ├── api.js          # tarkov.dev GraphQL / SVGマップ / マップ設定取得
│   ├── map-core.js     # Leaflet共通処理・ビューポート制約・ホバーハイライト
│   ├── tasks.js        # タスク一覧・詳細・タスクマップ描画
│   ├── items.js        # Collector / タスク / ハイドアウトアイテム管理
│   ├── map-explorer.js # マップ管理タブ（階層・脱出・ルートレイヤー）
│   ├── allergy.js      # [Ver 2.0] アレルギー体質トラッカー & tarkov.devアイコン取得
│   ├── modifiers.js    # [Ver 2.0] シーズン・モディファイアプランナー & 併用不可ロック
│   └── main.js         # エントリーポイント・タブ切替・JSON入出力・初期化
├── DESIGN.md           # 設計書（Ver 2.0）
└── README.md           # 本ドキュメント
```

## GitHub Pages への反映手順
ビルド工程は不要です。ZIPを展開し、リポジトリルートに上書き配置して push するだけで公開されます。

```bash
git add .
git commit -m "Release Ver 2.0: Add Allergy Tracker & Seasonal Modifiers Planner (Patch 1.4.0.0)"
git push origin main
```

※ローカル確認する場合は ES Modules (`type="module"`) を使用しているため、`index.html` を直接ダブルクリックするのではなく簡易HTTPサーバー経由で開いてください：
```bash
python3 -m http.server 8080
# ブラウザで http://localhost:8080 を開く
```
