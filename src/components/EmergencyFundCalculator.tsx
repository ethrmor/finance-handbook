import { emergencyMonths, type JobStability } from "@/lib/finance"
import { money, plural } from "@/lib/format"
import { Calculator, Figure, Inputs, Lead } from "./calculator/Calculator"
import { Choice } from "./calculator/Choice"
import { NumberField } from "./calculator/NumberField"
import { useInputs } from "./calculator/useInputs"

const DEFAULTS = {
  expenses: 3_000,
  saved: 4_500,
  job: "typical" as JobStability,
  earners: "one" as "one" | "two",
}

const JOBS: Record<JobStability, { label: string; hint: string }> = {
  steady: {
    label: "Steady",
    hint: "Government, tenured, or a field that's always hiring.",
  },
  typical: {
    label: "Typical",
    hint: "A regular job you could replace in a few months.",
  },
  unpredictable: {
    label: "Unpredictable",
    hint: "Freelance, commission, seasonal, or a shaky industry.",
  },
}

export default function EmergencyFundCalculator() {
  const { values: v, bind, changed, reset } = useInputs(DEFAULTS)
  const months = emergencyMonths(v.job, v.earners)
  const target = months * v.expenses
  const covered = v.expenses > 0 ? v.saved / v.expenses : 0
  const left = target - v.saved

  return (
    <Calculator
      title="How big should your emergency fund be?"
      changed={changed}
      onReset={reset}
      answer={
        v.expenses === 0 ? (
          <Lead>Enter your monthly essentials to get a target.</Lead>
        ) : (
          <>
            <Lead>
              Aim for about <Figure>{money(target)}</Figure>, enough to cover{" "}
              {months} months.
            </Lead>
            <p>
              {left <= 0
                ? `You're there. Your ${money(v.saved)} would last ${spell(covered)}, so new savings can go to other goals.`
                : covered >= 1
                  ? `Your ${money(v.saved)} would last ${spell(covered)}. You have ${money(left)} to go.`
                  : `Start with one month, ${money(v.expenses)}. You're ${money(v.expenses - v.saved)} away from that first milestone.`}
            </p>
          </>
        )
      }
      inputs={
        <Inputs>
          <NumberField
            label="Monthly essentials"
            prefix="$"
            max={100_000}
            slideMax={12_000}
            step={100}
            hint="Rent, food, utilities, insurance, debt minimums."
            {...bind("expenses")}
          />
          <NumberField
            label="Saved so far"
            prefix="$"
            max={1_000_000}
            slideMax={60_000}
            step={250}
            {...bind("saved")}
          />
          <Choice
            label="Your income is"
            options={(Object.keys(JOBS) as JobStability[]).map((value) => ({
              value,
              label: JOBS[value].label,
            }))}
            hint={JOBS[v.job].hint}
            {...bind("job")}
          />
          <Choice
            label="People earning in your household"
            options={[
              { value: "one", label: "One" },
              { value: "two", label: "Two or more" },
            ]}
            hint={
              v.earners === "two"
                ? "Losing one income won't stop everything."
                : "Everything rests on one paycheck."
            }
            {...bind("earners")}
          />
        </Inputs>
      }
      assumptions={
        <p>
          The usual advice is 3 to 6 months of essentials. This goes up to 9 for
          one unpredictable income and down to 3 for two steady ones. Kids,
          health costs or a specialized job are good reasons to round up.
        </p>
      }
    >
      {v.expenses > 0 && (
        <div>
          <div
            role="img"
            aria-label={`${spell(Math.min(covered, months))} covered out of ${months}`}
            className="flex gap-1"
          >
            {Array.from({ length: months }, (_, i) => {
              const fill = Math.min(1, Math.max(0, covered - i))
              return (
                <div key={i} className="min-w-0 flex-1">
                  <div className="h-9 overflow-hidden rounded-[4px] bg-foreground/10">
                    <div
                      className="h-full bg-(--viz-gain) transition-[width] duration-200 motion-reduce:transition-none"
                      style={{ width: `${fill * 100}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-center text-sm text-tool-ink tabular-nums">
                    {i + 1}
                  </p>
                </div>
              )
            })}
          </div>
          <p className="mt-1 text-sm text-tool-ink">
            Each block is one month of essentials, {money(v.expenses)}. Green is
            what you&apos;ve saved.
          </p>
        </div>
      )}
    </Calculator>
  )
}

function spell(months: number) {
  const rounded = Math.round(months * 10) / 10
  return plural(rounded, "month")
}
