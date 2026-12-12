import assert from "node:assert/strict"
import { test } from "node:test"
import * as f from "./finance.ts"

const near = (actual: number, expected: number, within = 1) =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `expected ${actual} to be within ${within} of ${expected}`
  )

test("savings growth compounds to the stated annual return", () => {
  near(f.growSavings(1000, 0, 7, 10)[10].balance, 1000 * 1.07 ** 10, 0.01)
  const flat = f.growSavings(500, 100, 0, 2)[2]
  assert.equal(flat.balance, 2900)
  assert.equal(flat.growth, 0)
})

test("waiting shifts the same curve later", () => {
  const now = f.growSavings(5000, 300, 7, 30)
  const later = f.growAfterWaiting(5000, 300, 7, 30, 10)
  near(later[30], now[20].balance, 0.01)
  assert.equal(later[9], 5000)
  assert.equal(later.length, 31)
  assert.equal(f.growAfterWaiting(5000, 300, 7, 5, 10).length, 6)
})

test("monthlyNeeded and monthsToGoal are inverses", () => {
  const m = f.monthlyNeeded(10_000, 2000, 4.5, 24)
  assert.equal(f.monthsToGoal(10_000, 2000, m, 4.5), 24)
  assert.equal(f.monthsToGoal(100, 100, 0, 0), 0)
  assert.equal(f.monthsToGoal(100, 50, 0, 0), null)
  assert.equal(f.monthlyNeeded(100, 200, 0, 12), 0)
})

test("average cost never beats zero but never exceeds average price", () => {
  for (const prices of [
    [50, 40, 60],
    [50, 50, 50],
    [80, 60, 40, 20],
  ]) {
    const r = f.dollarCostAverage(100, prices)
    assert.ok(r.averageCost <= r.averagePrice + 1e-9)
  }
  const r = f.dollarCostAverage(100, [50, 25])
  assert.equal(r.totalShares, 6)
  near(r.averageCost, 200 / 6, 1e-9)
})

const debts: f.Debt[] = [
  { id: "1", name: "Card", balance: 5000, apr: 24, minimum: 150 },
  { id: "2", name: "Student", balance: 12000, apr: 5.5, minimum: 150 },
  { id: "3", name: "Car", balance: 3000, apr: 9, minimum: 120 },
]

test("debt plans: avalanche costs least, snowball clears the smallest first", () => {
  const a = f.payOffDebts(debts, "avalanche", 200)
  const s = f.payOffDebts(debts, "snowball", 200)
  const m = f.payOffDebts(debts, "minimums")
  assert.ok(a.interest <= s.interest && s.interest < m.interest)
  assert.equal(a.cleared[0].name, "Card")
  assert.equal(s.cleared[0].name, "Car")
  assert.ok(a.months! < m.months!)
})

test("one debt matches the closed-form payoff time", () => {
  const plan = f.payOffDebts(
    [{ id: "x", name: "x", balance: 5000, apr: 24, minimum: 200 }],
    "avalanche"
  )
  assert.equal(
    plan.months,
    Math.ceil(-Math.log(1 - (5000 * 0.02) / 200) / Math.log(1.02))
  )
  assert.equal(f.payOffCard(5000, 24, 200).months, plan.months)
  near(f.payOffCard(5000, 24, 200).interest, plan.interest, 0.01)
})

test("payments that only cover interest never finish", () => {
  assert.equal(f.payOffCard(5000, 24, 100).months, null)
  assert.equal(
    f.payOffDebts(
      [{ id: "x", name: "x", balance: 5000, apr: 24, minimum: 90 }],
      "avalanche"
    ).months,
    null
  )
  assert.notEqual(f.payOffCard(5000, 24, "minimum").months, null)
  assert.equal(f.payOffDebts([], "avalanche").months, 0)
})

test("mortgage payment and balance", () => {
  near(f.loanPayment(320_000, 6.5, 30), 2022.62, 0.01)
  near(f.loanBalance(320_000, 6.5, 30, 360), 0, 0.01)
  near(f.loanPayment(360_000, 0, 30), 1000, 0.001)
  near(f.loanBalance(360_000, 0, 30, 180), 180_000, 0.001)
  let owed = 320_000
  for (let m = 0; m < 120; m++)
    owed = owed * (1 + 0.065 / 12) - f.loanPayment(320_000, 6.5, 30)
  near(f.loanBalance(320_000, 6.5, 30, 120), owed, 0.01)
})

