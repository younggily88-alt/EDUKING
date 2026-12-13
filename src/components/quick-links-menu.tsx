"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { addQuickLink, deleteQuickLink, updateQuickLink } from "@/app/link-actions";

type Link = { id: number; title: string; url: string };

const inputClass =
  "w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500";

// 헤더 '📁 바로가기' 펼침 메뉴: 링크는 새 탭으로 열고, '관리'에서 추가·수정·삭제한다.
export function QuickLinksMenu({ links, failed = false }: { links: Link[]; failed?: boolean }) {
  const [open, setOpen] = useState(false);
  const [managing, setManaging] = useState(false);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  // 메뉴 바깥을 누르거나 Esc를 누르면 닫는다.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function startEdit(link: Link | null) {
    setError(null);
    setEditingId(link ? link.id : "new");
    setTitle(link?.title ?? "");
    setUrl(link?.url ?? "");
  }

  function run(action: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (r.ok) after?.();
      else setError(r.error ?? "처리하지 못했어요.");
    });
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const id = editingId;
    run(
      () => (id === "new" ? addQuickLink(title, url) : updateQuickLink(Number(id), title, url)),
      () => setEditingId(null),
    );
  }

  const form = (
    <form onSubmit={save} className="space-y-2 rounded-lg bg-brand-50/60 p-2.5">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={40}
        placeholder="이름 (예: 공용 드라이브)"
        aria-label="바로가기 이름"
        required
        disabled={pending}
        className={inputClass}
      />
      <input
        type="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://drive.google.com/..."
        aria-label="바로가기 주소"
        required
        disabled={pending}
        className={inputClass}
      />
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setEditingId(null)}
          className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-50"
        >
          취소
        </button>
        <button
          type="submit"
          disabled={pending || !title.trim() || !url.trim()}
          className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>
    </form>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg px-2 py-1 text-sm text-stone-600 hover:bg-brand-50 hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        📁 바로가기 ▾
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-2 shadow-lg">
          {failed ? (
            <p className="px-2 py-3 text-sm text-red-600">바로가기를 불러오지 못했어요.</p>
          ) : (
            <>
              {links.length === 0 && editingId === null && (
                <p className="px-2 py-3 text-sm text-stone-500">
                  등록한 바로가기가 없어요. 아래 &apos;+ 추가&apos;로 공유 폴더 주소를 넣어 보세요.
                </p>
              )}
              <ul className="space-y-0.5">
                {links.map((l) =>
                  managing && editingId === l.id ? (
                    <li key={l.id}>{form}</li>
                  ) : (
                    <li key={l.id} className="flex items-center gap-1">
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpen(false)}
                        className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-sm text-stone-700 hover:bg-brand-50 hover:text-brand-700"
                        title={l.url}
                      >
                        {l.title} ↗
                      </a>
                      {managing && (
                        <>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => startEdit(l)}
                            className="rounded px-1.5 py-1 text-xs text-brand-700 hover:bg-brand-50"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => {
                              if (confirm(`'${l.title}' 바로가기를 삭제할까요?`)) {
                                run(() => deleteQuickLink(l.id));
                              }
                            }}
                            className="rounded px-1.5 py-1 text-xs text-red-600 hover:bg-red-50"
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </li>
                  ),
                )}
              </ul>

              {editingId === "new" && <div className="mt-1">{form}</div>}
              {error && (
                <p role="alert" className="px-2 pt-1 text-xs text-red-600">
                  {error}
                </p>
              )}

              <div className="mt-1 flex justify-between border-t border-stone-100 px-1 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setManaging(true);
                    startEdit(null);
                  }}
                  className="rounded px-1.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                >
                  + 추가
                </button>
                {links.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setManaging((m) => !m);
                      setEditingId(null);
                      setError(null);
                    }}
                    className="rounded px-1.5 py-1 text-xs text-stone-500 hover:bg-stone-50"
                  >
                    {managing ? "관리 끝" : "관리"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
