import { cardMinimum, payOffCard } from "@/lib/finance"
import { duration, money } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { balance: 5_000, apr: 24, payment: 200 }

export default function InterestCostVisualizer() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const minimum = payOffCard(v.balance, v.apr, "minimum")
  const fixed = payOffCard(v.balance, v.apr, v.payment)
  const firstMinimum = cardMinimum(v.balance, v.apr)
  const firstInterest = (v.balance * v.apr) / 1200
  const saved = minimum.interest - fixed.interest

  // Sample by quarter so long payoffs stay readable; pad finished runs with zeros.
  const horizon = Math.max(minimum.months ?? 0, fixed.months ?? 0, 12)
  const step = horizon > 60 ? 3 : 1
  const points = Math.ceil(horizon / step) + 1
  const sample = (run: typeof fixed) =>
    Array.from({ length: points }, (_, i) =>
      run.months === null
        ? v.balance
        : (run.balances[Math.min(i * step, run.balances.length - 1)] ?? 0)
    )
  const perYear = 12 / step
  const when = (i: number) => (i === 0 ? "Today" : duration(i * step))

  const yearly = Array.from(
    { length: Math.ceil(horizon / 12) + 1 },
    (_, y) => y
  )
  const atMonth = (run: typeof fixed, m: number) =>
    run.months === null ? v.balance : (run.balances[m] ?? 0)

  return (
    <Calculator
      title="What does paying the minimum cost?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            Paying only the minimum, {money(v.balance)} takes{" "}
            <Figure>{duration(minimum.months ?? 0)}</Figure> to clear and costs{" "}
            <Figure>{money(minimum.interest)}</Figure> in interest.
          </Lead>
          {fixed.months === null ? (
            <p>
              A flat {money(v.payment)} a month won&apos;t clear it. Interest
              alone starts at {money(firstInterest)} a month, so you&apos;d need
              to pay more than that.
            </p>
          ) : (
            <p>
              Paying a flat {money(v.payment)} a month clears it in{" "}
              {duration(fixed.months)} for {money(fixed.interest)} in interest
              {saved >= 1 ? `, saving you ${money(saved)}` : ""}. The minimum
              starts at {money(firstMinimum)} and shrinks as you pay, which is
              what drags it out.
            </p>
          )}
        </>
      }
      inputs={
        <Inputs>
          <NumberField
            label="Card balance"
            prefix="$"
            min={100}
            max={100_000}
            slideMax={25_000}
            step={100}
            {...bind("balance")}
          />
          <NumberField
            label="Interest rate (APR)"
            suffix="%"
            max={40}
            step={0.5}
            {...bind("apr")}
          />
          <NumberField
            label="Flat monthly payment"
            prefix="$"
            min={10}
            max={20_000}
            slideMax={1_000}
            step={5}
            {...bind("payment")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          The minimum is 1% of the balance plus that month&apos;s interest, or
          $25, whichever is higher. That&apos;s a common formula, but yours may
          differ; it&apos;s printed on your statement. No new purchases, no late
          fees, and the rate stays the same.
        </p>
      }
      table={{
        caption: "Balance left by year",
        columns: ["Year", "Minimum only", "Flat payment"],
        rows: yearly.map((y) => [
          y,
          money(atMonth(minimum, y * 12)),
          money(atMonth(fixed, y * 12)),
        ]),
      }}
    >
      <TimeChart
        label="Balance left over time"
        rest={Math.round((fixed.months ?? horizon / 2) / step)}
        pointLabel={when}
        tickLabel={(i) => (i === 0 ? "Now" : `${i / perYear}y`)}
        tickSteps={[1, 2, 5, 10, 20].map((y) => y * perYear)}
        formatValue={money}
        series={[
          { label: "Minimum only", tone: "cost", values: sample(minimum) },
          {
            label: `${money(v.payment)} a month`,
            tone: "gain",
            values: sample(fixed),
          },
        ]}
      />
    </Calculator>
  )
}
