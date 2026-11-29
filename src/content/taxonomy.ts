// 감정·커뮤니티 카테고리 — 원본: docs/FEATURES.md §5 (enum), docs/DESIGN.md §1.2–1.3 (색)
// key 는 DB enum 값과 같다.

export const EMOTIONS = [
  { key: "longing", label: "그리움" },
  { key: "hope", label: "희망" },
  { key: "joy", label: "기쁨" },
  { key: "loneliness", label: "외로움" },
  { key: "calm", label: "평온" },
  { key: "sadness", label: "슬픔" },
  { key: "fear", label: "두려움" },
  { key: "anger", label: "분노" },
] as const;

export type Emotion = (typeof EMOTIONS)[number]["key"];

/** DB 에 저장되는 감정 — 칩 8개 + 직접 입력(custom, 이름은 emotion_label) (FEATURES.md §5) */
export type FeelingEmotion = Emotion | "custom";

/**
 * 감정마다 정해진 마음의 색상(hue) — DESIGN.md §1.3 감정 팔레트 색의 색상값.
 * 채도·밝기는 --feeling-saturation / --feeling-lightness 로 고정 (안개와 같은 규칙)
 */
export const EMOTION_HUE: Record<Emotion, number> = {
  longing: 267,
  hope: 84,
  joy: 44,
  loneliness: 233,
  calm: 179,
  sadness: 217,
  fear: 290,
  anger: 5,
};

/** 직접 입력할 때 고르는 색 12가지 — 색상 띠 대신 같은 채도·밝기의 견본 (DESIGN.md §1.3) */
export const CUSTOM_HUES = [0, 20, 40, 60, 90, 130, 165, 190, 215, 245, 280, 320] as const;

export const EMOTION_LABEL_MAX = 12;

export const CATEGORIES = [
  { key: "discussion", label: "키움 토론" },
  { key: "today", label: "오늘의 마음" },
  { key: "kit", label: "생존키트" },
  { key: "meetup", label: "만남 제안" },
] as const;

export type Category = (typeof CATEGORIES)[number]["key"];
