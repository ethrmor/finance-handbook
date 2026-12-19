import { drawDown, ROUGH_START } from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { savings: 1_000_000, spend: 4, years: 30, rate: 4 }

export default function FourPercentRuleVisualizer() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const steady = drawDown(v.savings, v.spend, v.years, v.rate)
  const rough = drawDown(v.savings, v.spend, v.years, v.rate, ROUGH_START)
  const left = (balances: number[]) => balances[balances.length - 1]
  const outcome =
    steady.ranOutIn !== null
      ? `Even with steady returns, the money runs short in year ${steady.ranOutIn}. If markets fall in your first two years, that comes in year ${rough.ranOutIn}.`
      : rough.ranOutIn !== null
        ? `With steady returns the money lasts all ${plural(v.years, "year")}. If markets fall in your first two years, it runs short in year ${rough.ranOutIn}.`
        : `The money lasts all ${plural(v.years, "year")} either way. With steady returns you'd have about ${moneyAbout(left(steady.balances))} left. If markets fall in your first two years, about ${moneyAbout(left(rough.balances))}.`

  return (
    <Calculator
      title="How long will your savings last?"
      changed={changed}
      onReset={reset}
      answer={
        v.savings === 0 ? (
          <Lead>Enter your savings to see how long they last.</Lead>
        ) : (
          <>
            <Lead>
              Taking {percent(v.spend, v.spend % 1 ? 1 : 0)} of{" "}
              {money(v.savings)} gives you{" "}
              <Figure>{money(steady.spending / 12)}</Figure> a month, rising
              with inflation.
            </Lead>
            <p>
              {outcome} Early losses hurt most because you&apos;re selling while
              prices are down.
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Savings at retirement"
            prefix="$"
            max={20_000_000}
            slideMax={3_000_000}
            step={25_000}
            {...bind("savings")}
          />
          <NumberField
            label="Taken in the first year"
            suffix="%"
            min={1}
            max={12}
            slideMax={8}
            step={0.1}
            {...bind("spend")}
          />
          <NumberField
            label="Years in retirement"
            suffix="yrs"
            min={5}
            max={50}
            step={1}
            {...bind("years")}
          />
          <NumberField
            label="Return after inflation"
            suffix="%"
            max={10}
            step={0.5}
            {...bind("rate")}
          />
        </Inputs>
      }
      assumptions={
        <>
          <p>
            You take a share of your savings in year one, then the same buying
            power every year after. Balances are in today&apos;s dollars.
          </p>
          <p>
            The rough start loses 15% and then 10% after inflation, followed by
            the return you set. It&apos;s an illustration, not a forecast or a
            worst case. The 4% rule came from testing real market history over
            30-year retirements, so plan lower, around 3 to 3.5%, if yours could
            run longer.
          </p>
        </>
      }
      table={{
        caption: "Savings left at the end of each year, in today's dollars",
        columns: ["Year", "Steady returns", "Rough start"],
        rows: steady.balances.map((b, i) => [
          i,
          money(b),
          money(rough.balances[i]),
        ]),
      }}
    >
      <TimeChart
        label="Savings left through retirement"
        pointLabel={(i) => `Year ${i}`}
        tickLabel={(i) => (i === 0 ? "Retire" : `${i}y`)}
        tickSteps={[5, 10, 20]}
        formatValue={money}
        series={[
          { label: "Steady returns", tone: "gain", values: steady.balances },
          { label: "Rough start", tone: "cost", values: rough.balances },
        ]}
      />
    </Calculator>
  )
}
