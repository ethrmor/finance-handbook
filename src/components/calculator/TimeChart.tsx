import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { moneyShort } from "@/lib/format"
import {
  CHART_LEFT as LEFT,
  CHART_RIGHT as RIGHT,
  toneColor,
  type Tone,
} from "./theme"

export interface Series {
  label: string
  tone: Tone
  values: number[]
  /** Fill under the line. With `stacked`, fills down to the series below. */
  area?: boolean
}

interface TimeChartProps {
  /** What the chart shows, for screen readers */
  label: string
  series: Series[]
  /** Text for each point, such as "Year 12" */
  pointLabel: (index: number) => string
  /** Tick text under the axis */
  tickLabel: (index: number) => string
  /** Spacing options for ticks, smallest first */
  tickSteps?: number[]
  formatValue: (n: number) => string
  formatAxis?: (n: number) => string
  /** Point shown when nobody is exploring. Defaults to the last one. */
  rest?: number
  stacked?: boolean
  /** Shade the space between the first two series */
  shadeBetween?: Tone
  /** Horizontal line to aim for */
  target?: { value: number; label: string }
  /** Extra figures in the readout, such as a total or a difference */
  extra?: (index: number) => { label: string; value: string }[]
  height?: number
  /** Start the axis at zero. Off only where zero would hide the story. */
  fromZero?: boolean
  /** Rendered under the plot with the current index, sharing its margins */
  below?: (index: number, exploring: boolean) => ReactNode
}

const TOP = 14
const BOTTOM = 26

