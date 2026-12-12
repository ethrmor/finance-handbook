const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const cents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
})

/** $1,234. Rounds first so tiny negatives never show as "-$0". */
export function money(n: number) {
  return dollars.format(Math.round(n) || 0)
}

/** For projections: three meaningful digits, so $388,897 reads $389,000. */
export function moneyAbout(n: number) {
  if (Math.abs(n) < 10_000) return money(n)
  return money(Number(n.toPrecision(3)))
}

export function moneyExact(n: number) {
  return cents.format(n)
}

/** Axis labels: $0, $500, $20K, $1.5M. */
export function moneyShort(n: number) {
  const abs = Math.abs(n)
  const sign = n < 0 ? "-" : ""
  const trim = (v: number) => String(+v.toFixed(2))
  if (abs >= 1_000_000) return `${sign}$${trim(abs / 1_000_000)}M`
  if (abs >= 1_000) return `${sign}$${trim(abs / 1_000)}K`
  return `${sign}$${trim(abs)}`
}

export function percent(n: number, digits = 0) {
  return `${n.toFixed(digits)}%`
}

export function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

/** 43 -> "3 years, 7 months" */
export function duration(months: number) {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return plural(m, "month")
  if (m === 0) return plural(y, "year")
  return `${plural(y, "year")}, ${plural(m, "month")}`
}
