"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type Post = { id: string; authorId?: string; category: "ALL" | "KR" | "US"; title: string; content: string; nickname?: string; createdAt: string; likeCount: number; commentCount: number; liked: boolean };
type Comment = { id: string; authorId?: string; content: string; nickname?: string; createdAt: string };
type Page<T> = { items: T[] };
const categoryLabel = { ALL: "투자 이야기", KR: "국내주식", US: "미국주식" };

export function Community({ signedIn, userId, onLogin }: { signedIn: boolean; userId?: string; onLogin: () => void }) {
  const [category, setCategory] = useState<"ALL" | "KR" | "US" | "">("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [compose, setCompose] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [newCategory, setNewCategory] = useState<"ALL" | "KR" | "US">("ALL");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState("");
  const [editing, setEditing] = useState<Post | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({ page: "0", size: "50" });
      if (category) query.set("category", category);
      const response = await apiFetch(`community/posts?${query}`);
      if (!response.ok) throw new Error(response.status === 501 ? "커뮤니티 API가 아직 구현되지 않았습니다." : "게시글을 불러오지 못했습니다.");
      const data = await response.json() as Page<Post>;
      setPosts(data.items ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "게시글을 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }, [category]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  async function submitPost(event: React.FormEvent) {
    event.preventDefault(); setBusy("post"); setError("");
    try {
      const response = await apiFetch("community/posts", { method: "POST", body: JSON.stringify({ category: newCategory, title: title.trim(), content: body.trim() }) });
      if (!response.ok) throw new Error(response.status === 401 ? "로그인이 필요합니다." : "게시글을 저장하지 못했습니다.");
      setCompose(false); setTitle(""); setBody(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "게시글을 저장하지 못했습니다."); }
    finally { setBusy(""); }
  }
  async function toggleLike(post: Post) {
    if (!signedIn) { onLogin(); return; }
    setBusy(post.id);
    try {
      const response = await apiFetch(`community/posts/${post.id}/like`, { method: post.liked ? "DELETE" : "PUT" });
      if (!response.ok) throw new Error(response.status === 401 ? "로그인이 필요합니다." : "좋아요를 저장하지 못했습니다.");
      setPosts((items) => items.map((item) => item.id === post.id ? { ...item, liked: !item.liked, likeCount: item.likeCount + (item.liked ? -1 : 1) } : item));
    } catch (e) { setError(e instanceof Error ? e.message : "좋아요를 저장하지 못했습니다."); }
    finally { setBusy(""); }
  }
  async function toggleComments(id: string) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id); setComments([]); setError("");
    try {
      const response = await apiFetch(`community/posts/${id}/comments?page=0&size=50`);
      if (!response.ok) throw new Error("댓글을 불러오지 못했습니다.");
      const data = await response.json() as Page<Comment>; setComments(data.items ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "댓글을 불러오지 못했습니다."); }
  }
  async function submitComment(event: React.FormEvent) {
    event.preventDefault(); if (!expanded || !comment.trim()) return;
    setBusy("comment");
    try {
      const response = await apiFetch(`community/posts/${expanded}/comments`, { method: "POST", body: JSON.stringify({ content: comment.trim() }) });
      if (!response.ok) throw new Error(response.status === 401 ? "로그인이 필요합니다." : "댓글을 저장하지 못했습니다.");
      setComment("");
      const latestResponse = await apiFetch(`community/posts/${expanded}/comments?page=0&size=50`);
      if (latestResponse.ok) setComments(((await latestResponse.json()) as Page<Comment>).items ?? []);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "댓글을 저장하지 못했습니다."); }
    finally { setBusy(""); }
  }
  async function saveEdit(event: React.FormEvent) {
    event.preventDefault(); if (!editing) return; setBusy("edit");
    try {
      const response = await apiFetch(`community/posts/${editing.id}`, { method: "PUT", body: JSON.stringify({ category: editing.category, title: editing.title.trim(), content: editing.content.trim() }) });
      if (!response.ok) throw new Error("게시글을 수정하지 못했습니다.");
      setEditing(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "게시글을 수정하지 못했습니다."); }
    finally { setBusy(""); }
  }
  async function deletePost(post: Post) {
    if (!window.confirm("이 게시글을 삭제할까요?")) return;
    setBusy(post.id);
    try {
      const response = await apiFetch(`community/posts/${post.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("게시글을 삭제하지 못했습니다.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "게시글을 삭제하지 못했습니다."); }
    finally { setBusy(""); }
  }
  async function deleteComment(id: string) {
    if (!window.confirm("이 댓글을 삭제할까요?")) return;
    try {
      const response = await apiFetch(`community/comments/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("댓글을 삭제하지 못했습니다.");
      if (expanded) { const latest = await apiFetch(`community/posts/${expanded}/comments?page=0&size=50`); if (latest.ok) setComments(((await latest.json()) as Page<Comment>).items ?? []); }
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "댓글을 삭제하지 못했습니다."); }
  }

  return <>
    <div className="filter-pills news-filters">{([["", "전체"], ["ALL", "투자 이야기"], ["KR", "국내주식"], ["US", "미국주식"]] as const).map(([value, label]) => <button key={value || "all"} className={category === value ? "filter-pill active" : "filter-pill"} onClick={() => setCategory(value)}>{label}</button>)}<button className="primary-button write-post" onClick={() => signedIn ? setCompose(true) : onLogin()}>＋ 글쓰기</button></div>
    {error && <p className="data-state" role="alert">{error}</p>}
    {loading ? <p className="data-state" role="status">게시글을 불러오는 중입니다…</p> : posts.length === 0 ? <p className="data-state">아직 게시글이 없습니다. 첫 글을 작성해 보세요.</p> : <section className="community-list">{posts.map((post) => <article className="panel post-card" key={post.id}>
      <span className="post-category">{categoryLabel[post.category] ?? post.category}</span><h3>{post.title}</h3><p>{post.content}</p>
      <div className="post-meta"><span className="tiny-avatar">{(post.nickname || "회원").slice(0, 1)}</span>{post.nickname || "회원"}<span>·</span>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(post.createdAt))}<span className="post-stats"><button className={post.liked ? "community-action liked" : "community-action"} disabled={busy === post.id} onClick={() => void toggleLike(post)}>♡ {post.likeCount}</button><button className="community-action" onClick={() => void toggleComments(post.id)}>▤ {post.commentCount}</button>{userId && post.authorId === userId && <><button className="community-action" onClick={() => setEditing(post)}>수정</button><button className="community-action" onClick={() => void deletePost(post)}>삭제</button></>}</span></div>
      {expanded === post.id && <div className="comment-thread"><h4>댓글</h4>{comments.map((item) => <p className="comment-row" key={item.id}><b>{item.nickname || "회원"}</b> {item.content}{signedIn && item.authorId === userId && <button className="community-action comment-delete" onClick={() => void deleteComment(item.id)}>삭제</button>}</p>)}{comments.length === 0 && <p className="muted-copy">첫 댓글을 남겨 보세요.</p>}<form className="comment-form" onSubmit={submitComment}><input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={signedIn ? "댓글을 입력하세요" : "로그인 후 댓글을 작성할 수 있어요"} disabled={!signedIn}/>{signedIn ? <button className="primary-button" disabled={busy === "comment" || !comment.trim()}>등록</button> : <button type="button" className="primary-button" onClick={onLogin}>로그인</button>}</form></div>}
    </article>)}</section>}
    {compose && <div className="modal-backdrop" onClick={() => setCompose(false)}><form className="trade-modal" onSubmit={submitPost} onClick={(e) => e.stopPropagation()}><button type="button" className="modal-close" onClick={() => setCompose(false)}>×</button><h2>게시글 작성</h2><p>투자 관점과 질문을 커뮤니티에 공유하세요.</p><label>게시판<select value={newCategory} onChange={(e) => setNewCategory(e.target.value as typeof newCategory)}><option value="ALL">투자 이야기</option><option value="KR">국내주식</option><option value="US">미국주식</option></select></label><label>제목<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required /></label><label>내용<textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={10000} rows={5} required /></label><button className="primary-button modal-submit" disabled={busy === "post"}>{busy === "post" ? "저장 중…" : "게시글 등록"}</button></form></div>}
    {editing && <div className="modal-backdrop" onClick={() => setEditing(null)}><form className="trade-modal" onSubmit={saveEdit} onClick={(e) => e.stopPropagation()}><button type="button" className="modal-close" onClick={() => setEditing(null)}>×</button><h2>게시글 수정</h2><label>게시판<select value={editing.category} onChange={(e) => setEditing({...editing,category:e.target.value as Post["category"]})}><option value="ALL">투자 이야기</option><option value="KR">국내주식</option><option value="US">미국주식</option></select></label><label>제목<input value={editing.title} onChange={(e) => setEditing({...editing,title:e.target.value})} required maxLength={200}/></label><label>내용<textarea value={editing.content} onChange={(e) => setEditing({...editing,content:e.target.value})} required maxLength={10000} rows={5}/></label><button className="primary-button modal-submit" disabled={busy==="edit"}>수정 저장</button></form></div>}
  </>;
}
