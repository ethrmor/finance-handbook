import { federalTax, type FilingStatus, type TaxYear } from "@/lib/finance"
import { money, percent } from "@/lib/format"
import { SplitBar, Swatch } from "./calculator/bars"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  income: 75_000,
  status: "single" as FilingStatus,
  year: "2026" as TaxYear,
}

export default function TaxBracketVisualizer() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const r = federalTax(v.income, v.status, v.year)
  const raise = federalTax(v.income + 1_000, v.status, v.year).tax - r.tax
  const rows = [
    {
      key: "deduction",
      rate: "0%",
      range: "Standard deduction",
      amount: r.untaxed,
      tax: 0,
    },
    ...r.brackets
      .filter((b) => b.amount > 0)
      .map((b) => ({
        key: String(b.rate),
        rate: percent(b.rate),
        range:
          b.to === Infinity
            ? `Over ${money(b.from)}`
            : b.from === 0
              ? `First ${money(b.to)}`
              : `${money(b.from)} to ${money(b.to)}`,
        amount: b.amount,
        tax: b.tax,
      })),
  ]
  const widest = Math.max(...rows.map((x) => x.amount), 1)

  return (
    <Calculator
      title="How much federal income tax would you pay?"
      changed={changed}
      onReset={reset}
      answer={
        r.tax === 0 ? (
          <Lead>
            You&apos;d owe <Figure>$0</Figure>. The standard deduction covers
            your first {money(r.deduction)}.
          </Lead>
        ) : (
          <>
            <Lead>
              About <Figure>{money(r.tax)}</Figure>, which is{" "}
              <Figure>{percent(r.effectivePct, 1)}</Figure> of your pay. Your
              top bracket is {percent(r.marginalPct)}.
            </Lead>
            <p>
              Only the dollars in each bracket are taxed at its rate. A $1,000
              raise would add {money(raise)} in tax, so you&apos;d keep{" "}
              {money(1_000 - raise)} of it.
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Yearly pay before tax"
            prefix="$"
            max={10_000_000}
            slideMax={400_000}
            step={1_000}
            className="sm:col-span-2"
            {...bind("income")}
          />
          <Choice
            label="How you file"
            options={[
              { value: "single", label: "Single" },
              { value: "joint", label: "Married, jointly" },
              { value: "head", label: "Head of household" },
            ]}
            className="sm:col-span-2"
            {...bind("status")}
          />
          <Choice
            label="Tax year"
            options={[
              { value: "2026", label: "2026" },
              { value: "2027", label: "2027" },
            ]}
            hint={
              v.year === "2026"
                ? "The return you file in early 2027."
                : "The return you file in early 2028."
            }
            {...bind("year")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          IRS brackets and standard deductions for {v.year}. This covers federal
          income tax on wages only. Social Security and Medicare (7.65% for most
          employees) and state tax come on top. Credits, 401(k) contributions
          and other deductions would lower it.
        </p>
      }
    >
      <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-tool-ink">
        <span className="flex items-center gap-2">
          <Swatch tone="gain" /> You keep
        </span>
        <span className="flex items-center gap-2">
          <Swatch tone="cost" /> Tax
        </span>
      </div>
      <table className="w-full text-sm">
        <caption className="sr-only">Tax by bracket</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Rate</th>
            <th scope="col">Income in this bracket</th>
            <th scope="col">Tax</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.key}>
              <th
                scope="row"
                className="w-12 py-2 pr-3 text-left align-bottom text-base font-semibold tabular-nums"
              >
                {x.rate}
              </th>
              <td className="py-2">
                <span className="mb-1 flex flex-wrap items-baseline gap-x-2">
                  <span className="text-tool-ink">{x.range}</span>
                </span>
                <SplitBar
                  className="h-5"
                  max={widest}
                  parts={[
                    {
                      label: "You keep",
                      value: x.amount - x.tax,
                      tone: "gain",
                    },
                    { label: "Tax", value: x.tax, tone: "cost" },
                  ]}
                />
                <span className="sr-only">{money(x.amount)}</span>
              </td>
              <td className="w-24 py-2 pl-3 text-right align-bottom tabular-nums">
                {money(x.tax)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-foreground/15">
            <th
              scope="row"
              colSpan={2}
              className="pt-2.5 text-left font-semibold"
            >
              Total tax
            </th>
            <td className="pt-2.5 text-right font-semibold tabular-nums">
              {money(r.tax)}
            </td>
          </tr>
        </tfoot>
      </table>
    </Calculator>
  )
}
