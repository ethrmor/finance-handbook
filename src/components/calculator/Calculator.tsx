import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

interface CalculatorProps {
  title: string
  /** The result, written as sentences. Wrap key figures in <Figure>. */
  answer: ReactNode
  /** Chart or other visual */
  children?: ReactNode
  inputs: ReactNode
  /** What the math takes for granted */
  assumptions: ReactNode
  /** Numbers behind the visual */
  table?: DataTableProps
  changed: boolean
  onReset: () => void
}

export function Calculator({
  title,
  answer,
  children,
  inputs,
  assumptions,
  table,
  changed,
  onReset,
}: CalculatorProps) {
  const titleId = useId()
  const answerRef = useRef<HTMLDivElement>(null)

  return (
    <section
      aria-labelledby={titleId}
      className="-mx-3 rounded-xl bg-tool px-4 py-6 sm:mx-0 sm:p-7"
    >
      <h3
        id={titleId}
        className="font-heading text-lg font-semibold tracking-tight text-balance"
      >
        {title}
      </h3>
      <div
        ref={answerRef}
        className="mt-3 max-w-[58ch] space-y-2 text-base leading-relaxed text-pretty text-tool-ink"
      >
        {answer}
      </div>
      <Announcer source={answerRef} />

      {children && <div className="mt-7">{children}</div>}

      <div className="mt-8">
        <div className="mb-4 flex min-h-8 items-center justify-between gap-4">
          <h4 className="text-sm font-semibold">Your numbers</h4>
          {changed && (
            <button
              type="button"
              onClick={onReset}
              className="-mr-2 rounded-md px-2 py-1.5 text-sm text-tool-ink underline decoration-foreground/30 underline-offset-4 hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              Reset numbers
            </button>
          )}
        </div>
        {inputs}
      </div>

      <div className="mt-7 divide-y divide-foreground/10 border-t border-foreground/10">
        {table && (
          <More summary="See the numbers in a table">
            <DataTable {...table} />
          </More>
        )}
        <More summary="What this assumes">
          <div className="max-w-[65ch] space-y-2 text-sm leading-relaxed text-tool-ink">
            {assumptions}
          </div>
        </More>
      </div>
    </section>
  )
}

/** A key number inside the answer. */
export function Figure({ children }: { children: ReactNode }) {
  return (
    <strong className="font-semibold whitespace-nowrap text-foreground tabular-nums">
      {children}
    </strong>
  )
}

/** The headline sentence of an answer. */
export function Lead({ children }: { children: ReactNode }) {
  return (
    <p className="text-xl leading-snug text-foreground sm:text-[1.375rem]">
      {children}
    </p>
  )
}

/** Two-up grid for inputs that stacks on phones. */
export function Inputs({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("grid gap-x-10 gap-y-5 sm:grid-cols-2", className)}>
      {children}
    </div>
  )
}

export function More({
  summary,
  children,
}: {
  summary: string
  children: ReactNode
}) {
  return (
    <details className="group/more">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-3 text-sm font-medium text-tool-ink hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        {summary}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 shrink-0 transition-transform duration-200 group-open/more:rotate-180 motion-reduce:transition-none"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </summary>
      <div className="pt-1 pb-5">{children}</div>
    </details>
  )
}

interface DataTableProps {
  caption: string
  columns: string[]
  rows: (string | number)[][]
}

function DataTable({ caption, columns, rows }: DataTableProps) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="max-h-80 overflow-auto rounded-md focus-visible:outline-2 focus-visible:outline-primary"
    >
      <table className="w-full text-sm tabular-nums">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-tool">
          <tr>
            {columns.map((c, i) => (
              <th
                key={c}
                scope="col"
                className={cn(
                  "py-2 pl-4 align-bottom font-medium text-tool-ink first:pl-0 last:pr-2",
                  i === 0 ? "text-left" : "text-right"
                )}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-foreground/8">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th
                    key={i}
                    scope="row"
                    className="py-1.5 text-left font-normal"
                  >
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="py-1.5 pl-4 text-right last:pr-2">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Reads the new answer aloud once the person stops adjusting. */
function Announcer({
  source,
}: {
  source: React.RefObject<HTMLDivElement | null>
}) {
  const [text, setText] = useState("")
  const last = useRef<string | null>(null)

  useEffect(() => {
    const read = () =>
      Array.from(source.current?.children ?? [], (el) => el.textContent).join(
        " "
      )
    const now = read()
    if (last.current === null || last.current === now) {
      last.current ??= now
      return
    }
    const timer = setTimeout(() => {
      last.current = now
      setText(now)
    }, 700)
    return () => clearTimeout(timer)
  })

  return (
    <div role="status" className="sr-only">
      {text}
    </div>
  )
}
