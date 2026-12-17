import type { NextRequest } from "next/server";

const allowed = [
  /^auth\/(providers|csrf|logout)$/, /^me$/,
  /^me\/trades$/, /^me\/trades\/[A-Za-z0-9-]+$/, /^me\/trade-calendar$/, /^me\/liked-posts$/,
  /^stocks$/, /^stocks\/[A-Za-z0-9.-]+$/, /^community\/posts$/, /^community\/posts\/[A-Za-z0-9-]+$/,
  /^community\/posts\/[A-Za-z0-9-]+\/comments$/, /^community\/posts\/[A-Za-z0-9-]+\/like$/, /^community\/comments\/[A-Za-z0-9-]+$/,
  /^market\/overview$/, /^news\/latest$/,
];
type Context = { params: Promise<{ path: string[] }> };

async function proxy(request: NextRequest, context: Context) {
  const { path } = await context.params;
  const endpoint = path.join("/");
  if (!allowed.some((pattern) => pattern.test(endpoint))) return Response.json({ message: "지원하지 않는 API 요청입니다." }, { status: 404 });
  const base = process.env.TENBAGGER_API_BASE_URL || "http://localhost:8080";
  try {
    const upstreamUrl = new URL(`/api/v1/${endpoint}`, base);
    upstreamUrl.search = request.nextUrl.search;
    const headers = new Headers();
    for (const key of ["accept", "content-type", "cookie", "x-xsrf-token"]) {
      const value = request.headers.get(key);
      if (value) headers.set(key, value);
    }
    const upstream = await fetch(upstreamUrl, {
      method: request.method, headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    const responseHeaders = new Headers();
    for (const key of ["content-type"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    responseHeaders.set("cache-control", "no-store");
    for (const cookie of upstream.headers.getSetCookie()) responseHeaders.append("set-cookie", cookie);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ message: "데이터 서버에 연결할 수 없습니다." }, { status: 503 });
  }
}
export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
