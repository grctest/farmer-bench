# river bottom 80 — FarmBench individual-entity audit

Audit of the single `river_bottom_80` parcel (80 acres, soil class A, 520,000¢/acre, feature `flood_risk`) for prompt `prompts/plan-prompt/land-02-river-bottom-80.md`. Re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Recorded probe design (not executed)

- Seed: `1` (fixed audit selection; no run was executed).
- Ruleset: `realism_v1` (single realism mode; zones + 1 m grid enabled by `SPATIAL_DEFAULTS`).
- Opening scenario: default `buildStartingState` — the starting lease is `home_place_40`; `river_bottom_80` is **not** in the opening state and is acquirable only through `buy_land` or the day 250–265 `auction_river_bottom_rent` auction.
- Horizon: 365 crop days (4 phases/day, 1,460 ticks), year index 0; repeat checked in source against year indices 1–2.
- Evidence classes: every claim here is **source-verified** unless marked otherwise. No runtime probe, no `bun test`, no live provider was run.

## Verdict

- **Overall: Partially functional (source-derived).** The whole land loop for `river_bottom_80` is wired in source (catalog → purchase/lease → soil/history/zones/drainage → auctions → observation → sale/NAV). It is not *fully* functional because (a) a source defect (RB-01) drops the parcel's `flood_risk` features and setback state on acquisition, and (b) no runtime proof was produced.
- **Technical support: partial pass.** All named symbols resolve and most have live callers; RB-01 is a real medium defect and a few mechanical gaps remain (L-04 zone-history lag, L-06 invariant gap, L-01 private constants).
- **Economic result: not established.** Source arithmetic only; no fixed-seed run evidenced profit, and entity profitability is not inferred from the scripted reference.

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
