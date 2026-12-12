import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, Schema } from"@google/genai";
import { formatTime } from "@/lib/plans"; 
import type { Conditions, Plan } from "@/lib/types";
import type { CandidatePlace } from "@/app/api/places/route";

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
  return `気温 ${data.current?.temperature_2m ?? "?"}℃ / 天気コード ${data.current?.weather_code ?? "?"}`;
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
                place: { type: Type.STRING, enum: ["home", "bath"] },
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
1. 温泉・銭湯やバーの名前は、必ず「周辺候補リスト」にある実在の名前を使ってください。存在しない店名や推測の所要時間を勝手に作らないでください。
2. ステップの place は "home" または "bath" のみを使用してください。
3. 時間帯は ${startStr} 〜 ${endStr}、片道上限は ${conditions.minutes} 分以内を目安にしてください。
4. ${drinkInstruction}
5. songQueries には、プランの雰囲気に合うYouTube検索用の曲名クエリを3件入れてください。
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
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: plansSchema,
        temperature: 0.7,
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
      steps: Array.isArray(p.steps) ? p.steps : [],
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
