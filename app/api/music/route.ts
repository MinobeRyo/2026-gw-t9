import { NextRequest, NextResponse } from "next/server";

export type TrackItem = {
  query: string;
  videoId: string;
  title: string;
  channelTitle: string;
};

const CACHE_TTL = 1000 * 60 * 60 * 24;
const cache = new Map<string, { expiresAt: number; item: TrackItem | null }>();

async function findTrack(query: string, apiKey: string): Promise<TrackItem | null> {
  const key = query.trim().toLowerCase();
  if (!key) return null;

  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.item;
  }

  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("videoEmbeddable", "true");
  url.searchParams.set("maxResults", "1");
  url.searchParams.set("q", query);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    console.error("[/api/music] YouTube error:", res.status, await res.text());
    return null;
  }

  const data = (await res.json()) as {
    items?: Array<{
      id?: { videoId?: string };
      snippet?: { title?: string; channelTitle?: string };
    }>;
  };

  const first = data.items?.[0];
  const videoId = first?.id?.videoId;
  if (!videoId) {
    cache.set(key, { expiresAt: Date.now() + CACHE_TTL, item: null });
    return null;
  }

  const item: TrackItem = {
    query,
    videoId,
    title: first.snippet?.title ?? query,
    channelTitle: first.snippet?.channelTitle ?? "",
  };

  cache.set(key, { expiresAt: Date.now() + CACHE_TTL, item });
  return item;
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "YOUTUBE_API_KEY is missing" }, { status: 500 });
    }

    const body = await req.json().catch(() => ({}));
    const queries: string[] = Array.isArray(body.queries)
      ? body.queries.filter((q: unknown): q is string => typeof q === "string" && q.trim().length > 0)
      : [];

    if (queries.length === 0) {
      return NextResponse.json({ tracks: [] });
    }

    const found = await Promise.all(
      queries.slice(0, 5).map((q) => findTrack(q, apiKey)),
    );

    return NextResponse.json({
      tracks: found.filter((t): t is TrackItem => t !== null),
    });
  } catch (err) {
    console.error("[/api/music]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
