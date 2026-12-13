/** One meaning per color: money you put in, what you gain, what it costs. */
export type Tone = "in" | "gain" | "cost" | "quiet"

export const toneColor: Record<Tone, string> = {
  in: "var(--viz-in)",
  gain: "var(--viz-gain)",
  cost: "var(--viz-cost)",
  quiet: "var(--viz-quiet)",
}

/** Space the time chart keeps for its axis labels. */
export const CHART_LEFT = 48
export const CHART_RIGHT = 10

/** Matching insets for anything drawn under the plot. */
export const plotInset = { paddingLeft: CHART_LEFT, paddingRight: CHART_RIGHT }
