import { useRef, useState } from "react"
import { payOffDebts, type Debt, type PayoffStrategy } from "@/lib/finance"
import { duration, money, plural } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Calculator, Figure, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"

const DEFAULT_DEBTS: Debt[] = [
  { id: "1", name: "Credit card", balance: 5_000, apr: 24, minimum: 150 },
  { id: "2", name: "Student loan", balance: 12_000, apr: 5.5, minimum: 130 },
  { id: "3", name: "Car loan", balance: 3_500, apr: 9, minimum: 110 },
]
const DEFAULT_EXTRA = 200
const MAX_DEBTS = 8

const PLANS: { key: PayoffStrategy; name: string; how: string }[] = [
  {
    key: "avalanche",
    name: "Avalanche",
    how: "Extra goes to the highest rate",
  },
  {
    key: "snowball",
    name: "Snowball",
    how: "Extra goes to the smallest balance",
  },
  {
    key: "minimums",
    name: "Minimums only",
    how: "No extra, nothing rolled over",
  },
]

export default function DebtPayoffCalculator() {
  const [debts, setDebts] = useState(DEFAULT_DEBTS)
  const [extra, setExtra] = useState(DEFAULT_EXTRA)
  const nextId = useRef(DEFAULT_DEBTS.length + 1)

  const plans = PLANS.map((p) => ({
    ...p,
    ...payOffDebts(debts, p.key, extra),
  }))
  const [avalanche, snowball, minimums] = plans
  const owed = debts.reduce((sum, d) => sum + d.balance, 0)
  const budget =
    debts.reduce((sum, d) => sum + (d.balance > 0 ? d.minimum : 0), 0) + extra
  // Includes debts cleared inside a plan that never finishes overall.
  const longest = Math.max(
    ...plans.flatMap((p) => [p.months ?? 0, ...p.cleared.map((c) => c.month)]),
    1
  )
  const gap = snowball.interest - avalanche.interest

  function update(id: string, change: Partial<Debt>) {
    setDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...change } : d)))
  }

  function add() {
    const id = String(nextId.current++)
    setDebts((prev) => [
      ...prev,
      {
        id,
        name: `Debt ${prev.length + 1}`,
        balance: 2_000,
        apr: 15,
        minimum: 60,
      },
    ])
  }

  return (
    <Calculator
      title="Which debt should you pay first?"
      changed={debts !== DEFAULT_DEBTS || extra !== DEFAULT_EXTRA}
      onReset={() => {
        setDebts(DEFAULT_DEBTS)
        setExtra(DEFAULT_EXTRA)
      }}
      answer={
        owed === 0 ? (
          <Lead>Nothing owed. Enter a balance to compare plans.</Lead>
        ) : avalanche.months === null ? (
          <>
            <Lead>
              {money(budget)} a month won&apos;t clear these debts. Interest is
              growing faster than the payments.
            </Lead>
            <p>
              Raise the extra payment until a payoff date appears. If you
              can&apos;t, a nonprofit credit counselor can help you negotiate
              the rates down.
            </p>
          </>
        ) : (
          <>
            <Lead>
              Paying {money(budget)} a month, you&apos;d be debt-free in{" "}
              <Figure>{duration(avalanche.months)}</Figure> with the avalanche.
            </Lead>
            <p>
              {snowball.months !== null && compare(gap, avalanche, snowball)}{" "}
              {minimums.months === null
                ? "Paying only the minimums would never clear it."
                : minimums.interest - avalanche.interest >= 1 &&
                  `Paying only the minimums would cost ${money(minimums.interest - avalanche.interest)} more in interest.`}
            </p>
          </>
        )
      }
      inputs={
        <div className="space-y-6">
          <div role="group" aria-label="Your debts">
            <div
              aria-hidden="true"
              className="mb-1.5 hidden grid-cols-[1fr_7rem_5.5rem_6.5rem_2.5rem] gap-3 text-sm text-tool-ink sm:grid"
            >
              <span>Debt</span>
              <span>Balance</span>
              <span>Rate</span>
              <span>Minimum</span>
            </div>
            <ul className="space-y-5 sm:space-y-2.5">
              {debts.map((d) => (
                <DebtRow
                  key={d.id}
                  debt={d}
                  canRemove={debts.length > 1}
                  onChange={(change) => update(d.id, change)}
                  onRemove={() =>
                    setDebts((prev) => prev.filter((x) => x.id !== d.id))
                  }
                />
              ))}
            </ul>
            {debts.length < MAX_DEBTS && (
              <button
                type="button"
                onClick={add}
                className="mt-3 h-10 rounded-md border border-field bg-background px-4 text-sm font-medium hover:border-foreground/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Add a debt
              </button>
            )}
          </div>
          <NumberField
            label="Extra you can pay each month"
            prefix="$"
            max={20_000}
            slideMax={1_500}
            step={25}
            value={extra}
            onChange={setExtra}
          />
        </div>
      }
      assumptions={
        <p>
          With the avalanche and snowball you keep paying the same total every
          month. When one debt is gone, its payment moves to the next one. Rates
          stay fixed and you don&apos;t borrow more. Interest is charged
          monthly, so a card that charges daily will cost slightly more.
        </p>
      }
      table={{
        caption: "When each debt is paid off, in months",
        columns: ["Debt", ...PLANS.map((p) => p.name)],
        rows: debts
          .filter((d) => d.balance > 0)
          .map((d) => [
            d.name || "Unnamed debt",
            ...plans.map(
              (p) => p.cleared.find((c) => c.id === d.id)?.month ?? "Never"
            ),
          ]),
      }}
    >
      {owed > 0 && (
        <ul className="space-y-6">
          {plans.map((p) => (
            <li key={p.key}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <p className="text-sm">
                  <span className="font-semibold">{p.name}</span>{" "}
                  <span className="text-tool-ink">{p.how}</span>
                </p>
                <p className="text-sm tabular-nums">
                  {p.months === null ? (
                    "Never paid off"
                  ) : (
                    <>
                      <span className="font-semibold">
                        {duration(p.months)}
                      </span>
                      <span className="text-tool-ink">
                        , {money(p.interest)} interest
                      </span>
                    </>
                  )}
                </p>
              </div>
              <Timeline plan={p} longest={longest} />
            </li>
          ))}
        </ul>
      )}
    </Calculator>
  )
}

