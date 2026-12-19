import { rothVersusTraditional } from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { SplitBar, Swatch } from "./calculator/bars"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { pay: 7_500, now: 22, later: 12, years: 30, rate: 7 }

export default function RothVsTraditionalCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const r = rothVersusTraditional(v.pay, v.now, v.later, v.years, v.rate)
  const gap = Math.abs(r.roth.keep - r.traditional.keep)
  const tie = v.now === v.later || gap < 1
  const winner = v.now > v.later ? "Traditional" : "Roth"
  const accounts = [
    { name: "Traditional", ...r.traditional },
    { name: "Roth", ...r.roth },
  ]
  const widest = Math.max(...accounts.map((a) => a.balance))

  return (
    <Calculator
      title="Roth or Traditional?"
      changed={changed}
      onReset={reset}
      answer={
        tie ? (
          <>
            <Lead>
              It&apos;s a tie. Either way you&apos;d keep{" "}
              <Figure>{money(r.roth.keep)}</Figure>.
            </Lead>
            <p>
              When your tax rate is the same now and in retirement, paying the
              tax first or last makes no difference. Splitting between both
              covers you if rates change.
            </p>
          </>
        ) : (
          <>
            <Lead>
              {winner} leaves you with about <Figure>{moneyAbout(gap)}</Figure>{" "}
              more to spend.
            </Lead>
            <p>
              {winner === "Traditional"
                ? `You'd skip tax at ${percent(v.now)} now and pay ${percent(v.later)} later, when your rate is lower.`
                : `You'd pay tax at ${percent(v.now)} now and avoid ${percent(v.later)} later, when your rate is higher.`}{" "}
              Only the two tax rates decide the winner. The amount, time and
              return just change by how much.
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Tax rate now"
            suffix="%"
            max={50}
            step={1}
            {...bind("now")}
          />
          <NumberField
            label="Tax rate in retirement"
            suffix="%"
            max={50}
            step={1}
            {...bind("later")}
          />
          <NumberField
            label="Pay set aside each year"
            prefix="$"
            max={35_000}
            step={500}
            hint="Before tax."
            {...bind("pay")}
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
            label="Yearly return"
            suffix="%"
            max={15}
            step={0.5}
            {...bind("rate")}
          />
        </Inputs>
      }
      assumptions={
        <>
          <p>
            Both start from the same slice of your paycheck. Traditional invests
            all of it. Roth invests what&apos;s left after tax. That&apos;s the
            fair comparison, since putting the same dollar amount in a Roth
            costs you more today.
          </p>
          <p>
            Your current rate is your top federal bracket plus any state income
            tax. Your rate in retirement is a guess for everyone. Income limits
            and yearly contribution limits aren&apos;t checked here.
          </p>
        </>
      }
      table={{
        caption: "Traditional and Roth compared",
        columns: ["Step", "Traditional", "Roth"],
        rows: [
          [
            "Invested each year",
            money(r.traditional.deposit),
            money(r.roth.deposit),
          ],
          [
            `Balance after ${plural(v.years, "year")}`,
            money(r.traditional.balance),
            money(r.roth.balance),
          ],
          ["Tax when you withdraw", money(r.traditional.taxLater), money(0)],
          ["Yours to spend", money(r.traditional.keep), money(r.roth.keep)],
        ],
      }}
    >
      <ul className="space-y-5">
        {accounts.map((a) => (
          <li key={a.name}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-6 text-sm">
              <span className="font-semibold">{a.name}</span>
              <span className="tabular-nums">
                <span className="font-semibold">{money(a.keep)}</span>
                <span className="text-tool-ink">
                  {a.taxLater > 0
                    ? ` after ${money(a.taxLater)} tax`
                    : a.name === "Roth"
                      ? ", tax already paid"
                      : ", no tax due"}
                </span>
              </span>
            </div>
            <SplitBar
              max={widest}
              parts={[
                { label: "Yours to spend", value: a.keep, tone: "gain" },
                { label: "Tax at withdrawal", value: a.taxLater, tone: "cost" },
              ]}
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-tool-ink">
        <span className="flex items-center gap-2">
          <Swatch tone="gain" /> Yours to spend
        </span>
        <span className="flex items-center gap-2">
          <Swatch tone="cost" /> Tax at withdrawal
        </span>
      </div>
    </Calculator>
  )
}
