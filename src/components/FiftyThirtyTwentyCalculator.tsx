import { money, percent } from "@/lib/format"
import { SplitBar, Swatch } from "./calculator/bars"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { NumberField } from "./calculator/NumberField"
import type { Tone } from "./calculator/theme"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = { income: 5_000, needs: 50, wants: 30 }

export default function FiftyThirtyTwentyCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  // Needs come first, so wants give way when the two pass 100%.
  const wants = Math.min(v.wants, 100 - v.needs)
  const savings = 100 - v.needs - wants
  const parts: { label: string; share: number; tone: Tone; note: string }[] = [
    {
      label: "Needs",
      share: v.needs,
      tone: "in",
      note: "Rent, groceries, utilities, insurance, minimum debt payments",
    },
    {
      label: "Wants",
      share: wants,
      tone: "cost",
      note: "Eating out, hobbies, travel, subscriptions",
    },
    {
      label: "Savings and extra debt payments",
      share: savings,
      tone: "gain",
      note: "Emergency fund, retirement, paying debt down faster",
    },
  ]
  const amount = (share: number) => (v.income * share) / 100

  return (
    <Calculator
      title="Where should each paycheck go?"
      changed={changed}
      onReset={reset}
      answer={
        <>
          <Lead>
            On {money(v.income)} a month, that&apos;s{" "}
            <Figure>{money(amount(v.needs))}</Figure> for needs,{" "}
            <Figure>{money(amount(wants))}</Figure> for wants, and{" "}
            <Figure>{money(amount(savings))}</Figure> for savings.
          </Lead>
          <p>
            {savings === 0
              ? "This leaves nothing for savings. Even 1% is a start you can build on."
              : savings < 20
                ? `Saving ${percent(savings)} is below the 20% guideline. If your needs are high right now, that may be the right split for you.`
                : `That sets aside ${money(amount(savings) * 12)} over a year.`}
          </p>
        </>
      }
      inputs={
        <Inputs>
          <NumberField
            label="Monthly take-home pay"
            prefix="$"
            max={200_000}
            slideMax={15_000}
            step={100}
            className="sm:col-span-2"
            {...bind("income")}
          />
          <NumberField
            label="Needs"
            suffix="%"
            max={100}
            step={1}
            {...bind("needs")}
          />
          <NumberField
            label="Wants"
            suffix="%"
            max={Math.max(1, 100 - v.needs)}
            step={1}
            value={wants}
            onChange={bind("wants").onChange}
          />
        </Inputs>
      }
      assumptions={
        <p>
          Use what lands in your bank account after tax. If retirement
          contributions come out of your paycheck first, you&apos;re already
          saving more than this shows. Savings is whatever needs and wants leave
          behind.
        </p>
      }
    >
      <SplitBar
        parts={parts.map((p) => ({
          label: p.label,
          value: p.share,
          tone: p.tone,
        }))}
      />
      <dl className="mt-4 space-y-3">
        {parts.map((p) => (
          <div
            key={p.label}
            className="flex items-baseline justify-between gap-6 text-sm"
          >
            <dt className="flex gap-2.5">
              <Swatch tone={p.tone} className="mt-[0.3em]" />
              <span>
                <span className="font-medium">{p.label}</span>
                <span className="block text-tool-ink">{p.note}</span>
              </span>
            </dt>
            <dd className="shrink-0 text-right tabular-nums">
              <span className="font-semibold">{money(amount(p.share))}</span>
              <span className="block text-tool-ink">{percent(p.share)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Calculator>
  )
}
