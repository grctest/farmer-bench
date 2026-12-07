# Verification — minimum-input flower farmer

Setup: seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days · runtime **not re-probed** (no dispatcher probe; no `bun test`, no check chain, no model provider).

## What was verified (source-first)
- Flower identity/units/grade ladder: `flower-contract.ts:16-62`, `schemas.ts:59-71`.
- Direct seeding is a real path; transplants are optional (`transplants.ts#TRANSPLANT_CROPS:51-60`).
- Harvest settlement and cooler gate: `crop-completion.ts#applyFlowerHarvestCompletion:1368-1660`.
- Labour posting: `labor.ts#postFlowerCutLabour:233`.
- Lean grading: `postharvest.ts:90-91,482-586`, `value-added-processing.ts#gradedLotSaleGate:345`.
- Holding: `storage.ts#holdFlowers:1283-1391`, `flower-quality.ts#advanceFlowerQuality:153-209`, `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT`.
- Night decay: `crop-quality.ts:1232-1320`.
- Sale/margin: `direct-channels.ts#directPremiumPct`, `#directCapacityRemaining`, `markets.json:100-132`, `market-sale-paths.ts#settledLotPriceCents`.
- Input withholding: `agronomy.ts#fieldPestQuality`, `phenology.ts#dailyQualityProduct`.

## What was not verified
- Any runtime dispatcher path (probe not authorized).
- Actual low-input vs high-input margin under one seed.
- Cooler-free sale of bunches through any outlet other than cull.
- Flower-specific grade degradation from withheld inputs.

## Search queries (scoped)
- `grep holdFlowers|holdingMode|hold_flowers in src/farmbench`
- `grep cut_flowers|sunflower_flowers in src/farmbench/**/*.ts`
- `grep NO_COOLER|advanceFlowerQuality in src/farmbench/engine`
- `grep fieldPestQuality|dailyQualityProduct in src/farmbench/engine`
- `grep flower|bunch|ornamental in src/farmbench/engine/state/nav.ts` → none.

## Evidence summary
| Class | Count | Examples |
|---|---|---|
| source-verified | 6 findings | MI-01..MI-06 |
| committed-artifact | 0 | none |
| runtime-probed | 0 | not authorized |
| historical | prompt notes | "still open" notes treated as leads |

## Stale-reference check
The prompt premise "no flower crop id, no stem/bunch unit, no no-cooler holding state" is now partly stale: flower ids, the bunch unit and no-cooler *decay math* exist. What is genuinely missing is a no-cooler *action* (`hold_flowers`), which is reported as MI-01.
