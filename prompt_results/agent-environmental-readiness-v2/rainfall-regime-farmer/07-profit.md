# Stage 7 — Profit

**Question.** Does a fixed-seed 365-day year make the calibrated rainfall regime
consequential, or is the forecast cosmetic?

**Evidence.** Source-verified static reasoning; runtime behavior was NOT
re-probed (no fixed-seed dispatcher probe, no season simulation).

## Intended design

`README.md#Scoring` says a run is scored on NAV at year end with holding and
forced-liquidation bases. `lat.md/design-decisions.md#Determinism first` keyed
draws mean the same seed reproduces the same rain and therefore the same water
outcome. `lat.md/tool-catalog.md#Info, compliance, and systems` registers
`get_profit_levers` (`tools/registry/profit-levers.ts`), a read-only list of
revenue/cost levers, and `get_nav_breakdown`.

## What works (source-verified)

- The regime is consequential in the engine: realized precipitation moves soil
  water, trafficability, tile drainage, ET-deficit yield factors and harvest
  settlement (stage 5/6). A fixed seed fixes that chain, so rainfall *does*
  affect NAV through the graded lot and the books — it is not cosmetic in
  settlement.
- `scoring.ts#scoreFarmRun` publishes both NAV bases; `get_nav_breakdown`
  reconciles them through `computeDetailedNav`/`reconcileNavBreakdown`.

## What is broken or missing for the agent

1. **The profit lens is a generic soil proxy.** The only environment-linked NAV
   bucket, `scoring.ts#environmentalQualityBreakdown` (569–627), computes
   `soilQualityCents` from N/P/K sufficiency ratios, compaction, deep compaction
   and stone load — there is **no precipitation, soil-water or regime term**.
   `tools/registry/profit-levers.ts#get_profit_levers` returns
   `fullOpportunityReport` and a catalog-derived `advisoryBand` labelled
   `settlementAuthority: false`; neither reports rain-driven profit. An agent
   cannot see that a wet/dry regime paid or cost it money. → Finding **H5**.
2. **The planning signal is split.** The tool an agent would use to plan is
   regime-blind (H1), has no season horizon (H3) and no band/streak (H4), while
   the regime-aware observation is a bounded 3-day outlook. The forecast can be
   "cosmetic" for *planning* even though rain is live in settlement.
3. **The anchor baseline the agent compares against is biased** (H2), so even a
   correct post-hoc reading of "did rain beat the anchor?" starts from a
   154 mm structural deficit.

## Fix

- Add a `waterRegimeProfit` block to `get_nav_breakdown` / `get_profit_levers`
  that reports realized seasonal precipitation vs the (corrected) anchor, the
  resulting `etDeficitYieldFactor` range and the harvested-lot revenue delta,
  sourced from `harvest-summary.ts` and `yield.ts` helpers — explicitly
  advisory if it cannot reconcile to cash.
- Close H1/H2/H3/H4 first; then re-run a fixed-seed season *by the operator* to
  confirm that a regime-driven strategy beats a neutral baseline before
  claiming profitability. This audit does not claim to have measured profit.
