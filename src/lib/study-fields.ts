// 스터디 기록 입력값. 할 일은 폼에서 한 줄에 하나씩 받는다.
export type StudyValues = {
  round: string;
  date: string;
  attendees: string;
  discussion: string;
  decisions: string;
  todos: string;
};

export const STUDY_LIMITS = {
  attendees: 200,
  discussion: 5000,
  decisions: 3000,
  todo: 200,
  todoCount: 20,
} as const;

export const splitTodoLines = (value: string) =>
  value
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
