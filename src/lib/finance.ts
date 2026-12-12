// The math behind every calculator, kept free of React so it can be tested.
// Rates are percentages as people type them (7 means 7%). Run `npm test`.

/** Longest payoff or savings run we simulate before calling it "never". */
export const MAX_MONTHS = 1200

const pct = (n: number) => n / 100

/** Monthly rate that compounds to the given annual return. */
export function monthlyFromAnnual(annualPct: number) {
  return Math.pow(1 + pct(annualPct), 1 / 12) - 1
}

// ---------------------------------------------------------------- growth

export interface GrowthYear {
  year: number
  balance: number
  contributed: number
  growth: number
}

/** Balance at the end of each year, starting from year 0. Deposits land at month end. */
export function growSavings(
  start: number,
  monthly: number,
  annualPct: number,
  years: number
): GrowthYear[] {
  const r = monthlyFromAnnual(annualPct)
  const rows: GrowthYear[] = [
    { year: 0, balance: start, contributed: start, growth: 0 },
  ]
  let balance = start
  for (let m = 1; m <= years * 12; m++) {
    balance = balance * (1 + r) + monthly
    if (m % 12 === 0) {
      const contributed = start + monthly * m
      rows.push({
        year: m / 12,
        balance,
        contributed,
        growth: balance - contributed,
      })
    }
  }
  return rows
}

/** Same plan, but nothing is invested until `wait` years have passed. */
export function growAfterWaiting(
  start: number,
  monthly: number,
  annualPct: number,
  years: number,
  wait: number
): number[] {
  const invested = growSavings(
    start,
    monthly,
    annualPct,
    Math.max(0, years - wait)
  )
  return Array.from({ length: years + 1 }, (_, y) =>
    y < wait ? start : invested[y - wait].balance
  )
}

/** Monthly deposit needed to reach `goal` in `months`. */
export function monthlyNeeded(
  goal: number,
  start: number,
  annualPct: number,
  months: number
) {
  const r = monthlyFromAnnual(annualPct)
  const grown = start * Math.pow(1 + r, months)
  if (grown >= goal) return 0
  const factor = r === 0 ? months : (Math.pow(1 + r, months) - 1) / r
  return (goal - grown) / factor
}

/** Months until savings reach `goal`, or null if they never do. */
export function monthsToGoal(
  goal: number,
  start: number,
  monthly: number,
  annualPct: number
): number | null {
  const r = monthlyFromAnnual(annualPct)
  let balance = start
  for (let m = 0; m <= MAX_MONTHS; m++) {
    if (balance >= goal - 0.005) return m
    balance = balance * (1 + r) + monthly
  }
  return null
}

/** Yearly balances for a lump sum in a fund charging an annual fee. */
export function growWithFee(
  start: number,
  annualPct: number,
  feePct: number,
  years: number
) {
  const factor = (1 + pct(annualPct)) * (1 - pct(feePct))
  return Array.from(
    { length: years + 1 },
    (_, y) => start * Math.pow(factor, y)
  )
}

// ------------------------------------------------- dollar-cost averaging

/** Invest the same amount at each price. */
export function dollarCostAverage(monthly: number, prices: number[]) {
  const shares = prices.map((p) => monthly / p)
  const totalShares = shares.reduce((a, b) => a + b, 0)
  const invested = monthly * prices.length
  const last = prices[prices.length - 1]
  return {
    shares,
    totalShares,
    invested,
    averageCost: totalShares > 0 ? invested / totalShares : 0,
    averagePrice: prices.reduce((a, b) => a + b, 0) / prices.length,
    value: totalShares * last,
    lumpSumValue: (invested / prices[0]) * last,
  }
}

// ------------------------------------------------------------------ debt

export interface Debt {
  id: string
  name: string
  balance: number
  apr: number
  minimum: number
}

export type PayoffStrategy = "avalanche" | "snowball" | "minimums"

export interface PayoffPlan {
  /** null when the payments never clear the debt */
  months: number | null
  interest: number
  /** in the order each debt is cleared */
  cleared: { id: string; name: string; month: number }[]
}

/**
 * "avalanche" and "snowball" keep the total payment level: once a debt is gone,
 * its minimum rolls onto the next target. "minimums" pays each minimum and stops.
 */
