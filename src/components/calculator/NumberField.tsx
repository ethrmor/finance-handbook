import { useId, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

interface NumberFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max: number
  step: number
  /** Slider range when typing should allow more than dragging does */
  slideMax?: number
  prefix?: string
  suffix?: string
  hint?: ReactNode
  slider?: boolean
  /** Hide the label visually when a column header already says it */
  hideLabel?: boolean
  className?: string
}

const show = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 })

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step,
  slideMax = max,
  prefix,
  suffix,
  hint,
  slider = true,
  hideLabel = false,
  className,
}: NumberFieldProps) {
  const id = useId()
  // What's being typed. Kept apart from the value so half-finished numbers
  // ("", "2.", "1") never get rewritten under the cursor.
  const [draft, setDraft] = useState<string | null>(null)

  const parsed = draft === null ? value : parse(draft)
  const outOfRange = parsed !== null && (parsed < min || parsed > max)
  const invalid =
    draft !== null && (outOfRange || (parsed === null && draft.trim() !== ""))
  const range = `${prefix ?? ""}${show(min)} to ${prefix ?? ""}${show(max)}${suffix === "%" ? "%" : ""}`

  function type(text: string) {
    setDraft(text)
    const n = parse(text)
    if (n !== null && n >= min && n <= max) onChange(n)
  }

  function finish() {
    if (draft !== null) {
      const n = parse(draft)
      if (n !== null) onChange(clamp(n, min, max))
    }
    setDraft(null)
  }

  function nudge(direction: 1 | -1) {
    const next = clamp(round(value + direction * step), min, max)
    onChange(next)
    setDraft(show(next))
  }

  const messageId = invalid ? `${id}-error` : hint ? `${id}-hint` : undefined

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className={cn("text-sm leading-snug", hideLabel && "sr-only")}
        >
          {label}
        </label>
        <div
          className={cn(
            "flex h-10 shrink-0 items-center rounded-md border border-field bg-background px-2.5 text-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25 hover:border-foreground/50",
            invalid &&
              "border-destructive focus-within:border-destructive focus-within:ring-destructive/25",
            hideLabel ? "w-full" : "w-32"
          )}
        >
          {prefix && <span className="text-tool-ink">{prefix}</span>}
          <input
            id={id}
            type="text"
            inputMode={min < 0 ? "text" : "decimal"}
            autoComplete="off"
            value={draft ?? show(value)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => type(e.target.value)}
            onBlur={finish}
            onKeyDown={(e) => {
              if (e.key === "Enter") finish()
              if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                e.preventDefault()
                nudge(e.key === "ArrowUp" ? 1 : -1)
              }
            }}
            aria-invalid={invalid || undefined}
            aria-describedby={messageId}
            className="w-full min-w-0 bg-transparent text-right text-base tabular-nums outline-none sm:text-sm"
          />
          {suffix && (
            <span className={cn("text-tool-ink", suffix !== "%" && "pl-1")}>
              {suffix}
            </span>
          )}
        </div>
      </div>
      {slider && (
        <input
          type="range"
          aria-label={label}
          aria-valuetext={`${prefix ?? ""}${show(value)}${suffix === "%" ? "%" : suffix ? ` ${suffix}` : ""}`}
          min={min}
          max={slideMax}
          step={step}
          value={Math.min(value, slideMax)}
          onChange={(e) => {
            setDraft(null)
            onChange(round(Number(e.target.value)))
          }}
          className="range mt-1"
          style={
            {
              "--fill": `${((Math.min(value, slideMax) - min) / (slideMax - min)) * 100}%`,
            } as React.CSSProperties
          }
        />
      )}
      {invalid ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
          Enter a number from {range}.
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-sm text-tool-ink">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

function parse(text: string): number | null {
  const cleaned = text.replace(/[\s,$%]/g, "")
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null
  return Number(cleaned)
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

/** Strips floating point dust such as 6.6000000000000005. */
function round(n: number) {
  return Math.round(n * 1000) / 1000
}
