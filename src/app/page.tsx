"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { MarketOverviewPanel } from "@/components/market-overview";
import { LatestNews } from "@/components/latest-news";
import { Community } from "@/components/community";

type User = { id: string; email: string; nickname: string; role: string; settings?: { timezone?: string; locale?: string } };
type Trade = { id?: string; stockId: string; side: "BUY" | "SELL"; quantity: number; price: number; fee: number; currency: string; tradedAt: string; note: string };
type Page<T> = { items: T[] };
const navItems = ["홈", "뉴스", "커뮤니티", "매매 일지"];
const navIcons: Record<string, string> = { 홈: "⌂", "매매 일지": "▤", 뉴스: "◷", 커뮤니티: "☷" };
const GUEST_TRADES_KEY = "tenbagger.trades.v1";
function isTrade(value: unknown): value is Trade {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<Trade>;
  return typeof item.stockId === "string" && ["BUY", "SELL"].includes(item.side ?? "") &&
    Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0 &&
    Number.isFinite(Number(item.price)) && Number(item.price) > 0 &&
    Number.isFinite(Number(item.fee)) && typeof item.currency === "string" &&
    typeof item.tradedAt === "string" && typeof item.note === "string";
}
function readGuestTrades() {
  try { const value: unknown = JSON.parse(localStorage.getItem(GUEST_TRADES_KEY) || "[]"); return Array.isArray(value) ? value.filter(isTrade) : []; }
  catch { return []; }
}
export default function HomePage() {
  const [active, setActive] = useState("홈");
  const [user, setUser] = useState<User | null>(null);
  const [providers, setProviders] = useState({ google: false, kakao: false });
  const [authReady, setAuthReady] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileEdit, setProfileEdit] = useState(false);
  const [nickname, setNickname] = useState("");
  const [timezone, setTimezone] = useState("Asia/Seoul");
  const [locale, setLocale] = useState("ko-KR");
  const [likedPosts, setLikedPosts] = useState<{id:string;title:string}[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [trades, setTrades] = useState<Trade[]>([]);
  const [guestTrades, setGuestTrades] = useState<Trade[]>([]);
  const [showTrade, setShowTrade] = useState(false);
  const [importing, setImporting] = useState(false);

  const loadMe = useCallback(async () => {
    try {
      const [meResponse, providerResponse] = await Promise.all([apiFetch("me"), apiFetch("auth/providers")]);
      if (providerResponse.ok) setProviders(await providerResponse.json());
      if (meResponse.ok) {
        const me = await meResponse.json() as User;
        setUser(me); setNickname(me.nickname); setTimezone(me.settings?.timezone || "Asia/Seoul"); setLocale(me.settings?.locale || "ko-KR");
      } else if (meResponse.status === 401) setUser(null);
    } catch { setError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요."); }
    finally { setAuthReady(true); }
  }, []);
  useEffect(() => { queueMicrotask(() => void loadMe()); }, [loadMe]);
  useEffect(() => {
    queueMicrotask(() => setGuestTrades(readGuestTrades()));
  }, []);
  const loadTrades = useCallback(async () => {
    if (!user) {
      setTrades(readGuestTrades());
      return;
    }
    const now = new Date();
    const from = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`;
    const to = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(new Date(now.getFullYear(),now.getMonth()+1,0).getDate()).padStart(2,"0")}`;
    try {
      const response = await apiFetch(`me/trades?from=${from}&to=${to}&page=0&size=100`);
      if (!response.ok) throw new Error("매매 기록을 불러오지 못했습니다.");
      setTrades(((await response.json()) as Page<Trade>).items ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "매매 기록을 불러오지 못했습니다."); }
  }, [user]);
  useEffect(() => { queueMicrotask(() => void loadTrades()); }, [loadTrades]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await apiFetch("me", { method: "PATCH", body: JSON.stringify({ nickname: nickname.trim(), timezone, locale }) });
      if (!response.ok) throw new Error("프로필을 저장하지 못했습니다.");
      setUser((await response.json()) as User); setProfileEdit(false); setNotice("프로필 설정을 저장했습니다.");
    } catch (e) { setError(e instanceof Error ? e.message : "프로필을 저장하지 못했습니다."); }
  }
  async function logout() {
    try {
      const response = await apiFetch("auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("로그아웃하지 못했습니다.");
      setUser(null); setProfileOpen(false); setNotice("로그아웃했습니다.");
    } catch (e) { setError(e instanceof Error ? e.message : "로그아웃하지 못했습니다."); }
  }
  async function saveTrade(trade: Trade) {
    try {
      if (user) {
        const response = await apiFetch("me/trades", { method: "POST", body: JSON.stringify(trade) });
        if (!response.ok) throw new Error("매매 기록을 저장하지 못했습니다.");
        await loadTrades();
      } else {
        const next = [...trades, trade];
        localStorage.setItem(GUEST_TRADES_KEY, JSON.stringify(next)); setGuestTrades(next); setTrades(next);
      }
      setShowTrade(false); setNotice("매매 기록을 저장했습니다.");
    } catch (e) { setError(e instanceof Error ? e.message : "매매 기록을 저장하지 못했습니다."); }
  }
  async function importGuestData() {
    if (!user || importing) return;
    setImporting(true);
    let remainingTrades = readGuestTrades();
    let imported = 0;
    for (const trade of [...remainingTrades]) {
      try {
        const payload = { ...trade }; delete payload.id;
        const response = await apiFetch("me/trades", { method: "POST", body: JSON.stringify(payload) });
        if (!response.ok) continue;
        remainingTrades = remainingTrades.filter((item) => item !== trade); imported++;
        localStorage.setItem(GUEST_TRADES_KEY, JSON.stringify(remainingTrades)); setGuestTrades([...remainingTrades]);
      } catch { /* Keep unacknowledged guest data for a later retry. */ }
    }
    setGuestTrades(remainingTrades); await loadTrades();
    setNotice(imported ? `가져오기 완료: ${imported}개 항목` : "가져올 수 있는 항목이 없습니다. 실패한 항목은 브라우저에 남아 있습니다.");
    setImporting(false);
  }
  async function showLikes() {
    if (!user) { setError("로그인 후 좋아요한 게시글을 볼 수 있습니다."); return; }
    try {
      const response = await apiFetch("me/liked-posts?page=0&size=50");
      if (!response.ok) throw new Error("좋아요한 게시글을 불러오지 못했습니다.");
      const data = await response.json() as Page<{id:string;title:string}>;
      setLikedPosts(data.items ?? []); setProfileEdit(false); setProfileOpen(true);
    } catch (e) { setError(e instanceof Error ? e.message : "좋아요한 게시글을 불러오지 못했습니다."); }
  }
  const openProfile = () => { setProfileOpen((v) => !v); setProfileEdit(false); };
  const beginLogin = () => setProfileOpen(true);

  return <main className="app-shell">
    <aside className="sidebar"><a className="brand" href="#home" onClick={() => setActive("홈")}><span className="brand-mark">T</span><span>tenbagger<small>INVESTING, SIMPLIFIED</small></span></a><div className="side-label">WORKSPACE</div><nav className="side-nav" aria-label="주요 메뉴">{navItems.map((item) => <button key={item} className={active === item ? "nav-item selected" : "nav-item"} onClick={() => { setActive(item); setNotice(""); }}><span className="nav-icon">{navIcons[item]}</span>{item}</button>)}</nav><div className="sidebar-bottom"><button className="profile" onClick={openProfile}><span className="avatar">{user?.nickname?.slice(0,1) || "?"}</span><span><b>{user?.nickname || "로그인"}</b><small>{user ? "내 투자 공간" : "계정 연결"}</small></span><span className="more">···</span></button></div></aside>
    <nav className="mobile-nav" aria-label="앱 메뉴">{navItems.map((item) => <button key={item} className={active === item ? "mobile-nav-item selected" : "mobile-nav-item"} onClick={() => setActive(item)}><span>{navIcons[item]}</span>{item}</button>)}</nav>
    <section className="main-column"><header className="topbar"><div className="breadcrumb">내 투자 공간 <span>/</span> <b>{active}</b></div><div className="top-actions"><span className="market-status"><i /> 시장 정보</span><button aria-label="프로필 설정" className="top-avatar profile-trigger" onClick={openProfile}>{user?.nickname?.slice(0,1) || "?"}</button></div></header>
      <div className="content">
        {error && <div className="toast" role="alert">{error}<button onClick={() => setError("")}>×</button></div>}{notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice("")}>×</button></div>}
        {active === "홈" ? <>
          <MarketOverviewPanel/>
          <div className="bottom-grid"><section className="panel news-panel"><div className="panel-heading"><div><h2>시장 뉴스</h2><p>최근 주식·경제 소식</p></div><button className="text-button" onClick={() => setActive("뉴스")}>뉴스 더보기 →</button></div><LatestNews limit={5}/></section><section className="panel journal-panel"><div className="panel-heading"><div><h2>나의 투자 기록</h2><p>저장된 기록을 확인하세요.</p></div><span className="journal-icon">▤</span></div><div className="journal-summary"><b>{trades.length}<small>건</small></b><span>이번 달 투자 기록</span></div><button className="journal-button" onClick={() => setActive("매매 일지")}>매매 일지 보기 →</button></section></div>
        </> : active === "커뮤니티" ? <><PageHeading active={active}/><Community signedIn={!!user} userId={user?.id} onLogin={beginLogin}/></> : active === "매매 일지" ? <><PageHeading active={active}/><TradeJournal trades={trades} signedIn={!!user} authReady={authReady} onCreate={() => setShowTrade(true)} onReload={() => void loadTrades()}/></> : <><PageHeading active="뉴스"/><section className="panel page-panel"><LatestNews/></section></>}
        <footer className="footer">© TENBAGGER <span>투자는 신중하게, 인사이트는 넓게.</span></footer>
      </div>
    </section>
    {profileOpen && <div className="modal-backdrop" onClick={() => setProfileOpen(false)}><section className="trade-modal profile-modal" onClick={(e) => e.stopPropagation()}><button className="modal-close" onClick={() => setProfileOpen(false)}>×</button>{user ? profileEdit ? <form onSubmit={saveProfile}><h2>프로필 설정</h2><p>계정에 표시할 이름과 지역 설정을 관리합니다.</p><label>닉네임<input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} required/></label><label>시간대<select value={timezone} onChange={(e) => setTimezone(e.target.value)}><option>Asia/Seoul</option><option>America/New_York</option><option>UTC</option></select></label><label>언어<select value={locale} onChange={(e) => setLocale(e.target.value)}><option>ko-KR</option><option>en-US</option></select></label><button className="primary-button modal-submit">설정 저장</button></form> : <><div className="avatar profile-avatar">{user.nickname.slice(0,1)}</div><h2>{user.nickname}</h2><p>{user.email}</p><button className="profile-menu-button" onClick={() => { setProfileEdit(true); setLikedPosts([]); }}>프로필 설정</button><button className="profile-menu-button" onClick={() => void showLikes()}>좋아요한 게시글</button>{likedPosts.map((post) => <p className="liked-post" key={post.id}>{post.title}</p>)}{guestTrades.length > 0 && <button className="profile-menu-button import-button" disabled={importing} onClick={() => void importGuestData()}>{importing ? "가져오는 중…" : `게스트 매매 기록 가져오기 (${guestTrades.length})`}</button>}<button className="profile-menu-button logout-button" onClick={() => void logout()}>로그아웃</button></> : <><div className="modal-symbol">T</div><h2>계정에 로그인</h2><p>투자 기록을 계정에 저장하세요.</p>{!authReady && <p role="status">로그인 옵션을 불러오는 중입니다…</p>}{providers.google && <form method="get" action="/api/oauth2/authorization/google" className="oauth-form"><button className="oauth-button google-button" type="submit"><b>G</b> Google로 계속하기</button></form>}{providers.kakao && <form method="get" action="/api/oauth2/authorization/kakao" className="oauth-form"><button className="oauth-button kakao-button" type="submit"><b>K</b> Kakao로 계속하기</button></form>}{authReady && !providers.google && !providers.kakao && <p className="data-state">현재 사용할 수 있는 로그인 제공자가 없습니다.</p>}</>}</section></div>}
    {showTrade && <TradeForm authenticated={!!user} onClose={() => setShowTrade(false)} onSave={saveTrade}/>}
  </main>;
}