export function payOffDebts(
  debts: Debt[],
  strategy: PayoffStrategy,
  extra = 0
): PayoffPlan {
  const open = debts
    .filter((d) => d.balance > 0)
    .map((d) => ({ ...d, left: d.balance }))
  const cleared: PayoffPlan["cleared"] = []
  const budget =
    open.reduce((sum, d) => sum + d.minimum, 0) +
    (strategy === "minimums" ? 0 : extra)
  let interest = 0

  const settle = (month: number) => {
    for (const d of open) {
      if (d.left < 0.005 && !cleared.some((c) => c.id === d.id)) {
        d.left = 0
        cleared.push({ id: d.id, name: d.name, month })
      }
    }
  }

  for (let month = 1; month <= MAX_MONTHS; month++) {
    if (cleared.length === open.length) break
    let cash = budget
    for (const d of open) {
      if (d.left === 0) continue
      const charge = d.left * pct(d.apr / 12)
      interest += charge
      d.left += charge
    }
    for (const d of open) {
      const pay = Math.min(d.minimum, d.left)
      d.left -= pay
      cash -= pay
    }
    settle(month)
    if (strategy !== "minimums") {
      const targets = open
        .filter((d) => d.left > 0)
        .sort((a, b) =>
          strategy === "avalanche"
            ? b.apr - a.apr || a.left - b.left
            : a.left - b.left || b.apr - a.apr
        )
      for (const d of targets) {
        const pay = Math.min(cash, d.left)
        d.left -= pay
        cash -= pay
        if (cash <= 0) break
      }
      settle(month)
    }
  }

  const done = cleared.length === open.length
  const last = cleared.length ? cleared[cleared.length - 1].month : 0
  return { months: done ? last : null, interest, cleared }
}

export interface CardRun {
  /** null when the payment never clears the balance */
  months: number | null
  interest: number
  /** balance after each month, starting with month 0 */
  balances: number[]
}

/** A typical card minimum: 1% of the balance plus the month's interest, or $25. */
export function cardMinimum(balance: number, apr: number) {
  return Math.min(
    balance * (1 + pct(apr / 12)),
    Math.max(25, balance * (0.01 + pct(apr / 12)))
  )
}

/** Pay off a card with a fixed payment, or with the shrinking minimum. */
export function payOffCard(
  balance: number,
  apr: number,
  payment: number | "minimum"
): CardRun {
  const rate = pct(apr / 12)
  const balances = [balance]
  let left = balance
  let interest = 0
  while (left > 0.005 && balances.length <= MAX_MONTHS) {
    const charge = left * rate
    const pay = payment === "minimum" ? cardMinimum(left, apr) : payment
    if (pay <= charge) return { months: null, interest: Infinity, balances }
    interest += charge
    left = Math.max(0, left + charge - pay)
    balances.push(left)
  }
  return {
    months: left > 0.005 ? null : balances.length - 1,
    interest,
    balances,
  }
}

// --------------------------------------------------------------- housing

/** Level monthly principal and interest. */
export function loanPayment(principal: number, ratePct: number, years: number) {
  const n = years * 12
  if (principal <= 0 || n <= 0) return 0
  const r = pct(ratePct) / 12
  return r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n))
}

/** What is still owed after `months` of payments. */
export function loanBalance(
  principal: number,
  ratePct: number,
  years: number,
  months: number
) {
  if (principal <= 0 || months >= years * 12) return 0
  const r = pct(ratePct) / 12
  const payment = loanPayment(principal, ratePct, years)
  if (r === 0) return Math.max(0, principal - payment * months)
  const grown = Math.pow(1 + r, months)
  return Math.max(0, principal * grown - (payment * (grown - 1)) / r)
}

/** Annual PMI as a share of the loan, charged while the loan is above 80% of the price. */
export const PMI_RATE = 0.7

export interface HomeYear {
  year: number
  value: number
  owed: number
  equity: number
}

export function homeEquity(
  price: number,
  downPct: number,
  ratePct: number,
  term: number,
  appreciationPct: number
): HomeYear[] {
  const loan = price * (1 - pct(downPct))
  return Array.from({ length: term + 1 }, (_, year) => {
    const value = price * Math.pow(1 + pct(appreciationPct), year)
    const owed = loanBalance(loan, ratePct, term, year * 12)
    return { year, value, owed, equity: value - owed }
  })
}

export interface AffordInput {
  income: number
  debts: number
  down: number
  ratePct: number
  term: number
  /** property tax and insurance, % of home price per year */
  taxPct: number
  insurancePct: number
}

