"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextArea } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { AUTH_TEXT } from "@/content/auth";
import { GROW_TEXT } from "@/content/grow";
import { CUSTOM_HUES, EMOTION_HUE, EMOTION_LABEL_MAX, EMOTIONS, type FeelingEmotion } from "@/content/taxonomy";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/cn";
import { FEELING_MAX_LENGTH, insertFeeling } from "@/lib/data";
import { feelingCss } from "@/lib/feelingColor";

// AI키우기 입력창 — 감정 칩 8개 + [직접 입력] + 경험(최대 300자) + [전하기] (PAGES.md §7)
// 마음의 색: 감정 칩은 감정마다 정해진 색(EMOTION_HUE), [직접 입력]은 이름을 쓰고 옆의 색 버튼으로 견본 12색 중 고른다.
// 감정·직접 입력한 이름은 분석용 — 안개 속 마음에는 색만 보인다.
// 비로그인: "조합원이 되어 아이에게 마음을 전해보세요" + [가입하기] [로그인] (돌아올 곳: 지금 페이지)
// 상태(FEATURES.md §6): 제출 중 버튼 비활성 + 로딩, 같은 내용 2초 안 재제출 방지, 오류는 토스트 + 입력 유지
// 성공: 입력을 비우고 "전해졌어요…" — 새 마음은 실시간으로 안개 속에 나타나고 그쪽으로 돈다

const RESUBMIT_GUARD_MS = 2000;
const SUCCESS_SHOW_MS = 4000;
const DEFAULT_CUSTOM_HUE = CUSTOM_HUES[6];

// 안개 위 유리 패널: 흰 박스 대신 바탕색 반투명 + 뒤 흐림 → 안개에 녹아든다 (DESIGN.md §1.6 --blur-glass)
const SURFACE = "rounded-glass border border-line/60 bg-bg/55 p-5 backdrop-blur-glass";
// 입력 패널: 흰 바탕 + 뒤 흐림. 고른 마음의 색은 이야기 칸에만 — 테두리에서 안쪽으로 은은하게 (DESIGN.md §1.6 --glow-inset)
const FORM_SURFACE = "rounded-glass border border-line/60 bg-surface/85 p-5 backdrop-blur-glass";
/** 안쪽 빛의 진하기 */
const GLOW_ALPHA = 0.85;

