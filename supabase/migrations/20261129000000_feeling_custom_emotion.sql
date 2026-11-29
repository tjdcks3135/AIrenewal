-- 감정 칩 8개에 없는 마음을 사용자가 직접 이름 붙인다 (docs/FEATURES.md §3.1·§5, PAGES.md §7)
-- - emotion 에 'custom'(직접 입력) 추가 — 이때 이름은 emotion_label 에 (최대 12자)
-- - 감정 칩을 고르면 색은 감정마다 정해진 색상, 직접 입력이면 사용자가 고른 색상 (hue — 20261127 마이그레이션)
-- - emotion·emotion_label 은 분석용으로 화면에 보이지 않는다
-- 주의: 'custom' 을 추가한 같은 트랜잭션 안에서는 그 값을 쓸 수 없어 제약에서 'custom' 을 직접 비교하지 않는다

alter type public.emotion add value if not exists 'custom';

alter table public.feelings
  add column if not exists emotion_label text
  constraint feelings_emotion_label_length check (emotion_label is null or char_length(btrim(emotion_label)) between 1 and 12);

-- 사용자는 emotion_label 도 직접 넣는다 (컬럼 단위 권한 — init 마이그레이션 참고)
grant insert (emotion_label) on public.feelings to authenticated;

notify pgrst, 'reload schema';