/** The most expensive home whose full monthly cost fits inside `budget`. */
export function priceForBudget(
  budget: number,
  {
    down,
    ratePct,
    term,
    taxPct,
    insurancePct,
  }: Omit<AffordInput, "income" | "debts">
) {
  const perDollar = loanPayment(1, ratePct, term)
  const carry = pct(taxPct + insurancePct) / 12
  const solve = (loanCost: number) =>
    (Math.max(0, budget) + down * loanCost) / (carry + loanCost)

  let price = solve(perDollar)
  if (price - down > price * 0.8) {
    // Under 20% down: PMI applies. If adding it would push the loan back under
    // 80%, the honest answer is the price where the down payment is exactly 20%.
    price = Math.max(solve(perDollar + pct(PMI_RATE) / 12), down / 0.2)
  }
  if (price < down) {
    // No loan needed, so the limit is what taxes and insurance cost to carry.
    price = carry > 0 ? Math.min(down, Math.max(0, budget) / carry) : down
  }

  const loan = Math.max(0, price - down)
  const parts = {
    loan: loanPayment(loan, ratePct, term),
    tax: (price * pct(taxPct)) / 12,
    insurance: (price * pct(insurancePct)) / 12,
    pmi: loan > price * 0.8 + 0.01 ? (loan * pct(PMI_RATE)) / 12 : 0,
  }
  return {
    price,
    ...parts,
    total: parts.loan + parts.tax + parts.insurance + parts.pmi,
  }
}

/** Lender limits: housing within 28% of gross pay, all debt within 36%. */
export function affordability(input: AffordInput) {
  const monthly = input.income / 12
  const housingCap = monthly * 0.28
  const totalCap = Math.max(0, monthly * 0.36 - input.debts)
  return {
    limit: priceForBudget(Math.min(housingCap, totalCap), input),
    comfortable: priceForBudget(Math.min(monthly * 0.25, totalCap), input),
    /** true when other debt, not income, sets the ceiling */
    debtIsBinding: totalCap < housingCap,
  }
}

export interface RentBuyInput {
  price: number
  downPct: number
  ratePct: number
  taxPct: number
  insurancePct: number
  maintenancePct: number
  appreciationPct: number
  rent: number
  rentIncreasePct: number
  returnPct: number
}

export const BUY_CLOSING_PCT = 3
export const SELL_COST_PCT = 6

export interface RentBuyYear {
  year: number
  /** what the buyer walks away with after selling and paying off the loan */
  buy: number
  /** what the renter's investments are worth */
  rent: number
}

/**
 * Two people start with the same cash and spend the same amount each month.
 * One buys. The other rents and invests the down payment and closing costs.
 * Whoever has the cheaper month invests the difference.
 */
export function rentVersusBuy(i: RentBuyInput, years = 30): RentBuyYear[] {
  const down = i.price * pct(i.downPct)
  const loan = i.price - down
  const payment = loanPayment(loan, i.ratePct, 30)
  const r = monthlyFromAnnual(i.returnPct)
  const loanRate = pct(i.ratePct) / 12

  let owed = loan
  let buyerFund = 0
  let renterFund = down + i.price * pct(BUY_CLOSING_PCT)
  const rows: RentBuyYear[] = [
    {
      year: 0,
      buy: i.price * (1 - pct(SELL_COST_PCT)) - owed,
      rent: renterFund,
    },
  ]

  for (let m = 0; m < years * 12; m++) {
    const y = Math.floor(m / 12)
    const value = i.price * Math.pow(1 + pct(i.appreciationPct), y)
    const rent = i.rent * Math.pow(1 + pct(i.rentIncreasePct), y)
    const upkeep =
      (value * pct(i.taxPct + i.insurancePct + i.maintenancePct)) / 12
    const pmi = owed > i.price * 0.8 + 0.01 ? (loan * pct(PMI_RATE)) / 12 : 0
    const due = owed * (1 + loanRate)
    const paid = Math.min(payment, due)
    const own = paid + upkeep + pmi

    owed = Math.max(0, due - paid)
    buyerFund = buyerFund * (1 + r) + Math.max(0, rent - own)
    renterFund = renterFund * (1 + r) + Math.max(0, own - rent)

    if ((m + 1) % 12 === 0) {
      const year = y + 1
      const sale =
        i.price *
        Math.pow(1 + pct(i.appreciationPct), year) *
        (1 - pct(SELL_COST_PCT))
      rows.push({ year, buy: sale - owed + buyerFund, rent: renterFund })
    }
  }
  return rows
}

/** First year from which buying stays ahead for the rest of the run, or null. */
export function breakEvenYear(rows: RentBuyYear[]): number | null {
  let year: number | null = null
  for (const row of rows) {
    if (row.year === 0) continue
    if (row.buy >= row.rent) year ??= row.year
    else year = null
  }
  return year
}

