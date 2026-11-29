# Swine herd — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Catalog, housing, four-part ration, thermal, growth, reproduction, chores, grading, sale gates, manure and settlement are live at source. The formerly-High reportable-disease gap (SW-01) is **resolved**. Six lower-severity gaps remain. Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** supported with the listed Medium/Low gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; herd acquired via `buy_livestock`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads of current `src/` and `lat.md`; **committed-artifact** only for dated prior audit output used in now-fixed comparisons; **historical** for stale prior claims; no **runtime-probed** claims. No `bun test`, full check chain, or live provider was run.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (SW-02) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (SW-04) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional (SW-06); SW-01 resolved |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional (SW-03, SW-05) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (SW-07) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (SW-07) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Fully functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Current findings (6)

SW-02 (Medium) `swine_finish` alias collapses nursery/sow roles; SW-03 (Low) brief's 115-day gestation is stale (engine/catalog 114); SW-04 (Medium) no pre-purchase manure-setback siting brief; SW-05 (Medium) 7 kg wean figure is a curve weight, minimum gate is 2.45 kg; SW-06 (Medium) no dedicated bought-in quarantine tool with a deadline; SW-07 (Low) ventilation chore and price literals are doc drift.

## Now-fixed / resolved since prior audit

- **SW-01 (formerly High) — RESOLVED.** ASF/PRRS reportable standstill and 30-day trace-back are now live: `src/farmbench/engine/livestock-reportable.ts` defines `SWINE_REPORTABLE_PATHOGENS=['asf','prrs']`, `REPORTABLE_STANDSTILL_DAYS=30`, `standstillRadiusMiles`, and `orderStandstill`; `calibrated-livestock.ts#asfSwine` publishes `standstillMiles:3`, `traceBackLockDays:30`; `tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup` exposes `manage_livestock action:report_disease` (alias `reportable_disease`) gated to a seeded outbreak/evidence; `livestock-sale-gate.ts#livestockSaleGate` returns `STANDSTILL_BLOCK` from persisted state. Prior "no reportable path" claim is **historical/committed-artifact**. Evidence: **source-verified**.
- Catalog and engine both use **114-day** gestation; the "115-day drift" was a stale brief claim, not an engine defect.
- `advanceReproduction` (`livestock-growth.ts`) has **no live callers**; the live Night authority is `advanced-reproduction.ts#advanceReproductionNight`. Attribution corrected.
- `cullClassForHerd` (`livestock-cohorts.ts#cullClassForHerd`) includes an aged-sow branch from persisted age and the 900-day lifespan.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