export function TimeChart({
  label,
  series,
  pointLabel,
  tickLabel,
  tickSteps = [1, 2, 5, 10, 20],
  formatValue,
  formatAxis = moneyShort,
  rest,
  stacked = false,
  shadeBetween,
  target,
  extra,
  height = 230,
  fromZero = true,
  below,
}: TimeChartProps) {
  const [box, width] = useWidth(640)
  const [picked, setPicked] = useState<number | null>(null)

  const count = series[0].values.length
  const last = count - 1
  const resting = Math.min(rest ?? last, last)
  const at = Math.min(picked ?? resting, last)

  const tops = stacked
    ? series.map((_, s) =>
        series[0].values.map((_, i) =>
          series.slice(0, s + 1).reduce((sum, x) => sum + x.values[i], 0)
        )
      )
    : series.map((s) => s.values)

  const all = tops.flat().concat(target ? [target.value] : [])
  const ticks = niceTicks(
    fromZero ? Math.min(0, ...all) : Math.min(...all),
    Math.max(...all)
  )
  const low = ticks[0]
  const high = ticks[ticks.length - 1]

  const plotW = Math.max(1, width - LEFT - RIGHT)
  const plotH = height - TOP - BOTTOM
  const x = (i: number) => LEFT + (last === 0 ? 0 : (i / last) * plotW)
  const y = (v: number) => TOP + (1 - (v - low) / (high - low || 1)) * plotH

  const line = (values: number[]) =>
    values
      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join("")
  const between = (upper: number[], lower: number[] | null) =>
    `${line(upper)}${
      lower
        ? lower
            .map((v, i) => `L${x(i).toFixed(1)},${y(v).toFixed(1)}`)
            .reverse()
            .join("")
        : `L${x(last).toFixed(1)},${y(Math.max(0, low)).toFixed(1)}L${x(0).toFixed(1)},${y(Math.max(0, low)).toFixed(1)}`
    }Z`

  const step =
    tickSteps.find((s) => (last / s) * 46 <= plotW) ??
    Math.max(1, Math.ceil(last / 6))
  const xTicks = Array.from({ length: count }, (_, i) => i).filter(
    (i) => i % step === 0
  )

  const extras = extra?.(at) ?? []
  const spoken = [
    ...series.map((s) => `${s.label} ${formatValue(s.values[at])}`),
    ...extras.map((e) => `${e.label} ${e.value}`),
  ].join(", ")

  function pick(clientX: number, target: Element) {
    const rect = target.getBoundingClientRect()
    const i = Math.round(((clientX - rect.left - LEFT) / plotW) * last)
    setPicked(Math.min(last, Math.max(0, i)))
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const jump: Record<string, number> = {
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      PageUp: at + 5,
      PageDown: at - 5,
      Home: 0,
      End: last,
    }
    if (!(e.key in jump)) return
    e.preventDefault()
    setPicked(Math.min(last, Math.max(0, jump[e.key])))
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end gap-x-7 gap-y-2 text-sm">
        <p className="w-full font-medium tabular-nums sm:w-24 sm:pb-px">
          {pointLabel(at)}
        </p>
        <dl className="contents">
          {series.map((s) => (
            <Readout
              key={s.label}
              label={s.label}
              value={formatValue(s.values[at])}
            >
              <span
                aria-hidden="true"
                className="h-0.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: toneColor[s.tone] }}
              />
            </Readout>
          ))}
          {extras.map((e) => (
            <Readout key={e.label} label={e.label} value={e.value} />
          ))}
        </dl>
      </div>

      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label={`${label}. Use arrow keys to explore.`}
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={at}
        aria-valuetext={`${pointLabel(at)}: ${spoken}`}
        onKeyDown={onKeyDown}
        onBlur={() => setPicked(null)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={(e) => {
          // After a tap, keep the reading up until focus moves away.
          if (e.pointerType !== "touch") setPicked(null)
        }}
        className="cursor-crosshair touch-pan-y rounded-md select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          className="block overflow-visible text-xs"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={LEFT}
                x2={width - RIGHT}
                y1={y(t)}
                y2={y(t)}
                className={
                  t === 0 ? "stroke-foreground/35" : "stroke-foreground/10"
                }
              />
              <text
                x={LEFT - 8}
                y={y(t)}
                dy="0.32em"
                textAnchor="end"
                className="fill-tool-ink tabular-nums"
              >
                {formatAxis(t)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={height - 6}
              textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"}
              className="fill-tool-ink tabular-nums"
            >
              {tickLabel(i)}
            </text>
          ))}

          {shadeBetween && (
            <path
              d={between(tops[0], tops[1])}
              fill={toneColor[shadeBetween]}
              opacity={0.14}
            />
          )}
          {series.map(
            (s, k) =>
              s.area && (
                <path
                  key={s.label}
                  d={between(tops[k], stacked && k > 0 ? tops[k - 1] : null)}
                  fill={toneColor[s.tone]}
                  opacity={0.18}
                />
              )
          )}

          {target && (
            <g>
              <line
                x1={LEFT}
                x2={width - RIGHT}
                y1={y(target.value)}
                y2={y(target.value)}
                className="stroke-foreground/70"
                strokeDasharray="3 4"
              />
              <text
                x={LEFT + 6}
                y={y(target.value) + (y(target.value) < TOP + 12 ? 14 : -6)}
                className="fill-foreground font-medium"
              >
                {target.label}
              </text>
            </g>
          )}

          <line
            x1={x(at)}
            x2={x(at)}
            y1={TOP}
            y2={height - BOTTOM}
            className={cn(
              "stroke-foreground/45",
              picked === null && at === last && "opacity-0"
            )}
          />
          {series.map((s, k) => (
            <path
              key={s.label}
              d={line(tops[k])}
              fill="none"
              stroke={toneColor[s.tone]}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {series.map((s, k) => (
            <circle
              key={s.label}
              cx={x(at)}
              cy={y(tops[k][at])}
              r={4.5}
              fill={toneColor[s.tone]}
              stroke="var(--tool)"
              strokeWidth={2}
            />
          ))}
        </svg>
        {below?.(at, picked !== null)}
      </div>
    </div>
  )
}

function Readout({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children?: ReactNode
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-tool-ink">
        {children}
        {label}
      </dt>
      <dd className="text-base font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(200, Math.round(entry.contentRect.width)))
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/** Four or so round numbers that cover the data. */
function niceTicks(min: number, max: number) {
  if (max <= min) max = min + 1
  const rough = (max - min) / 4
  const power = Math.pow(10, Math.floor(Math.log10(rough)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  const first = Math.floor(min / step + 1e-9)
  const final = Math.ceil(max / step - 1e-9)
  return Array.from({ length: final - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12))
  )
}
