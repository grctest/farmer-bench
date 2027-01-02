# river bottom 80 — FarmBench individual-entity audit

Audit of the single `river_bottom_80` parcel (80 acres, soil class A, 520,000¢/acre, feature `flood_risk`) for prompt `prompts/plan-prompt/land-02-river-bottom-80.md`. Re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Recorded probe design (not executed)

- Seed: `1` (fixed audit selection; no run was executed).
- Ruleset: `realism_v1` (single realism mode; zones + 1 m grid enabled by `SPATIAL_DEFAULTS`).
- Opening scenario: default `buildStartingState` — the starting lease is `home_place_40`; `river_bottom_80` is **not** in the opening state and is acquirable only through `buy_land` or the day 250–265 `auction_river_bottom_rent` auction.
- Horizon: 365 crop days (4 phases/day, 1,460 ticks), year index 0; repeat checked in source against year indices 1–2.
- Evidence classes: every claim here is **source-verified** unless marked otherwise. No runtime probe, no `bun test`, no live provider was run.

## Verdict

*Updated 2026-01-02 after implementation: every finding in this report is now enforced and covered
by a targeted regression test. The original source-derived audit evidence above is kept intact.*

- **Overall: Fully functional for the audited land loop (implemented and verified).** The whole
  `river_bottom_80` loop (catalog → purchase/lease → soil/history/zones/drainage → auctions →
  observation → sale/NAV) is wired, and RB-01 is fixed: an acquired or auction-won field now
  carries `parcelFeatures` and the schema-implied setbacks (`flood_risk` → `distanceToWaterM: 8`).
- **Technical support: pass.** RB-01, L-01, L-03, L-04, L-06 and L-07 are implemented and verified
  by `tests/unit/entity-readiness/land-river-bottom-80.test.ts` (12 tests); L-05 is confirmed
  advisory-only by design. The invariant hub rejects a tampered catalog feature or an out-of-range
  setback.
- **Economic result: not established by a fixed-seed run.** The per-parcel P&L reconciliation the
  prompt asked for now exists (`sell_land.parcelProfitReconciliation`: price + closing = basis,
  sale proceeds net of closing, gain/loss matching `parcelCapitalGainSignedCents`), verified by a
  buy→sell test; a 365-day profitability claim is still not made, as no run was executed.

## Report contents

- [verification.md](verification.md) — symbol/registry/lat.md verification evidence
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Status caveat

Runtime behaviour was **not re-probed**. Source-derived arithmetic can prove an impossibility (e.g. a window outside the horizon) but cannot prove that a dispatcher path succeeds. `prior/` and `probes/` were neither present nor touched.

## Status caveat (updated 2026-01-02)

The post-implementation pass did run targeted runtime probes: the dispatcher-level tests in
`tests/unit/entity-readiness/land-river-bottom-80.test.ts` buy, rent-auction, sell and inspect
`river_bottom_80` through `invokeTool`. No full fixed-seed 365-day run was executed, so the
economic verdict remains unproven (see [verification.md](verification.md) for the exact commands).
