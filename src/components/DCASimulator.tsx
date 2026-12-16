import { dollarCostAverage } from "@/lib/finance"
import { money, moneyExact, percent } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import { plotInset } from "./calculator/theme"
import { TimeChart } from "./calculator/TimeChart"
import { useInputs } from "./calculator/useInputs"

type Market = "dip" | "bumpy" | "rise" | "fall"

const MARKETS: Record<Market, { label: string; prices: number[] }> = {
  dip: {
    label: "Dips, recovers",
    prices: [50, 46, 40, 34, 30, 31, 35, 38, 43, 47, 50, 52],
  },
  bumpy: {
    label: "Bounces around",
    prices: [50, 57, 45, 53, 40, 48, 58, 44, 55, 47, 60, 54],
  },
  rise: {
    label: "Climbs steadily",
    prices: [50, 51, 53, 54, 56, 57, 59, 61, 62, 64, 66, 68],
  },
  fall: {
    label: "Slides all year",
    prices: [50, 49, 47, 45, 44, 42, 40, 39, 37, 36, 34, 33],
  },
}

const DEFAULTS = { monthly: 300, market: "dip" as Market }

export default function DCASimulator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const { prices } = MARKETS[v.market]
  const r = dollarCostAverage(v.monthly, prices)
  const discount = (1 - r.averageCost / r.averagePrice) * 100
  const gap = r.value - r.lumpSumValue
  const most = Math.max(...r.shares)

  return (
    <Calculator
      title="How does buying every month work?"
      changed={changed}
      onReset={reset}
      answer={
        v.monthly === 0 ? (
          <Lead>Enter a monthly amount to see what it buys.</Lead>
        ) : (
          <>
            <Lead>
              You&apos;d pay <Figure>{moneyExact(r.averageCost)}</Figure> a
              share. The average price that year was{" "}
              <Figure>{moneyExact(r.averagePrice)}</Figure>.
            </Lead>
            <p>
              The same {money(v.monthly)} buys more shares when the price is low
              and fewer when it&apos;s high, which works out{" "}
              {percent(discount, 1)} cheaper here. Your {money(r.invested)} ends
              the year worth {money(r.value)}.
            </p>
            <p>
              Investing all {money(r.invested)} on day one would have ended at{" "}
              {money(r.lumpSumValue)},{" "}
              {gap >= 0
                ? `so spreading it out came out ${money(gap)} ahead.`
                : `${money(-gap)} more. When prices mostly rise, money invested sooner wins.`}
            </p>
          </>
        )
      }
      inputs={
        <Inputs className="sm:grid-cols-1">
          <Choice
            label="What the market does"
            options={(Object.keys(MARKETS) as Market[]).map((value) => ({
              value,
              label: MARKETS[value].label,
            }))}
            {...bind("market")}
          />
          <NumberField
            label="Invested each month"
            prefix="$"
            max={20_000}
            slideMax={2_000}
            step={25}
            {...bind("monthly")}
          />
        </Inputs>
      }
      assumptions={
        <>
          <p>
            These are four made-up years for one fund, picked to show the
            mechanics. They aren&apos;t forecasts. You buy once a month, can own
            part of a share, and pay no trading fees.
          </p>
          <p>
            Most people invest monthly because that&apos;s when they get paid,
            and it works well for that. If you already have a lump sum,
            investing it right away has won more often than not, because markets
            rise more often than they fall.
          </p>
        </>
      }
      table={{
        caption: "Price and shares bought by month",
        columns: ["Month", "Price", "Shares bought"],
        rows: prices.map((p, i) => [
          i + 1,
          moneyExact(p),
          r.shares[i].toFixed(2),
        ]),
      }}
    >
      <TimeChart
        label="Share price by month"
        rest={prices.indexOf(Math.min(...prices))}
        pointLabel={(i) => `Month ${i + 1}`}
        tickLabel={(i) => String(i + 1)}
        tickSteps={[1, 2, 3]}
        formatValue={moneyExact}
        height={190}
        series={[{ label: "Share price", tone: "in", values: prices }]}
        extra={(i) => [
          { label: "Shares you buy", value: r.shares[i].toFixed(2) },
        ]}
        below={(at) => (
          <div style={plotInset} aria-hidden="true">
            <p className="mt-3 mb-2 text-sm text-tool-ink">
              Shares bought each month
            </p>
            <div className="relative h-20">
              {r.shares.map((s, i) => (
                <div
                  key={i}
                  className={cn(
                    "absolute bottom-0 w-[5%] max-w-6 -translate-x-1/2 rounded-t-[3px] transition-[height,opacity] duration-200 motion-reduce:transition-none",
                    i !== at && "opacity-45"
                  )}
                  style={{
                    left: `${(i / (r.shares.length - 1)) * 100}%`,
                    height: `${most > 0 ? (s / most) * 100 : 0}%`,
                    backgroundColor: "var(--viz-gain)",
                  }}
                />
              ))}
            </div>
          </div>
        )}
      />
    </Calculator>
  )
}
