# Laying hen (`layer`) — agentic readiness re-audit (current source, 2026-11-28)

**Overall verdict: Partially functional.** Technical support is broad and mostly live; economic viability is **not verifiable** from a source-only audit.

**Recorded context** — Seed: none pinned (no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**). Ruleset: shipped catalog/animals + calibration registry; no live model provider. Opening scenario: empty farm, 60-hen starter (prompt scenario convention, not a catalog field), coop with range, layer-ration, 21-day incubator; 4 ticks/day, 365-day horizon. Evidence: **source-verified** by direct reads; no `runtime-probed` claims. No `bun test`, `lat check` or check chain was run.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional (source) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Fully functional (source) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Fully functional (source) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Fully functional (source) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly (L-F1 HPAI) |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle-timing.md` | Fully functional (source) |
| 7 Daily chores | `stage-07-daily-management-chores.md` | Fully functional (source) |
| 8 Products/grading | `stage-08-products-quality-grading.md` | Mostly (L-F2, L-F5) |
| 9 Sell/cull/price | `stage-09-sell-cull-price-by-quality.md` | Fully functional (source) |
| 10 Manure | `stage-10-byproducts-manure.md` | Fully functional (source) |
| 11 Death/disease | `stage-11-death-disposal-disease-failure.md` | Mostly (L-F1) |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Technical only |

Current findings: `findings-and-fixes.md` (L-F1 High; L-F2/L-F3 Medium; L-F4/L-F5 Low). Method/limits: `verification.md`. Now-fixed items are listed at the end of `findings-and-fixes.md`.
