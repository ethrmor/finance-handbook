import { homeEquity, loanBalance, loanPayment } from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  price: 400_000,
  downPct: 20,
  ratePct: 6.5,
  term: "30" as "15" | "30",
  appreciationPct: 3,
  years: 10,
}

export default function HomeEquityVisualizer() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const term = Number(v.term)
  const years = Math.min(v.years, term)
  const rows = homeEquity(
    v.price,
    v.downPct,
    v.ratePct,
    term,
    v.appreciationPct
  )
  const then = rows[years]
  const loan = v.price * (1 - v.downPct / 100)
  const payment = loanPayment(loan, v.ratePct, term)
  const firstInterest = (loan * v.ratePct) / 1200
  const paidDown = loan - loanBalance(loan, v.ratePct, term, years * 12)
  const rise = then.value - v.price

  return (
    <Calculator
      title="How much of your home will you own?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            After {plural(years, "year")},{" "}
            {then.equity < 0 ? (
              <>
                you&apos;d owe <Figure>{money(-then.equity)}</Figure> more than
                the home is worth.
              </>
            ) : (
              <>
                you&apos;d own about <Figure>{moneyAbout(then.equity)}</Figure>{" "}
                of a {moneyAbout(then.value)} home. That&apos;s{" "}
                {percent((then.equity / then.value) * 100)} of it.
              </>
            )}
          </Lead>
          <p>
            {money(v.price - loan)} is your down payment, {money(paidDown)} is
            loan you&apos;ve paid off, and{" "}
            {rise >= 0
              ? `${money(rise)} is the home gaining value.`
              : `the home has lost ${money(-rise)} in value.`}
            {loan > 0 &&
              v.ratePct > 0 &&
              ` Of your first ${money(payment)} payment, ${money(firstInterest)} goes to interest.`}
          </p>
        </>
      }
      inputs={
        <Inputs>
          <NumberField
            label="Home price"
            prefix="$"
            min={10_000}
            max={20_000_000}
            slideMax={1_500_000}
            step={5_000}
            {...bind("price")}
          />
          <NumberField
            label="Down payment"
            suffix="%"
            max={100}
            step={1}
            hint={money(v.price - loan)}
            {...bind("downPct")}
          />
          <NumberField
            label="Mortgage rate"
            suffix="%"
            max={15}
            step={0.1}
            {...bind("ratePct")}
          />
          <NumberField
            label="Home value growth per year"
            suffix="%"
            min={-5}
            max={12}
            step={0.5}
            {...bind("appreciationPct")}
          />
          <NumberField
            label="Look ahead"
            suffix="yrs"
            min={1}
            max={term}
            step={1}
            value={years}
            onChange={bind("years").onChange}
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
          A fixed-rate loan with no extra payments, and the same growth every
          year. Real prices move in fits and starts, and can fall. Selling
          usually costs around 6%, so you&apos;d walk away with less than your
          equity.
        </p>
      }
      table={{
        caption: "Home value, loan and equity by year",
        columns: ["Year", "Home value", "You owe", "You own"],
        rows: rows.map((r) => [
          r.year,
          money(r.value),
          money(r.owed),
          money(r.equity),
        ]),
      }}
    >
      <TimeChart
        label="Home value and loan balance over time"
        rest={years}
        pointLabel={(i) => (i === 0 ? "Day one" : `Year ${i}`)}
        tickLabel={(i) => (i === 0 ? "Now" : `${i}y`)}
        tickSteps={[5, 10]}
        formatValue={money}
        shadeBetween="gain"
        series={[
          {
            label: "Home value",
            tone: "gain",
            values: rows.map((r) => r.value),
          },
          { label: "You owe", tone: "cost", values: rows.map((r) => r.owed) },
        ]}
        extra={(i) => [{ label: "You own", value: money(rows[i].equity) }]}
      />
    </Calculator>
  )
}
