# Fish pond / aquaculture — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** The bounded enterprise is live end to end; the formerly-High water-adequacy gap is **fixed**, leaving labour-binding and residue/disease-model drift. Economic viability **not verifiable** (no dispatcher probe).

## Recorded context

- **Seed:** `batch025-rerun-2026-11-28` (fixed, nominal; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`provisional.ts` `fish-cents-per-lb`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; ponds built via `build_fish_pond`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; no `runtime-probed` claims. No `bun test`/`lat check`/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition | `stage-01-identity-acquisition.md` | Fully functional |
| 2 Siting/water | `stage-02-siting-water.md` | Mostly functional (FP-01 fixed) |
| 3 Feed/nutrition | `stage-03-feed-nutrition.md` | Mostly functional |
| 4 Season/weather | `stage-04-season-weather.md` | Mostly functional |
| 5 Health/mortality | `stage-05-health-mortality.md` | Mostly functional (FP-04) |
| 6 Lifecycle timing | `stage-06-lifecycle-timing.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (FP-02) |
| 8 Harvest/grading | `stage-08-harvest-grading.md` | Mostly functional |
| 9 Sell/grade/unsellable | `stage-09-sell-grade.md` | Mostly functional (FP-03) |
| 10 Byproducts | `stage-10-byproducts.md` | Mostly functional (FP-03) |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/repeatability | `stage-12-profit-repeatability.md` | Partially functional |

## Current findings (3)

FP-02 (Medium) pond care charges 500¢ but binds no worker; FP-03 (Low) brief symbol names / residue seam drift; FP-04 (Low) no named pond disease/treatment model.

## Now-fixed / resolved since prior audit

- **FP-01 (formerly High) — FIXED.** `pondWaterDeliveredL` (`animal-enterprises.ts:366-405`) no longer returns full demand for an absent water system: a default pond is now curtailed by live drought severity (`return demandL * (1 - droughtSeverity * 0.75)`, `:375-377`). `pondDroughtSeverity` (`:350-358`) reads `dailyWeather` (heat × dryness), so a hot/dry day produces a real shortage that reaches health and mortality (`advanceAquacultureNight`, `:491-529`). Evidence: **source-verified** current read; commit `d65e9624` (2026-11-28). Prior "unconditional adequacy" claim is **committed-artifact** only.

## Verified as current (no finding)

- Fish price is catalog-authoritative at 500¢/lb (`provisional.ts`, `animal-enterprises.ts:57/:73`); **no 180¢/lb path** exists in source — the prompt's High-finding condition is not triggered.
- Season 60–330, growth 120 d, 0.005 mortality, 1.5 lb/fingerling, A/B/C thresholds and 1.1/1.0/0.85 multipliers match the brief. Harvest requires an active work order (`createWorkOrder` starts `proposed`).

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