function PageHeading({active}: {active:string}) { return <div className="page-heading"><div className="eyebrow">TENBAGGER WORKSPACE</div><h1>{active}</h1><p>{active === "커뮤니티" ? "실제 투자자의 질문과 경험을 나누세요." : "저장된 투자 기록을 확인하고 관리하세요."}</p></div>; }

function TradeJournal({trades,signedIn,authReady,onCreate,onReload}: {trades:Trade[];signedIn:boolean;authReady:boolean;onCreate:()=>void;onReload:()=>void}) {
  const [calendar, setCalendar] = useState<{date:string;trades:Trade[]}[]>([]);
  const current = new Date(); const month = `${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,"0")}`;
  useEffect(() => { if (signedIn) void apiFetch(`me/trade-calendar?month=${month}`).then(async r => { if (r.ok) { const v=await r.json(); setCalendar(Array.isArray(v)?v:[]); } }); }, [signedIn,month,trades]);
  const offset = new Date(current.getFullYear(),current.getMonth(),1).getDay();
  const days = new Date(current.getFullYear(),current.getMonth()+1,0).getDate();
  const calendarByDate = new Map(calendar.map((day)=>[day.date,day.trades?.length??0]));
  return <section className="panel page-panel"><div className="panel-heading journal-page-heading"><div><h2>{new Intl.DateTimeFormat("ko-KR",{year:"numeric",month:"long"}).format(current)}</h2><p>이번 달 {trades.length}건의 매매 기록</p></div><div><button className="text-button" onClick={onReload}>새로고침</button> <button className="primary-button" disabled={!authReady} onClick={onCreate}>＋ 기록 추가</button></div></div>{signedIn && <div className="calendar"><div className="calendar-week">{["일","월","화","수","목","금","토"].map(x=><span key={x}>{x}</span>)}</div><div className="calendar-days">{Array.from({length:Math.ceil((offset+days)/7)*7},(_,index)=>{const day=index-offset+1;const date=`${month}-${String(day).padStart(2,"0")}`;const count=calendarByDate.get(date)??0;return <span key={index} className={day<1||day>days?"muted-day":count?"trade-day":""}>{day<1?new Date(current.getFullYear(),current.getMonth(),0).getDate()+day:day>days?day-days:day}{count>0&&<i/>}</span>;})}</div></div>}<div className="trade-history"><div className="history-title">최근 기록</div>{trades.length ? trades.map((t,i)=><div className="history-row" key={t.id||i}><span>{new Date(t.tradedAt).toLocaleDateString("ko-KR")}</span><b>{t.stockId}</b><span>{t.side==="BUY"?"매수":"매도"} · {t.quantity}주</span><span className={t.side==="BUY"?"buy-tag":"sell-tag"}>{t.side==="BUY"?"매수":"매도"}</span><b className="history-price">{t.price} {t.currency}</b></div>) : <p className="empty-state">아직 매매 기록이 없습니다. 기록 추가를 눌러 시작하세요.</p>}</div>{!signedIn&&<p className="guest-note">이 브라우저에 저장 중입니다. 로그인하면 계정으로 가져올 수 있습니다.</p>}</section>;
}

