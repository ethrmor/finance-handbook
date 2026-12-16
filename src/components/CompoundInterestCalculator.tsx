import { growAfterWaiting, growSavings } from "@/lib/finance"
import { money, moneyAbout, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { start: 5_000, monthly: 300, rate: 7, years: 30, wait: 10 }

export default function CompoundInterestCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)

  const now = growSavings(v.start, v.monthly, v.rate, v.years)
  const wait = Math.min(v.wait, v.years)
  const later = growAfterWaiting(v.start, v.monthly, v.rate, v.years, wait)
  const end = now[now.length - 1]
  const cost = end.balance - later[later.length - 1]
  const skipped = v.monthly * 12 * wait

  return (
    <Calculator
      title="What does waiting to invest cost?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            Start now and you could have about{" "}
            <Figure>{moneyAbout(end.balance)}</Figure> in{" "}
            {plural(v.years, "year")}.
            {cost >= 1 && (
              <>
                {" "}
                Wait {plural(wait, "year")} and it&apos;s about{" "}
                <Figure>{moneyAbout(later[later.length - 1])}</Figure>.
              </>
            )}
          </Lead>
          <p>
            Starting now, you put in {money(end.contributed)} and growth adds
            about {moneyAbout(end.growth)}.
            {cost >= 1 &&
              ` Waiting saves you ${money(skipped)} in deposits but costs you about ${moneyAbout(cost)} at the end.`}
          </p>
        </>
      }
      inputs={
        <Inputs>
          <NumberField
            label="Starting amount"
            prefix="$"
            max={1_000_000}
            slideMax={50_000}
            step={500}
            {...bind("start")}
          />
          <NumberField
            label="Added each month"
            prefix="$"
            max={20_000}
            slideMax={2_000}
            step={25}
            {...bind("monthly")}
          />
          <NumberField
            label="Yearly return"
            suffix="%"
            max={15}
            step={0.5}
            {...bind("rate")}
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
            label="If you waited"
            suffix="yrs"
            max={30}
            step={1}
            {...bind("wait")}
          />
        </Inputs>
      }
      assumptions={
        <>
          <p>
            US stocks have returned roughly 10% a year over the long run, or
            about 7% after inflation. Using 7% shows the result in today&apos;s
            dollars, as long as you raise your deposits along with prices.
          </p>
          <p>
            Real returns jump around from year to year. This uses a steady
            average and leaves out taxes and fund fees.
          </p>
        </>
      }
      table={{
        caption: "Balance by year",
        columns: [
          "Year",
          "You put in",
          "Start now",
          `Start in ${plural(wait, "year")}`,
        ],
        rows: now.map((r, i) => [
          r.year,
          money(r.contributed),
          money(r.balance),
          money(later[i]),
        ]),
      }}
    >
      <TimeChart
        label="Balance over time if you start now or wait"
        pointLabel={(i) => `Year ${i}`}
        tickLabel={(i) => (i === 0 ? "Now" : `${i}y`)}
        formatValue={money}
        series={[
          {
            label: "Start now",
            tone: "gain",
            values: now.map((r) => r.balance),
          },
          {
            label: wait === 0 ? "No wait" : `Wait ${plural(wait, "year")}`,
            tone: "quiet",
            values: later,
          },
          {
            label: "You put in",
            tone: "in",
            values: now.map((r) => r.contributed),
          },
        ]}
      />
    </Calculator>
  )
}
