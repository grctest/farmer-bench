# Honey-bee colony — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** Colony simulation, pollination seams and quality grading are live; labour binding and a few doc/code-drift gaps remain. Economic viability **not verifiable** (no dispatcher probe).

## Recorded context

- **Seed:** `batch025-rerun-2026-11-28` (fixed, nominal; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`apiary.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty apiary; colonies established via `manage_bees establish`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; no `runtime-probed` claims. No `bun test`/`lat check`/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/acquisition | `stage-01-identity-acquisition.md` | Mostly functional (HB-03) |
| 2 Apiary siting | `stage-02-apiary-siting.md` | Mostly functional (HB-04) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/foraging | `stage-04-weather-foraging.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Mostly functional |
| 6 Lifecycle/timing | `stage-06-lifecycle-timing.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (HB-01) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (HB-05) |
| 9 Pollination contracts | `stage-09-pollination-contracts.md` | Mostly functional |
| 10 Harvest/sell/cull | `stage-10-harvest-sell-cull.md` | Mostly functional (HB-01, HB-03) |
| 11 Byproducts/hive value | `stage-11-byproducts-hive-value.md` | Mostly functional |
| 12 Death/disposal | `stage-12-death-disposal.md` | Mostly functional |
| 13 Profit/invariants/repeat | `stage-13-profit-repeatability.md` | Partially functional |

## Current findings (5)

HB-01 (Medium) bee chores charge labour but bind no qualified worker; HB-02 (Low) `assertApiaryContracts` citation drift; HB-03 (Medium) `buy_livestock` bee rejection uses a generic code; HB-04 (Medium) no pre-establishment siting brief; HB-05 (Medium) two pollination fee authorities.

## Verified as current (no finding)

- All primary engine symbols (`updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `apiaryBloomActive`, `honeyGrade`, `honeyGradeFromHiveState`) exist and are live.
- Sensitivities, treatment/withdrawal/requeen clocks and grade multipliers match the brief at source.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
