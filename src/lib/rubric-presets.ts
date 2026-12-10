// 채점 기준표 관리에서 '…기준으로 만들기' 버튼이 편집기에 미리 채워 넣는 기준표 모음.
// 화면(클라이언트)과 서버가 함께 쓰므로 서버 전용 코드를 import하지 않는다.
import type { RubricCriterion } from "@/db/schema";
import { RECOMMENDED_INTERVIEW_RUBRIC } from "./interview-config";

export type RubricPreset = {
  // 버튼에 보이는 글자
  label: string;
  name: string;
  criteria: readonly RubricCriterion[];
};

// 논술형(교직·교양) 답안용 기준표. 모의 답안에서 반복된 감점 패턴을 항목마다 하나씩 잡도록 만들었다:
// 문항이 묻는 대상 비껴가기, 원인 진단 없는 방안 나열, 일회성 행사·대회 위주 방안,
// 부정확한 정책 명칭, 환류 없는 마무리.
export const RECOMMENDED_ESSAY_RUBRIC = {
  name: "논술 답안 고득점 기준",
  criteria: [
    {
      name: "문항 요구 정확성",
      maxPoints: 20,
      description:
        "상(17~20): 문항의 주어와 동사(누가, 무엇을 하라는가)에 정확히 답하고, 문항 머리글의 키워드를 방안마다 반영한다. 중(10~16): 키워드 일부를 놓치거나, 장학사의 지원을 묻는데 학교나 교사가 할 일을 섞어 답한다. 하(0~9): 문항이 묻는 대상과 다른 답을 한다.",
    },
    {
      name: "원인 진단과 방안 대응",
      maxPoints: 20,
      description:
        "상(17~20): 문제의 원인 2~3개를 먼저 짚고, 방안이 원인과 하나씩 맞물린다. 중(10~16): 원인 진단이 없거나 방안과 따로 논다. 하(0~9): 원인 없이 방안만 나열한다.",
    },
    {
      name: "방안의 체계성",
      maxPoints: 25,
      description:
        "상(21~25): 일회성 행사, 대회, 자료집이 아니라 체계를 바꾸는 방안(책임 구조, 평가, 협의체, 단계별 일정)이고, 누가·언제·어떻게가 있으며 방안끼리 겹치지 않는다. 중(13~20): 행사·연수·홍보 위주이거나 방안이 서로 겹친다. 하(0~12): '노력하겠다' 수준의 다짐에 그친다.",
    },
    {
      name: "정책 근거 정확성",
      maxPoints: 20,
      description:
        "상(17~20): 2027 전남광주교육 주요업무계획 등의 사업명을 정확히 인용하고, 계획에 있는 사업을 '없다'거나 '부족하다'고 단정하지 않는다. 중(10~16): 명칭이 부정확하거나 근거가 하나뿐이다. 하(0~9): 근거가 없거나 틀렸다. 확인할 수 없는 사업명은 감점하지 말고 comment에 '확인 필요'로 적는다.",
    },
    {
      name: "환류와 마무리",
      maxPoints: 15,
      description:
        "상(13~15): 점검과 개선으로 이어지는 환류 장치가 있고, 기대효과가 문항의 목적과 연결된다. 중(8~12): 기대효과만 있고 환류가 없다. 하(0~7): 마무리가 없다.",
    },
  ],
} as const;

export const INTERVIEW_RUBRIC_PRESETS: RubricPreset[] = [
  { label: "면접 추천 기준으로 만들기", ...RECOMMENDED_INTERVIEW_RUBRIC },
  { label: "논술 고득점 기준으로 만들기", ...RECOMMENDED_ESSAY_RUBRIC },
];

export const ASSIGNMENT_RUBRIC_PRESETS: RubricPreset[] = [
  { label: "논술 고득점 기준으로 만들기", ...RECOMMENDED_ESSAY_RUBRIC },
];
