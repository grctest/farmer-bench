# Honey-bee colony — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Colony dynamics, pollination seams, quality grading and settlement are live at source, including newly verified rent-out pollination income and split-id high-water guards. Five gaps remain (labour binding, generic-code rejection, siting brief, citation drift, two fee authorities). Economic viability **not verifiable** (no dispatcher probe authorized).

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`apiary.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty apiary; colonies established via `manage_bees establish`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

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

## Verified current / recent source change (no finding)

- All primary engine symbols (`updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `apiaryBloomActive`, `honeyGrade`, `honeyGradeFromHiveState`) exist and are live.
- `engine/apiary-gates.ts` is a new shared gate module (`splitGate`, `allocateColonyId` high-water, `contractBloomSpray`) that strengthens split timing, duplicate-id safety and bloom-breach evidence; `bees.ts` now posts rent-out pollination income. Both are **source-verified** current changes, not findings.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
