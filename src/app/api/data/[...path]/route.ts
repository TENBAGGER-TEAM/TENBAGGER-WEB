import type { NextRequest } from "next/server";

const allowedPaths = [
  /^market\/overview$/,
  /^news\/latest$/,
];

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const endpoint = path.join("/");
  if (!allowedPaths.some((pattern) => pattern.test(endpoint))) {
    return Response.json({ message: "지원하지 않는 데이터 요청입니다." }, { status: 404 });
  }

  const base = process.env.TENBAGGER_API_BASE_URL || "http://localhost:8080";
  try {
    const upstreamUrl = new URL(`/api/v1/${endpoint}`, base);
    upstreamUrl.search = request.nextUrl.search;
    const upstream = await fetch(upstreamUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const body = await upstream.text();
    return new Response(body, {
      status: upstream.status,
      headers: { "content-type": upstream.headers.get("content-type") || "application/json", "cache-control": "no-store" },
    });
  } catch {
    return Response.json({ message: "데이터 서버에 연결할 수 없습니다." }, { status: 503 });
  }
}
