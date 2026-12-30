# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified`, `runtime-probed` (fixed seed `1`),
`doc-derived`. No live model provider was used.

## Prompt-cited source anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---:|
| `src/farmbench/engine/bees.ts#updateColony` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` | yes | yes | yes | 3 |
| `src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot` | yes | yes | yes | 8 |
| `src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentStandingHit` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard` | yes | yes | n/a (tool entry) | 7 |
| `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor` | yes | yes | yes | 19 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |

Additional symbols verified: `varroaGrowthFactor` (3), `varroaTreatmentGrowthFactor` (2),
`MITE_SEASONAL_GAIN` (2), `MITE_HEALTH_DEBIT_THRESHOLD` (5).

## Cited source files

- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/bees-mite-constants.ts` — present
- `src/farmbench/engine/operational-rule-helpers.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/tools/livestock/bees.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` / `.ts` — present (both include `get_bee_treatment_guard`, `mite_treatment_days`, `mite_post_treatment_withdrawal_days`)
- `src/farmbench/catalog/data/apiary/apiary.json` — present
- `src/farmbench/catalog/data/products/bee_supply.json` — present

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/environmental-systems.md` | yes |

## Runtime probe log (seed `1`, 1 colony)

| # | Probe | Result |
|---|---|---|
| 1 | Untreated season, 1460 ticks | mite 0.100 (d1) → 0.342 (d180) → 0.592 (d240) → 1.000 (d365); health 0 by d270; hive value 0; 1 survivor |
| 2 | Day-190 treat `0.200` | `OK`; knockdown 0.034; stays 0.034 through 42 d; ends 0.01664 |
| 3 | Day-150 harvest + non-forced treat | harvest leaves 0.424 kg; `LABEL_VIOLATION`; next-day harvest `INSUFFICIENT_INVENTORY` |
| 4 | Day-150 forced treat with 0.424 kg | `OK`; condemned 0.424 kg / 468c; standing hit 5; band `watch`; residue true; withdraw 56 d |
| 5 | Forced treat on empty hive | `OK`; standing hit 5 while guard predicted 0 |
| 6 | `get_bee_treatment_guard` | returns `condemns`, `inWithdrawal`, `honeySaleBlocked`, `standingHit` |
| 7 | `get_observation` day 240 | `apiary:mite:B-001` alert, `varroaSeasonFactor 0.632`, `predictedThresholdDay null` |
| 8 | `get_apiary_quality` day 240 | `varroaSeasonFactor 0.553`, `treatmentWindowOpen true`, `predictedThresholdDay null` |
| 9 | Harvest 13 lb honey at day 240 + `sell_product` | `TRACEABILITY_INCOMPLETE` (lot has no lineage) |
| 10 | `sample_lot` on honey lot + re-sell | `UNKNOWN_PROGRAMME`; sale still `TRACEABILITY_INCOMPLETE` |
| 11 | Sell after forced treatment | `HONEY_RESIDUE_VIOLATION` |
| 12 | Existing tests | `bun test tests/unit/engine/apiary-varroa-treatment.test.ts tests/unit/engine/bees-w7-environmental.test.ts` → 20 pass, 0 fail |

## Summary

- Prompt anchors checked: 10; missing: 0; zero-caller anchors: 0.
- `lat.md` references unresolved: 0.
- Runtime-probed defects: F-01, F-02, F-03, F-04, F-05, F-06, F-09.
- Source-only defects: F-07, F-08 (thresholds/alert logic readable directly in source).

## Implementation verification (2026-12-30)

All nine findings were implemented at the root cause and checked with targeted
tests only (no full suite, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/runner/apiary-tools.test.ts tests/unit/engine/apiary-varroa-treatment.test.ts` | 24 pass, 0 fail; 111 expect() calls |
| `bunx biome check --write <10 touched source/test files>` | 3 files reformatted, 0 errors; 4 pre-existing warnings |
| Runtime check at day 120 (`buildObservation` + `get_apiary_quality`) | Both readouts: `varroaSeasonFactor 0.418`, `predictedThresholdDay 214`, `treatmentWindowOpen false` |
| Runtime guard check with honey on hive | `condemns true`, `standingHit 5`, `farmWideResidueHoldOnForce true`, `residueRecoveryTool null` (no violation yet) |

New regression tests added:

- `tests/unit/runner/apiary-tools.test.ts` — harvest clears sub-pound residual
  so non-forced treatment succeeds; forced treatment on an empty hive charges
  no standing hit.
- `tests/unit/engine/apiary-varroa-treatment.test.ts` — cumulative knockdown
  tick adds no extra growth (`0.016`); `predictMiteThresholdDay` projects the
  gate day and returns null past the gate / at zero growth; mite alert onset
  scales with the warm-brood season.
- Existing harvest→sell test in `apiary-tools.test.ts` now passes without
  injecting an `origin`, proving F-01 lineage is stamped at harvest.

