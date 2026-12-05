# 01 · Orientation — four report days and the phase clock before any sale

**Verdict: PASS** `[source-verified]`

- `manage_markets action=calendar` (phase `M/A/E`) returns the published
  `MARKET_REPORTS` array plus current alert ids, state unchanged
  (`src/farmbench/tools/registry/market-rhythm.ts:46-54`); registered in
  `TOOL_REGISTRY` via `marketRhythmToolEntries` (`tools/registry.ts:81,137`).
- `get_observation` alerts include `marketRhythmAlerts(state)` — reports due
  within 7 days, only when rhythm is enabled
  (`engine/observe-views.ts:3412`; `engine/market-rhythm.ts:170-192`). Silent
  when the seam is absent — which in a raw run is the default (stage 02/F-02).
- The observation also carries a `marketRhythm` slice (enabled flag +
  applied-report count) — but it is bundled into the forecast-advisory label
  (`settlementInput: false`, `engine/observe.ts:3146-3158`). That label describes
  the *forecast* fields in the same object; an agent skimming labels could
  misread report state as advisory-only. It is not: applied steps move
  `pricesCents` (stage 05).
- The phase clock is in every observation (`clock` in `buildObservation`,
  `engine/observe.ts:2969`); `get_market_prices` exposes `lastClose` so the agent
  can tell pre-/post-step closes apart.

Gap (LOW, F-06): neither surface publishes "next report: id, day, crops, band,
already applied this year" as structured data — the agent must join the calendar
tool output with `appliedReports` itself (the calendar action does not return
`appliedReports` at all, `market-rhythm.ts:50-53`).
