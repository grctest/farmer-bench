# Stage 7 — Profit (drought-heat-at-bloom farmer)

**Purpose.** Does a fixed-seed 365-day year reward hedging drought/heat and punish ignoring them, or are extreme regimes cosmetic?

## What works

A paired priced counterfactual is committed: `cropLens('drought-heat-at-bloom-farmer','growing crops yield',160,45,['irrigated','bloom-drought'])` (`lifecycle-drivers-environmental.ts:1040`). `committed-artifact`. The underlying mechanics (regime → weather → drought severity → nectar → honey/cash, and heat → yield factor/stand kill) are live, so the regimes are not cosmetic. The baseline `docs/reference/scripted-year-baseline.json` seeds 1–3 remain `profitable:false`, a benchmark-wide property.

## What is broken / missing

No new profit finding. The lens is a **priced proxy** (a seam-value patch), and F34-01 means the catastrophic heat-kill arm is not reachable through the seed-1 weather, so the published hedge delta does not correspond to a season an agent can actually lose through the public tool.

## How to fix

After F34-01 lands, drive the careful/control arms through `applyClimateRegime`/heat event exposure plus real hive placement and pollination contracts, rather than a patched crop-yield seam.
