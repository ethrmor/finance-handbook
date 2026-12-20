import { affordability, PMI_RATE } from "@/lib/finance"
import { money, moneyAbout, percent } from "@/lib/format"
import { SplitBar, Swatch } from "./calculator/bars"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import type { Tone } from "./calculator/theme"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  income: 90_000,
  debts: 500,
  down: 60_000,
  ratePct: 6.5,
  term: "30" as "15" | "30",
  taxPct: 1.2,
  insurancePct: 0.4,
}

export default function MortgageAffordabilityCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const r = affordability({ ...v, term: Number(v.term) })
  const { limit, comfortable } = r
  const tight = limit.price > 0 && limit.price - comfortable.price < 1_000
  const parts: { label: string; value: number; tone: Tone }[] = [
    { label: "Loan payment", value: limit.loan, tone: "in" },
    {
      label: "Property tax and home insurance",
      value: limit.tax + limit.insurance,
      tone: "cost",
    },
    { label: "Mortgage insurance", value: limit.pmi, tone: "quiet" },
  ]
  const nothing = limit.total < 1

  return (
    <Calculator
      title="How much house can you afford?"
      changed={changed}
      onReset={reset}
      answer={
        nothing ? (
          <>
            <Lead>
              These numbers don&apos;t leave room for a house payment yet.
            </Lead>
            <p>
              Lenders want all your debt payments together to stay under 36% of
              your pay. Paying down what you owe would open up room.
            </p>
          </>
        ) : (
          <>
            <Lead>
              Lenders&apos; usual limits put your ceiling around{" "}
              <Figure>{moneyAbout(limit.price)}</Figure>.
              {!tight && (
                <>
                  {" "}
                  Closer to <Figure>
                    {moneyAbout(comfortable.price)}
                  </Figure>{" "}
                  would be easier to live with.
                </>
              )}
            </Lead>
            <p>
              {r.debtIsBinding
                ? `Your ${money(v.debts)} in other debt payments is what sets the limit. Every $100 a month you pay off lets you borrow more.`
                : "Your income sets the limit here, not your other debts."}
              {!tight &&
                ` The lower figure keeps housing to 25% of your pay, or ${money(comfortable.total)} a month.`}
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Yearly household pay"
            prefix="$"
            max={10_000_000}
            slideMax={400_000}
            step={5_000}
            hint="Before tax."
            {...bind("income")}
          />
          <NumberField
            label="Monthly debt payments"
            prefix="$"
            max={50_000}
            slideMax={4_000}
            step={50}
            hint="Cars, student loans, card minimums."
            {...bind("debts")}
          />
          <NumberField
            label="Down payment"
            prefix="$"
            max={10_000_000}
            slideMax={300_000}
            step={5_000}
            {...bind("down")}
          />
          <NumberField
            label="Mortgage rate"
            suffix="%"
            max={15}
            step={0.1}
            {...bind("ratePct")}
          />
          <NumberField
            label="Property tax per year"
            suffix="%"
            max={5}
            step={0.1}
            {...bind("taxPct")}
          />
          <NumberField
            label="Home insurance per year"
            suffix="%"
            max={5}
            step={0.1}
            {...bind("insurancePct")}
          />
          <Choice
            label="Loan length"
            options={[
              { value: "30", label: "30 years" },
              { value: "15", label: "15 years" },
            ]}
            {...bind("term")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          The ceiling uses a common guideline: housing under 28% of your pay
          before tax, and all debt payments under 36%. Some lenders go higher.
          With less than 20% down, mortgage insurance adds about{" "}
          {percent(PMI_RATE, 1)} of the loan per year. HOA dues, upkeep and
          closing costs aren&apos;t included, so leave room for them.
        </p>
      }
    >
      {!nothing && (
        <>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-6 text-sm">
            <span className="font-medium">
              Monthly cost at {moneyAbout(limit.price)}
            </span>
            <span className="font-semibold tabular-nums">
              {money(limit.total)}
            </span>
          </div>
          <SplitBar parts={parts} />
          <dl className="mt-4 grid gap-x-10 gap-y-2 text-sm sm:grid-cols-2">
            {parts
              .filter((p) => p.value > 0)
              .map((p) => (
                <div
                  key={p.label}
                  className="flex items-center justify-between gap-4"
                >
                  <dt className="flex items-center gap-2.5">
                    <Swatch tone={p.tone} />
                    {p.label}
                  </dt>
                  <dd className="tabular-nums">{money(p.value)}</dd>
                </div>
              ))}
          </dl>
        </>
      )}
    </Calculator>
  )
}
