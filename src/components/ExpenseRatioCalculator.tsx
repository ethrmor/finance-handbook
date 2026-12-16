import { growWithFee } from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { amount: 100_000, feeA: 0.03, feeB: 1, rate: 7, years: 30 }

export default function ExpenseRatioCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const a = growWithFee(v.amount, v.rate, v.feeA, v.years)
  const b = growWithFee(v.amount, v.rate, v.feeB, v.years)
  const gap = Math.abs(a[v.years] - b[v.years])
  const best = Math.max(a[v.years], b[v.years])
  const low = Math.min(v.feeA, v.feeB)
  const high = Math.max(v.feeA, v.feeB)

  return (
    <Calculator
      title="What do fund fees cost you?"
      changed={changed}
      onReset={reset}
      answer={
        gap < 1 ? (
          <Lead>
            With the same fee, both funds end at <Figure>{money(best)}</Figure>.
          </Lead>
        ) : (
          <>
            <Lead>
              Over {plural(v.years, "year")}, the {percent(high, 2)} fund leaves
              you with about <Figure>{moneyAbout(gap)}</Figure> less.
            </Lead>
            <p>
              That&apos;s {percent((gap / best) * 100)} of what you&apos;d have
              had in the {percent(low, 2)} fund. In the first year the
              difference is only {money(Math.abs(a[1] - b[1]))}, which is why
              it&apos;s easy to miss.
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Fund A yearly fee"
            suffix="%"
            max={3}
            step={0.01}
            {...bind("feeA")}
          />
          <NumberField
            label="Fund B yearly fee"
            suffix="%"
            max={3}
            step={0.01}
            {...bind("feeB")}
          />
          <NumberField
            label="Amount invested"
            prefix="$"
            max={5_000_000}
            slideMax={500_000}
            step={5_000}
            {...bind("amount")}
          />
          <NumberField
            label="Time invested"
            suffix="yrs"
            min={1}
            max={50}
            step={1}
            {...bind("years")}
          />
          <NumberField
            label="Yearly return before fees"
            suffix="%"
            max={15}
            step={0.5}
            {...bind("rate")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          Both funds hold the same investments and earn the same return before
          fees, so the fee is the only difference. No money is added along the
          way, and taxes are left out. A fund&apos;s fee is listed as its
          expense ratio.
        </p>
      }
      table={{
        caption: "Value of each fund by year",
        columns: ["Year", "Fund A", "Fund B", "Difference"],
        rows: a.map((x, i) => [
          i,
          money(x),
          money(b[i]),
          money(Math.abs(x - b[i])),
        ]),
      }}
    >
      <TimeChart
        label="Value of each fund over time"
        pointLabel={(i) => `Year ${i}`}
        tickLabel={(i) => (i === 0 ? "Now" : `${i}y`)}
        formatValue={money}
        shadeBetween="cost"
        series={[
          { label: `Fund A, ${percent(v.feeA, 2)}`, tone: "gain", values: a },
          { label: `Fund B, ${percent(v.feeB, 2)}`, tone: "cost", values: b },
        ]}
        extra={(i) => [
          {
            label: "Lost to the higher fee",
            value: money(Math.abs(a[i] - b[i])),
          },
        ]}
      />
    </Calculator>
  )
}