type Plan = ReturnType<typeof payOffDebts>

function compare(gap: number, avalanche: Plan, snowball: Plan) {
  const sameOrder =
    avalanche.cleared.map((c) => c.id).join() ===
    snowball.cleared.map((c) => c.id).join()
  if (sameOrder && Math.abs(gap) < 1)
    return "Your smallest debt also has the highest rate, so the snowball gives you the same plan."
  const first = snowball.cleared[0]
  const wait = avalanche.cleared[0].month - first.month
  const price =
    gap >= 1
      ? `The snowball costs ${money(gap)} more in interest`
      : "The snowball costs about the same"
  return wait > 0
    ? `${price}, but you'd finish off your first debt ${plural(wait, "month")} sooner.`
    : `${price}.`
}

/** A bar as long as the plan takes, with a mark where each debt disappears. */
function Timeline({
  plan,
  longest,
}: {
  plan: Plan & { key: PayoffStrategy }
  longest: number
}) {
  const total = plan.months ?? longest
  return (
    <div className="mt-2">
      <div
        aria-hidden="true"
        className="relative h-3 rounded-[3px] transition-[width] duration-200 motion-reduce:transition-none"
        style={{
          width: `${(total / longest) * 100}%`,
          minWidth: "0.5rem",
          backgroundColor:
            plan.key === "minimums" ? "var(--viz-cost)" : "var(--viz-gain)",
        }}
      >
        {(plan.months === null ? plan.cleared : plan.cleared.slice(0, -1)).map(
          (c) => (
            <span
              key={c.id}
              className="absolute inset-y-0 w-0.5 bg-tool"
              style={{ left: `${(c.month / total) * 100}%` }}
            />
          )
        )}
      </div>
      <p className="mt-1.5 text-sm text-tool-ink">
        {plan.cleared
          .map((c) => `${c.name || "Unnamed debt"} gone in month ${c.month}`)
          .join(", ")}
      </p>
    </div>
  )
}

function DebtRow({
  debt,
  canRemove,
  onChange,
  onRemove,
}: {
  debt: Debt
  canRemove: boolean
  onChange: (change: Partial<Debt>) => void
  onRemove: () => void
}) {
  const name = debt.name || "Unnamed debt"
  const stuck =
    debt.balance > 0 && debt.minimum <= (debt.balance * debt.apr) / 1200
  return (
    <li>
      <div className="grid grid-cols-3 items-end gap-3 sm:grid-cols-[1fr_7rem_5.5rem_6.5rem_2.5rem]">
        <input
          type="text"
          aria-label="Debt name"
          value={debt.name}
          maxLength={40}
          onChange={(e) => onChange({ name: e.target.value })}
          className="col-span-2 h-10 w-full min-w-0 rounded-md border border-field bg-background px-2.5 text-base outline-none hover:border-foreground/50 focus:border-primary focus:ring-2 focus:ring-primary/25 sm:col-span-1 sm:text-sm"
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          className={cn(
            "flex h-10 items-center justify-center justify-self-end rounded-md px-2 text-sm text-tool-ink hover:bg-foreground/8 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary sm:order-last sm:w-10 sm:px-0",
            !canRemove && "invisible"
          )}
        >
          <span className="sm:hidden">Remove</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="hidden size-4 sm:block"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
        <Cell title="Balance">
          <NumberField
            hideLabel
            label={`${name} balance`}
            prefix="$"
            max={1_000_000}
            step={100}
            slider={false}
            value={debt.balance}
            onChange={(balance) => onChange({ balance })}
          />
        </Cell>
        <Cell title="Rate">
          <NumberField
            hideLabel
            label={`${name} interest rate`}
            suffix="%"
            max={50}
            step={0.5}
            slider={false}
            value={debt.apr}
            onChange={(apr) => onChange({ apr })}
          />
        </Cell>
        <Cell title="Minimum">
          <NumberField
            hideLabel
            label={`${name} minimum payment`}
            prefix="$"
            max={20_000}
            step={5}
            slider={false}
            value={debt.minimum}
            onChange={(minimum) => onChange({ minimum })}
          />
        </Cell>
      </div>
      {stuck && (
        <p className="mt-1.5 text-sm text-tool-ink">
          {money((debt.balance * debt.apr) / 1200)} a month goes to interest
          here, so this minimum never pays it down by itself.
        </p>
      )}
    </li>
  )
}

function Cell({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="min-w-0">
      <span
        aria-hidden="true"
        className="mb-1 block text-sm text-tool-ink sm:hidden"
      >
        {title}
      </span>
      {children}
    </div>
  )
}
