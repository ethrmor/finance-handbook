export const dailyTips = [
  "Compound interest is your best friend — start investing early, even small amounts.",
  "Aim to save 3-6 months of living expenses for your emergency fund.",
  "Check your credit report for free at AnnualCreditReport.com once a year.",
  "Pay yourself first: automate transfers to savings right after payday.",
  "High-yield savings accounts can earn 10x+ more than traditional savings.",
  "The 50/30/20 rule: 50% needs, 30% wants, 20% savings/debt.",
  "Employer 401(k) match is free money — always contribute enough to get it.",
  "Avoid lifestyle creep: increase savings rate when you get a raise.",
  "Keep an eye on subscription services — cancel ones you don't use.",
  "Review your insurance coverage annually to ensure you're not overpaying.",
]

// Counts whole days from the local calendar date, so the tip changes at local
// midnight and isn't thrown off by daylight saving time.
// The inline script in layouts/main.astro repeats this; keep them in sync.
export function getDailyTip(now = new Date()) {
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  return dailyTips[day % dailyTips.length]
}