function TradeForm({authenticated,onClose,onSave}: {authenticated:boolean;onClose:()=>void;onSave:(trade:Trade)=>Promise<void>}) {
  const [stockId,setStockId]=useState(""); const [currency,setCurrency]=useState("USD"); const [side,setSide]=useState<"BUY"|"SELL">("BUY"); const [quantity,setQuantity]=useState("1"); const [price,setPrice]=useState(""); const [fee,setFee]=useState("0"); const [tradedAt,setTradedAt]=useState(()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16)); const [note,setNote]=useState(""); const [saving,setSaving]=useState(false); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();setSaving(true);setError("");try{await onSave({stockId:stockId.trim().toUpperCase(),side,quantity:Number(quantity),price:Number(price),fee:Number(fee),currency,tradedAt:new Date(tradedAt).toISOString(),note});}catch(x){setError(x instanceof Error?x.message:"기록을 저장하지 못했습니다.");}finally{setSaving(false);}}
  return <div className="modal-backdrop" onClick={onClose}><form className="trade-modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><button type="button" className="modal-close" onClick={onClose}>×</button><div className="modal-symbol">▤</div><h2>매매 기록 남기기</h2><p>{authenticated?"계정에 투자 거래를 저장합니다.":"이 브라우저에 투자 거래를 저장합니다."}</p><label>종목 티커<input value={stockId} onChange={e=>setStockId(e.target.value)} placeholder="예: NVDA, 005930.KS" maxLength={24} required/></label><div className="field-row"><label>거래 유형<select value={side} onChange={e=>setSide(e.target.value as typeof side)}><option value="BUY">매수</option><option value="SELL">매도</option></select></label><label>통화<select value={currency} onChange={e=>setCurrency(e.target.value)}><option>USD</option><option>KRW</option><option>JPY</option><option>EUR</option></select></label></div><label>거래 날짜<input type="datetime-local" value={tradedAt} onChange={e=>setTradedAt(e.target.value)} required/></label><div className="field-row"><label>수량<input type="number" min="0.0001" step="any" value={quantity} onChange={e=>setQuantity(e.target.value)} required/></label><label>가격<input type="number" min="0.0001" step="any" value={price} onChange={e=>setPrice(e.target.value)} required/></label></div><label>수수료<input type="number" min="0" step="any" value={fee} onChange={e=>setFee(e.target.value)} required/></label><label>메모<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={2000} rows={3}/></label>{error&&<p role="alert" className="form-error">{error}</p>}<button className="primary-button modal-submit" disabled={saving}>{saving?"저장 중…":"기록 저장하기"}</button></form></div>;
}
