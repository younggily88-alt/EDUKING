"use client";

import { useSyncExternalStore } from "react";

// 면접 문항 카드에서 마지막으로 고른 채점 기준표를 이 브라우저에 기억한다.
// "" = 기본 기준. 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 늘 기본 기준으로 돌아간다.
const KEY = "eduking:interview-rubric";
const listeners = new Set<() => void>();

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDefaultRubric(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function saveDefaultRubric(value: string) {
  try {
    window.localStorage.setItem(KEY, value);
  } catch {
    // 저장하지 못해도 이번 선택은 그대로 쓴다.
  }
  listeners.forEach((l) => l());
}
