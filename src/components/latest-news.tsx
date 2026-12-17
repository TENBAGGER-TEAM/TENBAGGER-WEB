"use client";

import { useEffect, useState } from "react";

type Article = { id: string; title: string; source: string; sourceUrl: string; publishedAt: string | null };
type Feed = { items: Article[]; collectedAt: string; feedSource: string };

function time(value: string | null) {
  if (!value) return "발행 시각 미상";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "발행 시각 미상" : new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}

export function LatestNews({ limit }: { limit?: number }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState("");
  const [market, setMarket] = useState<"KR" | "US">("KR");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/data/news/latest?market=${market}&size=${limit || 20}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error(); return response.json() as Promise<Feed>; })
      .then(setFeed)
      .catch(() => { if (!controller.signal.aborted) setError("뉴스를 가져오지 못했습니다. 잠시 후 다시 확인해 주세요."); });
    return () => controller.abort();
  }, [market, limit]);

  return <div className="latest-news"><div className="news-switch" role="group" aria-label="뉴스 시장 선택">{(["KR", "US"] as const).map((value) => <button key={value} className={market === value ? "filter-pill active" : "filter-pill"} onClick={() => { setMarket(value); setFeed(null); setError(""); }}>{value === "KR" ? "국내" : "미국"}</button>)}</div>
    {error && <p className="data-state" role="status">{error}</p>}
    {!feed && !error && <p className="data-state" role="status">최근 뉴스를 불러오고 있습니다…</p>}
    {feed && <><div className="news-list">{feed.items.map((article) => <a className="news-row news-link" href={article.sourceUrl} target="_blank" rel="noopener noreferrer" key={article.id}><span className="news-thumb thumb-blue">◷</span><div><b>{article.title}</b><small>{article.source || feed.feedSource} <i>·</i> {time(article.publishedAt)}</small></div><span className="news-arrow">↗</span></a>)}</div>{feed.items.length === 0 && <p className="data-state">표시할 최신 뉴스가 없습니다.</p>}<p className="news-collected">{feed.feedSource} 피드 · 수집 {time(feed.collectedAt)}</p></>}
  </div>;
}
