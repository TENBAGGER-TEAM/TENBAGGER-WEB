import type { NextRequest } from "next/server";

const providers = new Set(["google", "kakao"]);
export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!providers.has(provider)) return Response.json({ message: "지원하지 않는 로그인 제공자입니다." }, { status: 404 });
  const base = process.env.TENBAGGER_API_BASE_URL || "http://localhost:8080";
  const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";
  try {
    const upstreamUrl = new URL(`/api/login/oauth2/code/${provider}`, base);
    upstreamUrl.search = request.nextUrl.search;
    const headers = new Headers();
    const cookie = request.headers.get("cookie");
    if (cookie) headers.set("cookie", cookie);
    headers.set("x-forwarded-host", new URL(webOrigin).host);
    headers.set("x-forwarded-proto", new URL(webOrigin).protocol.slice(0, -1));
    const upstream = await fetch(upstreamUrl, { headers, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000) });
    const responseHeaders = new Headers({ "cache-control": "no-store" });
    const location = upstream.headers.get("location");
    if (location) responseHeaders.set("location", location);
    for (const value of upstream.headers.getSetCookie()) responseHeaders.append("set-cookie", value);
    return new Response(null, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ message: "인증 콜백을 처리하지 못했습니다." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
