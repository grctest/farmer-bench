# Stage 5 - Harvest and storage

Goal: harvest -> grade/moisture/dockage -> store/dry/bin prep -> Night quality change; integer lot quantities, unit conversions, provenance, storage caps.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field`, `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest` | committed-artifact |
| Reachable | pass | harvest requires a mature stand and capacity; root storage requires a curing/storability record | committed-artifact |
| Executed | pass | `harvestToInventory` is the single lot-mint choke point; `applyHarvestCompletion` settles grade and moisture | committed-artifact |
| Effective | pass | `harvestGrade` checks moisture then test weight; `moistureDiscountCents` charges per point; drying conserves dry matter; `advanceStoredCropQuality` ages lots nightly | committed-artifact |
| Observable / recoverable | pass | harvest summary via `manage_harvest status`; holder-risk lots and bin alerts; `storageIntakeRuleReadout` projects the enforced intake rule | committed-artifact |
| Settled / durable | pass | `assertHarvestSummaryState` reconciles the bounded year recap; storage quality is one persisted lot record | committed-artifact |

## Trace

- Tools: `harvest_field`, `store_grain`, `manage_storage`, `store_root_crop`, `manage_harvest`.
- Owner symbols: `src/farmbench/engine/harvest.ts#harvestToInventory`, `#harvestGrade`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`.
- Night caller: storage quality/aging, co-stored risk stamps.
- Invariants: integer lot quantities, storage capacity, drying batch bounds.
- Ledger/NAV: drying fees, storage handling, inventory value.

## Findings

None confirmed. `MAX_DRYING_AIR_TEMP_C` and `publishedTestWeightBandForCrop` are current notes; no defect found in this pass.
