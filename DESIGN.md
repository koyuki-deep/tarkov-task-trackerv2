# Tarkov Task Tracker 設計書 (Ver 2.0)

## 1. アーキテクチャ方針
- **ビルド不要の Native ES Modules 構成**: Vite/Webpack 等のビルドツールに依存せず、GitHub Pages などの静的ホスティングでそのまま動作する構成を採用。
- **データ管理**: サーバーサイドDBは持たず、全進捗データをブラウザの `localStorage`（キー: `tarkov_task_tracker_v1`、後方互換維持）と JSON エクスポート／インポート（`version: "2.0"`）で管理。
- **外部データソース**:
  - `https://api.tarkov.dev/graphql` — タスク・ハイドアウト・マップ情報
  - `https://cdn.jsdelivr.net/gh/the-hideout/tarkov-dev-svg-maps@main/` — 2D SVGマップ
  - `https://json.tarkov.dev/pvp-season/items_en`（フォールバック `regular/items_en`）＋ `https://assets.tarkov.dev/{id}-icon.webp` — アレルギー管理タブの実ゲームアイテムアイコン（`localStorage` キー `tarkov_allergy_icons_v1` にキャッシュ）

## 2. モジュール構成（全10ファイル）

| ファイル | 責務 |
|---|---|
| `js/config.js` | APIエンドポイント、SVGマップ定義、カラーパレット、フォールバックタスク定数 |
| `js/state.js` | 中央状態オブジェクト `state`、ランタイム参照 `runtime`、フック登録、`localStorage` 永続化、共通ユーティリティ |
| `js/api.js` | `tarkov.dev` GraphQL 取得、マップ設定・SVG読込、エラー時フォールバック |
| `js/map-core.js` | Leaflet マップのビューポート制約（`minZoom` 100%ロック・`maxBounds`・`_loaded` ガード）、ホバーハイライト |
| `js/tasks.js` | タスク一覧・検索/フィルタ・詳細ペイン・タスクマップ描画・ピンからの完了トグル |
| `js/items.js` | Collector・タスク・ハイドアウト必要アイテム集計・所持数管理 |
| `js/map-explorer.js` | マップ管理タブ（2D/衛星切替、階層フィルタ、脱出・ルートコンテナレイヤー） |
| `js/allergy.js` | **[Ver 2.0]** アレルギー体質トラッカー（73種＋任意16種、Season 2 4枠 / Season 1 3枠、残余確率・安全代替品計算、実アイコン取得） |
| `js/modifiers.js` | **[Ver 2.0]** シーズン・モディファイアプランナー（Patch 1.4.0.0 準拠、ポイント収支、対称併用不可グラフによる自動ロック制御、アレルギー画面ショートカット） |
| `js/main.js` | エントリーポイント、5タブ切替（`tasks`/`items`/`map`/`allergy`/`modifiers`）、全イベントバインド、JSONバックアップ入出力 |

## 3. Ver 2.0 追加モジュールの詳細仕様

### 3.1 `js/allergy.js`
- **状態フィールド（`state`）**: `allergySeason` (`'s2'|'s1'`)、`allergyStatuses` (`{ [itemId]: 'safe'|'allergy' }`)、`allergyIncludeMedkits`、`allergyCategory`、`allergyStatusFilter`、`allergySearch`、`allergyIcons`。
- **アイコン解決ロジック**: アイテム英名およびエイリアスを正規化（小文字・英数字のみ）し、`json.tarkov.dev` の24桁HEXテンプレートIDへマッピング。表示時は `-icon.webp` を使用し、`onerror` で `-grid-image.webp` へフォールバック。
- **確率計算**: `remainingSlots = Math.max(0, slotLimit - confirmedCount)`、`prob = untestedCoreCount > 0 ? (remainingSlots / untestedCoreCount) * 100 : 0`。

### 3.2 `js/modifiers.js`
- **状態フィールド（`state`）**: `modSeason` (`'s2'|'s1'`)、`modSelectedBySeason` (`{ s2: string[], s1: string[] }`)、`modFilter`、`modSort`、`modSearch`、`modGlobalOpen`。
- **データ準拠**: Season 2: UNTAR Control（Patch 1.4.0.0 実装版：グローバル6種、プラス31種、マイナス25種、併用不可ペア46組）および Season 1: Kord Breach（プラス19種、マイナス14種、併用不可ペア17組）。
- **併用不可ロック制御**: `incompatiblePairs` から双方向の隣接マップ `getIncompatibleMap(seasonKey)` を動的生成。選択中IDに隣接する未選択カードへ `data-mod-locked-by` と `.mod-card-locked` を付与し、クリックをブロックして解除対象をトースト通知する。インポート等で競合状態が混入した場合も上部警告バナーで検知する。

## 4. 後方互換性
- Ver 1.5 以前の `localStorage` データおよびエクスポートJSON（`version: "1.0"`）はそのまま読み込まれ、Ver 2.0 で追加されたフィールドはデフォルト値で安全に初期化される。
