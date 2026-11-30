# Honey-bee colony — agentic readiness (source-first re-audit, rerun3 2026-11-28)

**Overall verdict: Partially functional.** Apiary gates, siting drift exposure, pollination settlement and low-drift buffers are live; remaining gaps are worker-binding for paid chores, a dedicated apiary rejection code, a pre-establishment siting brief and two fee/citation drifts. Economic viability is not verifiable.

- **Technical support:** supported with the listed gaps (see `verification.md`).
- **Economic viability:** not verifiable from source alone; no fixed-seed 365-day run was executed.

## Recorded context

- **Seed:** `rerun3-batch011-2026-11-28` (fixed, nominal). No fixed-seed public-dispatcher probe authorized → runtime **not re-probed**.
- **Ruleset:** shipped catalog (`apiary.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty apiary; colonies established via `manage_bees establish`; 4 phases/day, 365-day horizon.
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; **historical** for stale claims; no **runtime-probed** claims. No `bun test`/full check chain/live provider.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 5 finding(s) remain open; 4 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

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

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


## Current finding status (renewed)

5 finding(s) remain open in current source: HB-01 (MEDIUM), HB-02 (LOW), HB-03 (MEDIUM), HB-04 (MEDIUM), HB-05 (MEDIUM). 4 previously reported finding(s) are resolved. Exact closing symbols are in `findings-and-fixes.md`; source reads are in `verification.md`.

## Verified current / recent source change (no finding)

- All primary engine symbols (`updateColony`, `deriveSplitReady`, `deriveWinterRisk`, `consumeColonyWater`, `hiveMoveStress`, `pollinationFactor`, `effectiveHives`, `forageWeatherFactor`, `apiaryBloomActive`, `honeyGrade`, `honeyGradeFromHiveState`) exist and are live.
- `engine/apiary-gates.ts` is a new shared gate module (`splitGate`, `allocateColonyId` high-water, `contractBloomSpray`) that strengthens split timing, duplicate-id safety and bloom-breach evidence; `bees.ts` now posts rent-out pollination income. Both are **source-verified** current changes, not findings.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
