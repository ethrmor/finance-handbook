import {
  breakEvenYear,
  BUY_CLOSING_PCT,
  loanPayment,
  PMI_RATE,
  rentVersusBuy,
  SELL_COST_PCT,
} from "@/lib/finance"
import { money, moneyAbout, percent, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead, More } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  price: 400_000,
  rent: 2_400,
  downPct: 20,
  ratePct: 6.5,
  years: 7,
  appreciationPct: 3,
  returnPct: 7,
  rentIncreasePct: 3,
  taxPct: 1.2,
  insurancePct: 0.4,
  maintenancePct: 1,
}

export default function RentVsBuyCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const rows = rentVersusBuy(v)
  const even = breakEvenYear(rows)
  const { buy, rent } = rows[v.years]
  const gap = Math.abs(buy - rent)
  const loan = v.price * (1 - v.downPct / 100)
  const owning =
    loanPayment(loan, v.ratePct, 30) +
    (v.price * (v.taxPct + v.insurancePct + v.maintenancePct)) / 1200 +
    (v.downPct < 20 ? (loan * PMI_RATE) / 1200 : 0)

  return (
    <Calculator
      title="Should you rent or buy?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            If you stay {plural(v.years, "year")},{" "}
            {gap < 1_000 ? (
              "it's close to a tie."
            ) : (
              <>
                {buy > rent ? "buying" : "renting"} leaves you about{" "}
                <Figure>{moneyAbout(gap)}</Figure> better off.
              </>
            )}
          </Lead>
          <p>
            {even === null
              ? "Buying doesn't pull ahead for good within 30 years on these numbers."
              : even === 1
                ? "Buying is ahead from the first year on these numbers."
                : `Buying pulls ahead for good in year ${even}.`}{" "}
            Owning starts at about {money(owning)} a month all in, against{" "}
            {money(v.rent)} in rent.
          </p>
        </>
      }
      inputs={
        <>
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
              label="Rent for a similar place"
              prefix="$"
              max={50_000}
              slideMax={8_000}
              step={50}
              {...bind("rent")}
            />
            <NumberField
              label="Down payment"
              suffix="%"
              max={100}
              step={1}
              hint={money((v.price * v.downPct) / 100)}
              {...bind("downPct")}
            />
            <NumberField
              label="Mortgage rate"
              suffix="%"
              max={15}
              step={0.1}
              hint="30-year fixed."
              {...bind("ratePct")}
            />
            <NumberField
              label="How long you'd stay"
              suffix="yrs"
              min={1}
              max={30}
              step={1}
              {...bind("years")}
            />
            <NumberField
              label="Home value growth per year"
              suffix="%"
              min={-5}
              max={12}
              step={0.5}
              {...bind("appreciationPct")}
            />
          </Inputs>
          <div className="mt-4 border-t border-foreground/10">
            <More summary="More numbers">
              <Inputs>
                <NumberField
                  label="Return on investments"
                  suffix="%"
                  max={15}
                  step={0.5}
                  {...bind("returnPct")}
                />
                <NumberField
                  label="Rent increase per year"
                  suffix="%"
                  max={12}
                  step={0.5}
                  {...bind("rentIncreasePct")}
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
                <NumberField
                  label="Upkeep per year"
                  suffix="%"
                  max={5}
                  step={0.1}
                  {...bind("maintenancePct")}
                />
              </Inputs>
              <p className="mt-4 text-sm text-tool-ink">
                Property tax, insurance and upkeep are a share of the
                home&apos;s value.
              </p>
            </More>
          </div>
        </>
      }
      assumptions={
        <>
          <p>
            Two people start with the same cash and spend the same each month.
            One buys. The other rents and invests the down payment. Whoever has
            the cheaper month invests the difference. The chart shows what each
            would walk away with.
          </p>
          <p>
            Buying costs {percent(BUY_CLOSING_PCT)} up front and{" "}
            {percent(SELL_COST_PCT)} to sell. With less than 20% down, mortgage
            insurance adds {percent(PMI_RATE, 1)} of the loan per year until you
            owe 80% of the price. Tax breaks and capital gains tax are left out.
            Most renters don&apos;t invest every dollar they save, and if you
            wouldn&apos;t, buying looks better than it does here.
          </p>
        </>
      }
      table={{
        caption: "What you'd walk away with, by year",
        columns: ["Year", "Buy", "Rent and invest"],
        rows: rows.slice(1).map((r) => [r.year, money(r.buy), money(r.rent)]),
      }}
    >
      <TimeChart
        label="What you would walk away with if you buy or rent"
        rest={v.years}
        pointLabel={(i) => (i === 0 ? "Day one" : `Year ${i}`)}
        tickLabel={(i) => (i === 0 ? "Now" : `${i}y`)}
        tickSteps={[5, 10]}
        formatValue={money}
        series={[
          { label: "Buy", tone: "gain", values: rows.map((r) => r.buy) },
          {
            label: "Rent and invest",
            tone: "in",
            values: rows.map((r) => r.rent),
          },
        ]}
      />
    </Calculator>
  )
}
