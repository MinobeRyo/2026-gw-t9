import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { formatTime } from "@/lib/plans";
import type { Conditions, Plan } from "@/lib/types";
import type { CandidatePlace } from "@/app/api/places/route";

// 瓶の言葉 → 欲しい場所の種類（見つからなかったときの判定に使う）
const WANTED: { words: string[]; kinds: CandidatePlace["kind"][]; label: string }[] = [
  { words: ["温泉", "銭湯", "サウナ"], kinds: ["bath"], label: "銭湯・サウナ" },
  { words: ["映画"], kinds: ["cinema"], label: "映画館" },
  { words: ["本屋", "読書"], kinds: ["books"], label: "本屋" },
  { words: ["甘いもの", "カフェ", "コーヒー"], kinds: ["cafe"], label: "カフェ" },
  { words: ["ラーメン"], kinds: ["ramen"], label: "ラーメン店" },
  { words: ["夜さんぽ", "星を見る"], kinds: ["park"], label: "公園" },
];

function weatherText(code?: number): string {
  if (code === undefined) return "不明";
  if (code === 0) return "快晴";
  if (code <= 3) return "晴れ〜くもり";
  if (code <= 48) return "霧";
  if (code <= 67) return "雨";
  if (code <= 77) return "雪";
  if (code <= 82) return "にわか雨";
  return "雷雨";
}

async function getWeather(lat: number, lng: number): Promise<string> {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set("current", "temperature_2m,weather_code");
  url.searchParams.set("timezone", "Asia/Tokyo");

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) return "天気不明";
  const data = (await res.json()) as {
    current?: { temperature_2m?: number; weather_code?: number };
  };
  return `気温 ${data.current?.temperature_2m ?? "?"}℃ / ${weatherText(data.current?.weather_code)}`;
}

const plansSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    plans: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          note: { type: Type.STRING },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                text: { type: Type.STRING },
                place: { type: Type.STRING, enum: ["home", "bath", "spot"] },
                move: { type: Type.BOOLEAN },
              },
              required: ["time", "text", "place"],
            },
          },
          songQueries: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["id", "title", "note", "tags", "steps", "songQueries"],
      },
    },
  },
  required: ["plans"],
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is missing" }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const conditions: Conditions = {
      jar: Array.isArray(body.conditions?.jar) ? body.conditions.jar : [],
      transport:
        body.conditions?.transport === "bike" || body.conditions?.transport === "car"
          ? body.conditions.transport
          : "walk",
      minutes: typeof body.conditions?.minutes === "number" ? body.conditions.minutes : 15,
      start: typeof body.conditions?.start === "number" ? body.conditions.start : 37,
      end: typeof body.conditions?.end === "number" ? body.conditions.end : 46,
    };

    const lat = typeof body.lat === "number" ? body.lat : 35.6812;
    const lng = typeof body.lng === "number" ? body.lng : 139.7671;
    const candidates: CandidatePlace[] = Array.isArray(body.candidates) ? body.candidates : [];
    console.log("candidates:", candidates.length, candidates.map((c) => c.name));

    // ── 選んだ範囲内に、欲しい場所が1つも見つからなかった場合 ──
    const wanted = WANTED.filter((w) => w.words.some((x) => conditions.jar.includes(x)));
    const found = wanted.filter((w) => candidates.some((c) => w.kinds.includes(c.kind)));

    if (wanted.length > 0 && found.length === 0) {
      const labels = wanted.map((w) => w.label).join("、");
      const message = `お探しの店舗（${labels}）は、選んだ範囲内に見つかりませんでした。条件を変えるか、移動距離・移動手段を変更してください。`;

      const notFoundPlan: Plan = {
        id: "not-found",
        title: "見つかりませんでした",
        note: message,
        tags: [],
        steps: [
          { time: "—", text: `お探しの${labels}は、選んだ範囲内に見つかりませんでした`, place: "home" },
          { time: "—", text: "条件を変えるか、移動距離・移動手段を変更してください", place: "home" },
        ],
      };

      return NextResponse.json({
        weather: "",
        plans: [notFoundPlan],
        songQueries: [],
        notFound: true,
        notice: message,
      });
    }

    const startStr = formatTime(conditions.start);
    const endStr = formatTime(conditions.end);
    const hasDrinkWord = conditions.jar.includes("お酒");
    const weather = await getWeather(lat, lng);

    const drinkInstruction = !hasDrinkWord
      ? "- 瓶に「お酒」が含まれていないため、飲酒やバーに関する内容は一切入れないこと。"
      : conditions.transport === "bike" || conditions.transport === "car"
        ? '- 移動手段が自転車または車のため、お酒は必ず「帰宅後（place: "home"）」のみ提案すること。外出先での飲酒は禁止。'
        : '- 飲酒後の入浴は危険なため、お酒は必ず温泉（place: "bath"）より後に配置すること。';

    const systemInstruction = `
あなたは「今夜プラン（仮）」のプランナーです。1人で過ごす夜のプランを3つ作成してください。

【厳守ルール】
1. 外出先（place が "bath" または "spot"）の名前は、必ず「周辺候補リスト」にある実在の名前を使ってください。リストにない店名や、推測の所要時間は作らないでください。
2. 原則として、各プランに外出先を少なくとも1つ入れてください。瓶の言葉に対応する場所が候補リストにあれば、それを優先して使ってください。瓶の言葉に「温泉」「銭湯」「サウナ」があれば、kind が bath の候補を最優先で使ってください。候補リストが空、または瓶の言葉に合う場所がない場合のみ、家で過ごすプランにしてください。
3. 3つのプランのうち少なくとも2つは外出を含めてください。残り1つは家で完結しても構いません。
4. 天気が雨・雪・雷雨のときは、屋内の場所（映画館、カフェ、本屋、銭湯など）を選び、徒歩の移動が長くならないようにしてください。
5. ステップの place は "home"（家）、"bath"（銭湯・温泉・サウナ）、"spot"（それ以外の外出先）のいずれかにしてください。
6. 外出先のステップは、text に候補リストの店名を必ず含めてください（例：「○○シネマで映画を観る」）。
7. 時間帯は ${startStr} 〜 ${endStr}、片道上限は ${conditions.minutes} 分以内を目安にしてください。
8. ${drinkInstruction}
9. songQueries には、プランの雰囲気に合うYouTube検索用の曲名クエリを3件入れてください。
10. text と note は、意味の通る自然な日本語の文で書いてください。

【候補の種類（kind）】
cinema=映画館、cafe=カフェ、books=本屋、park=公園、ramen=ラーメン店、bath=銭湯・サウナ、drink=バー
`.trim();

    const prompt = `
【瓶の言葉（jar）】: ${conditions.jar.join("、") || "なし"}
【移動手段】: ${conditions.transport}
【片道上限】: ${conditions.minutes}分
【時間帯】: ${startStr} 〜 ${endStr}
【現在の天気】: ${weather}
【周辺候補リスト】:
${JSON.stringify(candidates, null, 2)}
`.trim();

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash", // 404になる場合は "gemini-3.5-flash-lite" に戻す
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: plansSchema,
        temperature: 0.4,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json({ error: "Empty response from Gemini" }, { status: 502 });
    }

    const parsed = JSON.parse(rawText) as {
      plans: Array<Plan & { songQueries?: string[] }>;
    };

    const plans: Plan[] = (parsed.plans ?? []).slice(0, 3).map((p, idx) => ({
      id: p.id || `plan-${idx + 1}`,
      title: p.title,
      note: p.note,
      tags: Array.isArray(p.tags) ? p.tags : conditions.jar,
      steps: Array.isArray(p.steps)
        ? p.steps.map((s) => ({
            ...s,
            // フロントの型は "home" | "bath" のみ。外出先("spot")は一旦 "home" として返す
            place: (s.place as string) === "bath" ? ("bath" as const) : ("home" as const),
          }))
        : [],
    }));

    const songQueries = parsed.plans?.[0]?.songQueries ?? [];

    return NextResponse.json({
      weather,
      plans,
      songQueries,
    });
  } catch (err) {
    console.error("[/api/plan]", err);
    return NextResponse.json({ error: "Failed to generate plans" }, { status: 500 });
  }
}