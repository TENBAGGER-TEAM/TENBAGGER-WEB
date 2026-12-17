import type { NextRequest } from "next/server";

const providers = new Set(["google", "kakao"]);
export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!providers.has(provider)) return Response.json({ message: "지원하지 않는 로그인 제공자입니다." }, { status: 404 });
  const base = process.env.TENBAGGER_API_BASE_URL || "http://localhost:8080";
  try {
    const webOrigin = process.env.WEB_ORIGIN || "http://localhost:3000";
    const origin = new URL(webOrigin);
    const upstream = await fetch(new URL(`/oauth2/authorization/${provider}`, base), {
      headers: { "x-forwarded-host": origin.host, "x-forwarded-proto": origin.protocol.slice(0, -1) },
      redirect: "manual", cache: "no-store",
    });
    const location = upstream.headers.get("location");
    const headers = new Headers({ "cache-control": "no-store" });
    if (location) headers.set("location", location);
    for (const cookie of upstream.headers.getSetCookie()) headers.append("set-cookie", cookie);
    if (location) return new Response(null, { status: 302, headers });
    headers.set("content-type", upstream.headers.get("content-type") || "text/plain");
    return new Response(await upstream.text(), { status: upstream.status, headers });
  } catch {
    return Response.json({ message: "로그인 서버에 연결할 수 없습니다." }, { status: 503 });
  }
}
