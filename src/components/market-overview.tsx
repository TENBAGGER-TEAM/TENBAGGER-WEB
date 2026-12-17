"use client";

import { createElement, useCallback, useEffect, useState } from "react";
import Script from "next/script";

type BriefingItem = {
  symbol: string;
  label: string;
  comment: string;
  changePercent: number | null;
  changeDate: string | null;
};
type MarketBriefing = {
  updatedAt: string;
  summary: string;
  indices: BriefingItem[];
  sectors: BriefingItem[];
};

const indexCatalog = [
  { symbol: "KOSPI", label: "코스피", tradingViewSymbol: null, href: "https://www.tradingview.com/symbols/KRX-KOSPI/" },
  { symbol: "KOSDAQ", label: "코스닥", tradingViewSymbol: null, href: "https://www.tradingview.com/symbols/KRX-KOSDAQ/" },
  { symbol: "SPX", label: "S&P 500 참고 CFD", tradingViewSymbol: "FOREXCOM:SPXUSD", href: null },
  { symbol: "NDX", label: "나스닥 100 참고 CFD", tradingViewSymbol: "FOREXCOM:NSXUSD", href: null },
  { symbol: "DJI", label: "다우존스 참고 CFD", tradingViewSymbol: "FOREXCOM:DJI", href: null },
];
const sectorCatalog = [
  { symbol: "BOTZ", label: "로봇" },
  { symbol: "XBI", label: "바이오" },
  { symbol: "CIBR", label: "사이버보안" },
  { symbol: "IGV", label: "소프트웨어" },
  { symbol: "SOXX", label: "반도체" },
  { symbol: "XLF", label: "금융" },
  { symbol: "PAVE", label: "인프라" },
];

function withUnavailable(catalog: { symbol: string; label: string }[], values: BriefingItem[]) {
  return catalog.map((entry) => values.find((item) => item.symbol === entry.symbol) ?? {
    ...entry, comment: "검증된 등락률과 관련 뉴스를 확인하지 못했습니다.", changePercent: null, changeDate: null,
  });
}

function koreanTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "시각 확인 불가";
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(date);
}

function ChangeCard({ item, kind }: { item: BriefingItem; kind: "index" | "sector" }) {
  const change = typeof item.changePercent === "number" && Number.isFinite(item.changePercent)
    ? item.changePercent : null;
  return <article className={`market-briefing-card market-compact-card ${kind === "index" ? "market-index-card" : "market-sector-card"}`}>
    <div className="market-card-top"><span>{item.label}</span><small>{item.symbol}</small></div>
    <div className="market-card-change">
      {change !== null
        ? <strong className={change > 0 ? "up" : change < 0 ? "down" : "flat"}>{change > 0 ? "+" : ""}{change.toFixed(2)}%</strong>
        : <strong className="unavailable">등락률 확인 불가</strong>}
      {item.changeDate && <small>{item.changeDate} 기준</small>}
    </div>
    {kind === "sector" && <p>{item.comment}</p>}
  </article>;
}

export function MarketOverviewPanel() {
  const [briefing, setBriefing] = useState<MarketBriefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/data/market/overview", { cache: "no-store", signal });
      if (!response.ok) throw new Error(response.status === 503
        ? "시장 브리핑을 준비 중입니다. 잠시 후 다시 확인해 주세요."
        : "시장 브리핑을 가져오지 못했습니다.");
      const next = await response.json() as MarketBriefing;
      if (!next.updatedAt || !Array.isArray(next.indices) || !Array.isArray(next.sectors)) throw new Error("시장 브리핑 형식이 올바르지 않습니다.");
      setBriefing(next);
    } catch (cause) {
      if (signal?.aborted) return;
      setError(cause instanceof Error ? cause.message : "시장 브리핑을 가져오지 못했습니다.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void load(controller.signal); });
    const timer = window.setInterval(() => void load(controller.signal), 5 * 60 * 1000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [load]);

  useEffect(() => {
    if (briefing) return;
    const timer = window.setInterval(() => void load(), 30 * 1000);
    return () => window.clearInterval(timer);
  }, [briefing, load]);

  return <section aria-label="시장 브리핑" className="market-overview">
    <div className="section-heading market-main-heading">
      <h2>시장 브리핑</h2>
      <div className="market-main-meta">
        <p>대표 지수와 섹터 ETF 흐름</p>
        <div className="market-refresh">
          <span>{briefing ? `${briefing.summary ? "브리핑 생성" : "시세 확인"} ${koreanTime(briefing.updatedAt)}` : "브리핑 30분 · ETF 시세 16분 주기"}</span>
          <button type="button" onClick={() => void load()} disabled={loading} aria-label="최신 시장 브리핑 다시 확인">
            ⟳ <span>{loading && briefing ? "확인 중" : "새로고침"}</span>
          </button>
        </div>
      </div>
    </div>
    {briefing?.summary && <div className="market-summary"><span>오늘의 장 요약</span><p>{briefing.summary}</p></div>}
    {loading && !briefing && <div className="market-loading-panel" role="status"><span className="market-loading"><i /></span><span>시장 브리핑을 불러오는 중</span></div>}
    {error && <p className="data-state" role="status">{error}{briefing && " 이전 브리핑을 계속 표시합니다."}</p>}
    <Script src="https://widgets.tradingview-widget.com/w/en/tv-ticker-tag.js" type="module" strategy="afterInteractive" />
    <div className="market-group-heading"><h3>대표 지수 흐름</h3><small>TradingView 위젯 · 미국 3종은 지수 참고용 CFD 시세</small></div>
    <div className="market-briefing-grid market-index-grid">{indexCatalog.map((item) =>
      <article key={item.symbol} className="market-briefing-card market-compact-card market-index-widget-card" aria-label={`${item.label} 등락률`}>
        <span className="market-index-widget-label">{item.label}</span>
        {item.tradingViewSymbol
          ? createElement("tv-ticker-tag", { symbol: item.tradingViewSymbol, theme: "light", locale: "ko", size: "large" })
          : <a className="market-index-unavailable" href={item.href ?? undefined} target="_blank" rel="noopener noreferrer">위젯 시세 미제공 · TradingView에서 보기 ↗</a>}
      </article>
    )}</div>
    <div className="market-group-heading"><h3>섹터별 등락률과 이슈</h3><small>Twelve Data 시세 16분마다 조회 · 화면은 5분마다 반영</small></div>
    <div className="market-briefing-grid market-sector-grid">{withUnavailable(sectorCatalog, briefing?.sectors ?? []).map((item) => <ChangeCard key={item.symbol} item={item} kind="sector" />)}</div>
    <p className="market-data-footnote">미국 CFD 등락률은 실제 지수의 종가 등락률과 다를 수 있습니다. 코스피·코스닥은 TradingView 위젯의 KRX 시세 지원 범위 밖입니다. 섹터 등락률은 대표 ETF 기준입니다.</p>
  </section>;
}
