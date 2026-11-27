# 今夜プラン（仮）

今夜の気分を選ぶだけで、温泉・映画・お酒・音楽を組み合わせた「1人で過ごすプラン」を3つ提案するWebアプリです。

## 背景

予定のない日は、何をするか決められずに1日が終わってしまうことがあります。このアプリは「何をするか決める」部分を肩代わりし、気分・時間・移動手段を選ぶだけで、その夜の過ごし方を具体的なタイムラインとして提示します。

## 主な機能（MVP）

- 気分・時間・移動手段・入れたいもの（温泉／映画／お酒／音楽）をタップで選択
- 現在地と天気をもとに、Gemini がテーマの異なるプランを3つ生成
- 選んだプランをタイムラインと地図で表示
- プランに合わせたプレイリストを YouTube の埋め込みプレーヤーで再生

## 後から追加する機能

- ライブラリ（観たい映画・好きな曲・お酒・行きたい温泉の登録）
- 電車の乗り換え案内
- 「全部おまかせ」ボタン

## 画面構成

| 画面 | 内容 |
| --- | --- |
| ホーム | 気分・時間・移動手段・入れたいものの選択、天気表示 |
| プランの3択 | 生成された3つのプランをカードで比較（スマホは横スワイプ、PCは3列） |
| プラン詳細 | 地図・タイムライン・画面下に固定したミニプレーヤー |

画面遷移：ホーム → プランの3択 → プラン詳細

画面イメージは [docs/今夜プラン_画面イメージ.pdf](docs/今夜プラン_画面イメージ.pdf) を参照してください。

## 技術構成

| 用途 | 技術 |
| --- | --- |
| フレームワーク | Next.js（App Router）/ TypeScript |
| プラン生成 | Gemini API（構造化出力でJSONを取得） |
| 天気 | Open-Meteo（APIキー不要） |
| 現在地 | ブラウザの Geolocation API |
| 地図 | Leaflet（react-leaflet）+ OpenStreetMap |
| 周辺検索 | Overpass API（温泉・銭湯：`amenity=public_bath`、バー：`amenity=bar` / `pub`） |
| 移動時間 | OpenRouteService（徒歩・自転車・車） |
| 音楽 | YouTube Data API（曲名検索で動画IDを取得）+ 埋め込みプレーヤー |
| デプロイ | Vercel |

## 処理の流れ

1. ホームで条件を選択し、現在地と天気を取得する
2. Overpass API で周辺の温泉などの実在する候補を取得する
3. OpenRouteService で候補地までの移動時間を計算する
4. 条件・天気・候補地・移動時間を Gemini に渡し、3つのプランをJSONで受け取る
5. 音楽がONの場合、Gemini が選んだ曲名を YouTube Data API で検索し、見つかった曲だけをプレイリストにする
6. プランをタイムラインと地図に表示する

## 設計上のルール

- 場所と移動時間は API で取得した値を使い、Gemini には推測させない（存在しない店や不正確な所要時間を防ぐため）
- 飲酒後の入浴は危険なため、お酒は温泉より後にのみ配置する
- 移動手段が自転車・車のときは、お酒を帰宅後のみ提案する
- 20歳未満の利用を考慮し、お酒をOFFにできるようにする
- API キーはサーバー側（API Route）でのみ扱い、ブラウザに出さない

## ディレクトリ構成（予定）

```
app/
  page.tsx                 // ホーム
  plans/page.tsx           // プランの3択
  plans/[id]/page.tsx      // プラン詳細
  api/plan/route.ts        // Gemini でプラン生成
  api/places/route.ts      // Overpass API で周辺検索
  api/route-time/route.ts  // OpenRouteService で移動時間取得
  api/music/route.ts       // YouTube Data API で曲検索
components/
  MoodSelector.tsx
  TimeSelector.tsx
  TransportSelector.tsx
  CategoryToggle.tsx
  WeatherBadge.tsx
  PlanCard.tsx
  PlanCarousel.tsx
  Timeline.tsx
  PlanMap.tsx              // Leaflet（ssr: false で読み込む）
  MiniPlayer.tsx
lib/
  types.ts                 // 条件・プランの型定義
  prompt.ts                // Gemini へのプロンプト組み立て
  weather.ts               // Open-Meteo の呼び出し
```

## セットアップ

```bash
npm install
cp .env.example .env.local   # 各APIキーを記入
npm run dev
```

`.env.local` に設定する環境変数：

```
GEMINI_API_KEY=
YOUTUBE_API_KEY=
ORS_API_KEY=
```

Open-Meteo と Overpass API はキー不要です。

## 注意事項

- Leaflet はサーバー側で描画するとエラーになるため、地図コンポーネントは `dynamic(() => import(...), { ssr: false })` で読み込む
- YouTube Data API の検索は1日あたりの利用枠が厳しいため、検索結果をキャッシュする
- 各APIの料金・利用枠は変わる可能性があるため、利用前に公式ドキュメントを確認する
