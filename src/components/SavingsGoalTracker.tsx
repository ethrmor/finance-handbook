import { monthlyFromAnnual, monthlyNeeded, monthsToGoal } from "@/lib/finance"
import { duration, money } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  mode: "when" as "when" | "how-much",
  goal: 10_000,
  saved: 2_000,
  monthly: 300,
  months: 18,
  rate: 4,
}

export default function SavingsGoalTracker() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const needed = monthlyNeeded(v.goal, v.saved, v.rate, v.months)
  const monthly = v.mode === "when" ? v.monthly : needed
  const months =
    v.mode === "when"
      ? monthsToGoal(v.goal, v.saved, v.monthly, v.rate)
      : v.months
  const done = v.saved >= v.goal
  const path =
    !done && months !== null && months > 0
      ? savingsPath(v, monthly, months)
      : null

  return (
    <Calculator
      title="When will you reach your savings goal?"
      changed={changed}
      onReset={reset}
      answer={
        done ? (
          <Lead>You already have enough for this goal.</Lead>
        ) : months === null ? (
          <Lead>
            Not at this pace. Add something each month to reach {money(v.goal)}.
          </Lead>
        ) : v.mode === "when" ? (
          <>
            <Lead>
              You&apos;ll have {money(v.goal)} in{" "}
              <Figure>{duration(months)}</Figure>.
            </Lead>
            <Faster {...v} months={months} />
          </>
        ) : (
          <>
            <Lead>
              Save <Figure>{money(Math.ceil(needed))}</Figure> a month to have{" "}
              {money(v.goal)} in {duration(v.months)}.
            </Lead>
            <p>
              If that&apos;s too much,{" "}
              {`${money(Math.ceil(monthlyNeeded(v.goal, v.saved, v.rate, v.months + 6)))} a month gets you there six months later.`}
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <Choice
            label="What do you want to know?"
            className="sm:col-span-2"
            options={[
              { value: "when", label: "How long it takes" },
              { value: "how-much", label: "How much to save" },
            ]}
            {...bind("mode")}
          />
          <NumberField
            label="Goal"
            prefix="$"
            min={1}
            max={5_000_000}
            slideMax={100_000}
            step={500}
            {...bind("goal")}
          />
          <NumberField
            label="Saved so far"
            prefix="$"
            max={5_000_000}
            slideMax={100_000}
            step={250}
            {...bind("saved")}
          />
          {v.mode === "when" ? (
            <NumberField
              label="Added each month"
              prefix="$"
              max={50_000}
              slideMax={3_000}
              step={25}
              {...bind("monthly")}
            />
          ) : (
            <NumberField
              label="Months until you need it"
              min={1}
              max={600}
              slideMax={120}
              step={1}
              {...bind("months")}
            />
          )}
          <NumberField
            label="Savings account rate (APY)"
            suffix="%"
            max={10}
            step={0.1}
            {...bind("rate")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          You add money at the end of each month and the rate stays the same.
          Savings rates do move, so check yours now and then. Tax on the
          interest is left out. For goals under about five years, a savings
          account is a better home than the stock market.
        </p>
      }
      table={
        path
          ? {
              caption: "Savings over time",
              columns: [
                path.byYear ? "Year" : "Month",
                "You put in",
                "Interest",
                "Total",
              ],
              rows: path.rows.map((r, i) => [
                i,
                money(r.put),
                money(r.total - r.put),
                money(r.total),
              ]),
            }
          : undefined
      }
    >
      {path && <SavingsChart goal={v.goal} path={path} />}
    </Calculator>
  )
}

type Values = typeof DEFAULTS
type Path = ReturnType<typeof savingsPath>

function Faster(v: Values & { months: number }) {
  const more = Math.max(25, Math.round(v.monthly / 4 / 25) * 25)
  const sooner = monthsToGoal(v.goal, v.saved, v.monthly + more, v.rate)
  if (sooner === null || sooner >= v.months) return null
  return (
    <p>
      Adding {money(more)} more a month gets you there{" "}
      {duration(v.months - sooner)} sooner.
    </p>
  )
}

/** Monthly points for short goals, yearly for long ones. */
function savingsPath(v: Values, monthly: number, months: number) {
  const byYear = months > 48
  const every = byYear ? 12 : 1
  const points = Math.ceil(months / every)
  const rate = monthlyFromAnnual(v.rate)
  const rows = [{ put: v.saved, total: v.saved }]
  let total = v.saved
  for (let m = 1; m <= points * every; m++) {
    total = total * (1 + rate) + monthly
    if (m % every === 0) rows.push({ put: v.saved + monthly * m, total })
  }
  return { byYear, rows }
}

function SavingsChart({ goal, path }: { goal: number; path: Path }) {
  const { byYear, rows } = path
  return (
    <TimeChart
      label="Savings over time"
      stacked
      pointLabel={(i) =>
        i === 0 ? "Today" : `${byYear ? "Year" : "Month"} ${i}`
      }
      tickLabel={(i) => (i === 0 ? "Now" : `${i}${byYear ? "y" : "m"}`)}
      tickSteps={byYear ? [1, 2, 5, 10, 20] : [1, 2, 3, 6, 12]}
      formatValue={money}
      height={200}
      target={{ value: goal, label: `Goal, ${money(goal)}` }}
      series={[
        {
          label: "You put in",
          tone: "in",
          area: true,
          values: rows.map((r) => r.put),
        },
        {
          label: "Interest",
          tone: "gain",
          area: true,
          values: rows.map((r) => r.total - r.put),
        },
      ]}
      extra={(i) => [{ label: "Total", value: money(rows[i].total) }]}
    />
  )
}
