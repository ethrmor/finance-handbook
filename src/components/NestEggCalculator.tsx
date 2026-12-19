import { growSavings, monthlyNeeded } from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  saved: 25_000,
  monthly: 500,
  years: 30,
  rate: 5,
  spending: 40_000,
}

export default function NestEggCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const rows = growSavings(v.saved, v.monthly, v.rate, v.years)
  const end = rows[rows.length - 1]
  const goal = v.spending * 25
  const short = goal - end.balance
  const needed = monthlyNeeded(goal, v.saved, v.rate, v.years * 12)

  return (
    <Calculator
      title="Are you saving enough to retire?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            You&apos;re on track for about{" "}
            <Figure>{moneyAbout(end.balance)}</Figure>, enough to spend{" "}
            <Figure>{money((end.balance * 0.04) / 12)}</Figure> a month.
          </Lead>
          <p>
            {goal === 0
              ? "Enter what you'd like to spend each year to get a target."
              : short > 0
                ? `Spending ${money(v.spending)} a year takes about ${money(goal)}. To get there in ${plural(v.years, "year")}, you'd save about ${money(Math.ceil(needed / 10) * 10)} a month instead of ${money(v.monthly)}.`
                : `Spending ${money(v.spending)} a year takes about ${money(goal)}, so this plan covers it with about ${moneyAbout(-short)} to spare.`}
          </p>
        </>
      }
      inputs={
        <Inputs>
          <NumberField
            label="Saved so far"
            prefix="$"
            max={10_000_000}
            slideMax={500_000}
            step={5_000}
            {...bind("saved")}
          />
          <NumberField
            label="Added each month"
            prefix="$"
            max={20_000}
            slideMax={4_000}
            step={50}
            {...bind("monthly")}
          />
          <NumberField
            label="Until you retire"
            suffix="yrs"
            min={1}
            max={50}
            step={1}
            {...bind("years")}
          />
          <NumberField
            label="Return after inflation"
            suffix="%"
            max={12}
            step={0.5}
            {...bind("rate")}
          />
          <NumberField
            label="Yearly spending from savings"
            prefix="$"
            max={1_000_000}
            slideMax={150_000}
            step={1_000}
            hint="Leave out what Social Security or a pension will cover."
            {...bind("spending")}
          />
        </Inputs>
      }
      assumptions={
        <>
          <p>
            Everything is in today&apos;s dollars. A mix of stocks and bonds has
            returned roughly {percent(5)} a year after inflation, and this
            assumes you raise your deposits as prices rise.
          </p>
          <p>
            The target is 25 times your yearly spending, which is the 4% rule
            turned around. Include any employer match in what you add each
            month. Taxes on withdrawals are left out.
          </p>
        </>
      }
      table={{
        caption: "Savings by year, in today's dollars",
        columns: ["Year", "You put in", "Growth", "Total"],
        rows: rows.map((r) => [
          r.year,
          money(r.contributed),
          money(r.growth),
          money(r.balance),
        ]),
      }}
    >
      <TimeChart
        label="Retirement savings over time"
        stacked
        pointLabel={(i) => `Year ${i}`}
        tickLabel={(i) => (i === 0 ? "Now" : `${i}y`)}
        formatValue={money}
        target={goal > 0 ? { value: goal, label: "Your target" } : undefined}
        series={[
          {
            label: "You put in",
            tone: "in",
            area: true,
            values: rows.map((r) => r.contributed),
          },
          {
            label: "Growth",
            tone: "gain",
            area: true,
            values: rows.map((r) => r.growth),
          },
        ]}
        extra={(i) => [{ label: "Total", value: money(rows[i].balance) }]}
      />
    </Calculator>
  )
}