export function FeelingInput({ className }: { className?: string }) {
  const auth = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const [emotion, setEmotion] = useState<FeelingEmotion | null>(null);
  // 직접 입력: 마음의 이름과 고른 색
  const [label, setLabel] = useState("");
  const [customHue, setCustomHue] = useState<number>(DEFAULT_CUSTOM_HUE);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const labelInput = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const last = useRef<{ key: string; at: number } | null>(null);

  // "전해졌어요" 는 잠시 보였다가 사라진다
  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), SUCCESS_SHOW_MS);
    return () => clearTimeout(t);
  }, [sent]);

  if (auth.status === "loading") {
    return <Skeleton className={cn("h-10 w-full", className)} />;
  }

  if (auth.status === "guest") {
    const next = encodeURIComponent(pathname);
    return (
      <div className={cn(SURFACE, "flex flex-col items-center gap-4 text-center", className)}>
        <p className="text-body text-text">{GROW_TEXT.input.guest}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href={`/join?next=${next}`}>{GROW_TEXT.input.join}</ButtonLink>
          <ButtonLink href={`/login?next=${next}`} variant="secondary">
            {GROW_TEXT.input.login}
          </ButtonLink>
        </div>
      </div>
    );
  }

  const custom = emotion === "custom";
  const hue = emotion === null || custom ? customHue : EMOTION_HUE[emotion];
  const trimmed = body.trim();
  const trimmedLabel = label.trim();
  const ready =
    emotion !== null &&
    (!custom || trimmedLabel.length > 0) &&
    trimmed.length > 0 &&
    trimmed.length <= FEELING_MAX_LENGTH;

  function chooseCustom() {
    setEmotion("custom");
    requestAnimationFrame(() => labelInput.current?.focus());
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ready || sending || emotion === null) return;
    const key = `${emotion}:${trimmedLabel}:${trimmed}`;
    const now = Date.now();
    if (last.current && last.current.key === key && now - last.current.at < RESUBMIT_GUARD_MS) return;
    last.current = { key, at: now };

    setSending(true);
    try {
      await insertFeeling(emotion, hue, trimmed, custom ? trimmedLabel : undefined);
      setBody("");
      setEmotion(null);
      setLabel("");
      setPaletteOpen(false);
      setSent(true);
    } catch {
      // 입력 내용은 그대로 둔다 (FEATURES.md §6)
      toast.show({ tone: "error", message: AUTH_TEXT.errors.network });
    } finally {
      setSending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(FORM_SURFACE, "flex flex-col gap-3 text-left", className)}
    >
      <fieldset className="flex flex-col items-center gap-3">
        {/* 칩만으로 뜻이 분명해 안내는 스크린리더에만 — 돔을 덜 가리도록 입력창을 낮게 */}
        <legend className="sr-only">{GROW_TEXT.input.emotionLegend}</legend>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {EMOTIONS.map((e) => (
            <Chip
              key={e.key}
              look="light"
              selected={emotion === e.key}
              muted={emotion !== null}
              style={emotion === e.key ? { borderColor: feelingCss(EMOTION_HUE[e.key]) } : undefined}
              onClick={() => {
                setEmotion(e.key);
                setPaletteOpen(false);
              }}
              disabled={sending}
            >
              <HueDot hue={EMOTION_HUE[e.key]} />
              {e.label}
            </Chip>
          ))}

          {/* 직접 입력: 칩 자리에서 이름 입력칸 + 색 버튼으로 바뀐다 */}
          {custom ? (
            <span
              className="inline-flex h-6 items-center gap-2 rounded-sm border bg-surface pr-3 pl-2"
              style={{ borderColor: feelingCss(customHue) }}
            >
              <button
                type="button"
                onClick={() => setPaletteOpen((o) => !o)}
                aria-expanded={paletteOpen}
                aria-controls="feeling-palette"
                aria-label={GROW_TEXT.input.colorButton}
                title={GROW_TEXT.input.colorButton}
                disabled={sending}
                className="flex size-5 items-center justify-center rounded-pill hover:bg-surface-2"
              >
                <HueDot hue={customHue} />
              </button>
              <input
                ref={labelInput}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={EMOTION_LABEL_MAX}
                size={8}
                placeholder={GROW_TEXT.input.customPlaceholder}
                aria-label={GROW_TEXT.input.customLabel}
                disabled={sending}
                className="bg-transparent text-caption font-medium text-text outline-none placeholder:text-text-3"
              />
            </span>
          ) : (
            <Chip look="light" selected={false} muted={emotion !== null} onClick={chooseCustom} disabled={sending}>
              + {GROW_TEXT.input.custom}
            </Chip>
          )}
        </div>

        {/* 색 견본 12가지 — 같은 채도·밝기라 어떤 색을 골라도 안개와 어울린다 */}
        {custom && paletteOpen && (
          <div id="feeling-palette" role="radiogroup" aria-label={GROW_TEXT.input.colorButton} className="flex flex-wrap justify-center gap-2">
            {CUSTOM_HUES.map((h, i) => (
              <button
                key={h}
                type="button"
                role="radio"
                aria-checked={customHue === h}
                aria-label={GROW_TEXT.input.colorAria(i + 1)}
                onClick={() => {
                  setCustomHue(h);
                  setPaletteOpen(false);
                  labelInput.current?.focus();
                }}
                className={cn(
                  "size-5 rounded-pill border-2 transition-transform duration-fast ease-out hover:scale-110",
                  customHue === h ? "border-action" : "border-surface",
                )}
                style={{ background: feelingCss(h) }}
              />
            ))}
          </div>
        )}
      </fieldset>

      {/* 이야기 칸과 [전하기]를 한 줄에 — 패널을 낮게 해 안개를 덜 가린다 */}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <TextArea
            label={GROW_TEXT.input.bodyLabel}
            placeholder={GROW_TEXT.input.placeholder}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={FEELING_MAX_LENGTH}
            showCount
            help={sent ? GROW_TEXT.input.success : undefined}
            rows={2}
            disabled={sending}
            surface="glass"
            hideLabel
            className="glow-inset resize-none"
            // 고른 마음의 색 → 이야기 칸의 테두리와 안쪽 빛 (값은 사용자가 고른 색이라 스타일 속성으로)
            style={
              emotion !== null
                ? ({ "--glow-color": feelingCss(hue, GLOW_ALPHA), borderColor: feelingCss(hue, GLOW_ALPHA) } as CSSProperties)
                : undefined
            }
          />
        </div>
        <Button type="submit" disabled={!ready} loading={sending}>
          {GROW_TEXT.input.submit}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {sent ? GROW_TEXT.input.success : ""}
      </p>
    </form>
  );
}

/** 마음의 색 점 (색은 고정 채도·밝기 규칙으로 계산한 값이라 스타일 속성으로) */
function HueDot({ hue }: { hue: number }) {
  return <span aria-hidden className="size-3 shrink-0 rounded-pill" style={{ background: feelingCss(hue) }} />;
}
