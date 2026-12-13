import { cn } from "@/lib/utils"
import { toneColor, type Tone } from "./theme"

export interface Part {
  label: string
  value: number
  tone: Tone
}

/** One whole split into parts, sized against `max` so several bars can share a scale. */
export function SplitBar({
  parts,
  max,
  className,
}: {
  parts: Part[]
  max?: number
  className?: string
}) {
  const total = parts.reduce((sum, p) => sum + p.value, 0)
  const scale = max ?? total
  return (
    <div
      aria-hidden="true"
      className={cn("flex h-7 gap-0.5", className)}
      style={{ width: scale > 0 ? `${(total / scale) * 100}%` : 0 }}
    >
      {parts
        .filter((p) => p.value > 0)
        .map((p) => (
          <div
            key={p.label}
            className="min-w-0.5 rounded-[3px] transition-[flex-grow] duration-200 motion-reduce:transition-none"
            style={{
              flex: `${p.value} 0 0`,
              backgroundColor: toneColor[p.tone],
            }}
          />
        ))}
    </div>
  )
}

export function Swatch({
  tone,
  className,
}: {
  tone: Tone
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)}
      style={{ backgroundColor: toneColor[tone] }}
    />
  )
}