test("affordability spends exactly the budget and respects both limits", () => {
  const base = {
    income: 80_000,
    debts: 500,
    down: 60_000,
    ratePct: 6.5,
    term: 30,
    taxPct: 1.2,
    insurancePct: 0.4,
  }
  const r = f.affordability(base)
  near(r.limit.total, (80_000 / 12) * 0.28, 0.5)
  near(
    f.affordability({ ...base, debts: 1500 }).limit.total,
    (80_000 / 12) * 0.36 - 1500,
    0.5
  )
  const thin = f.affordability({ ...base, down: 10_000 }).limit
  assert.ok(thin.pmi > 0)
  near(thin.total, (80_000 / 12) * 0.28, 0.5)
  assert.equal(f.affordability({ ...base, income: 0, down: 0 }).limit.price, 0)
  for (let down = 0; down <= 400_000; down += 5000) {
    const x = f.affordability({ ...base, down }).limit
    assert.ok(x.total <= (80_000 / 12) * 0.28 + 0.5, `over budget at ${down}`)
  }
})

const home: f.RentBuyInput = {
  price: 400_000,
  downPct: 20,
  ratePct: 6.5,
  taxPct: 1.2,
  insurancePct: 0.4,
  maintenancePct: 1,
  appreciationPct: 3,
  rent: 2400,
  rentIncreasePct: 3,
  returnPct: 7,
}

test("rent vs buy moves the right way", () => {
  const at = (i: Partial<f.RentBuyInput>) => {
    const row = f.rentVersusBuy({ ...home, ...i })[10]
    return row.buy - row.rent
  }
  assert.ok(at({ rent: 3500 }) > at({}), "higher rent favors buying")
  assert.ok(at({ returnPct: 10 }) < at({}), "higher returns favor renting")
  assert.ok(at({ appreciationPct: 5 }) > at({}), "appreciation favors buying")
  assert.ok(at({ ratePct: 8 }) < at({}), "higher rates favor renting")
})

test("rent vs buy with free money and no costs nets out by hand", () => {
  const row = f.rentVersusBuy({
    price: 100_000,
    downPct: 100,
    ratePct: 0,
    taxPct: 0,
    insurancePct: 0,
    maintenancePct: 0,
    appreciationPct: 0,
    rent: 1000,
    rentIncreasePct: 0,
    returnPct: 0,
  })[1]
  near(row.buy, 94_000 + 12_000, 0.01)
  near(row.rent, 103_000, 0.01)
})

test("break-even is the year buying gets ahead for good", () => {
  assert.equal(
    f.breakEvenYear([
      { year: 0, buy: 5, rent: 1 },
      { year: 1, buy: 1, rent: 2 },
      { year: 2, buy: 3, rent: 2 },
    ]),
    2
  )
  assert.equal(
    f.breakEvenYear([
      { year: 1, buy: 3, rent: 2 },
      { year: 2, buy: 1, rent: 2 },
    ]),
    null
  )
})

test("Roth and Traditional tie at equal rates and lower later rate favors Traditional", () => {
  const tie = f.rothVersusTraditional(7000, 22, 22, 30, 7)
  near(tie.roth.keep, tie.traditional.keep, 0.01)
  const t = f.rothVersusTraditional(7000, 24, 15, 30, 7)
  assert.ok(t.traditional.keep > t.roth.keep)
  const r = f.rothVersusTraditional(7000, 12, 22, 30, 7)
  assert.ok(r.roth.keep > r.traditional.keep)
})

test("4% lasts 30 years through the rough start, 5% does not", () => {
  assert.equal(f.drawDown(1_000_000, 4, 30, 4, f.ROUGH_START).ranOutIn, null)
  assert.notEqual(f.drawDown(1_000_000, 5, 30, 4, f.ROUGH_START).ranOutIn, null)
  assert.equal(f.drawDown(1_000_000, 10, 30, 0).ranOutIn, 11)
})

test("federal tax", () => {
  // Single, $100,000 in 2026: taxable $83,900.
  const t = f.federalTax(100_000, "single", "2026")
  near(t.tax, 1240 + 4560 + (83_900 - 50_400) * 0.22, 0.01)
  assert.equal(t.marginalPct, 22)
  assert.equal(f.federalTax(10_000, "single", "2026").tax, 0)
  for (const year of ["2026", "2027"] as const)
    for (const status of ["single", "joint", "head"] as const) {
      const r = f.federalTax(1_000_000, status, year)
      near(
        r.untaxed + r.brackets.reduce((s, b) => s + b.amount, 0),
        1_000_000,
        0.01
      )
      assert.ok(r.brackets.every((b) => b.to > b.from))
    }
})