// ------------------------------------------------------------ retirement

/** Same pre-tax pay set aside each year, taxed now (Roth) or later (Traditional). */
export function rothVersusTraditional(
  yearly: number,
  taxNowPct: number,
  taxLaterPct: number,
  years: number,
  returnPct: number
) {
  const r = pct(returnPct)
  // Deposits at the start of each year.
  const factor = r === 0 ? years : ((Math.pow(1 + r, years) - 1) / r) * (1 + r)
  const gross = yearly * factor
  const roth = gross * (1 - pct(taxNowPct))
  const taxLater = gross * pct(taxLaterPct)
  return {
    roth: {
      deposit: yearly * (1 - pct(taxNowPct)),
      balance: roth,
      taxLater: 0,
      keep: roth,
    },
    traditional: {
      deposit: yearly,
      balance: gross,
      taxLater,
      keep: gross - taxLater,
    },
  }
}

/** Real returns in the first two years of the "rough start" illustration. */
export const ROUGH_START = [-15, -10]

/**
 * Yearly balances in today's dollars. Spending comes out at the start of each
 * year, and what is left earns that year's return after inflation.
 */
export function drawDown(
  start: number,
  spendingPct: number,
  years: number,
  returnPct: number,
  opening: number[] = []
) {
  const spending = start * pct(spendingPct)
  const balances = [start]
  let left = start
  let ranOutIn: number | null = null
  for (let y = 0; y < years; y++) {
    if (left < spending - 0.005 && ranOutIn === null) ranOutIn = y + 1
    left = Math.max(0, left - spending) * (1 + pct(opening[y] ?? returnPct))
    balances.push(left)
  }
  return { balances, spending, ranOutIn }
}

// ----------------------------------------------------------------- taxes

export type FilingStatus = "single" | "joint" | "head"
export type TaxYear = "2026" | "2027"

const RATES = [10, 12, 22, 24, 32, 35, 37]

// Single, joint and standard deductions: IRS IR-2025-103 (2026), IR-2026-133 (2027).
// Head of household brackets: Tax Foundation tables citing Rev. Proc. 2025-32 and 2026-35.
const TAX_TABLES: Record<
  TaxYear,
  Record<FilingStatus, { deduction: number; tops: number[] }>
> = {
  "2026": {
    single: {
      deduction: 16_100,
      tops: [12_400, 50_400, 105_700, 201_775, 256_225, 640_600],
    },
    joint: {
      deduction: 32_200,
      tops: [24_800, 100_800, 211_400, 403_550, 512_450, 768_700],
    },
    head: {
      deduction: 24_150,
      tops: [17_700, 67_450, 105_700, 201_750, 256_200, 640_600],
    },
  },
  "2027": {
    single: {
      deduction: 16_600,
      tops: [12_800, 52_025, 109_125, 208_325, 264_550, 661_375],
    },
    joint: {
      deduction: 33_200,
      tops: [25_600, 104_050, 218_250, 416_650, 529_100, 793_650],
    },
    head: {
      deduction: 24_925,
      tops: [18_250, 69_650, 109_100, 208_300, 264_550, 661_350],
    },
  },
}

export function federalTax(
  income: number,
  status: FilingStatus,
  year: TaxYear
) {
  const { deduction, tops } = TAX_TABLES[year][status]
  const taxable = Math.max(0, income - deduction)
  const brackets = RATES.map((rate, i) => {
    const from = i === 0 ? 0 : tops[i - 1]
    const to = tops[i] ?? Infinity
    const amount = Math.max(0, Math.min(taxable, to) - from)
    return { rate, from, to, amount, tax: amount * pct(rate) }
  })
  const tax = brackets.reduce((sum, b) => sum + b.tax, 0)
  const top = brackets.filter((b) => b.amount > 0).pop()
  return {
    deduction,
    untaxed: Math.min(income, deduction),
    taxable,
    brackets,
    tax,
    effectivePct: income > 0 ? (tax / income) * 100 : 0,
    marginalPct: top?.rate ?? 0,
  }
}

// ---------------------------------------------------------------- saving

export type JobStability = "steady" | "typical" | "unpredictable"

/** Months of essential expenses to hold, by job and number of earners. */
export function emergencyMonths(job: JobStability, earners: "one" | "two") {
  const table = {
    steady: { one: 4, two: 3 },
    typical: { one: 6, two: 4 },
    unpredictable: { one: 9, two: 6 },
  }
  return table[job][earners]
}
