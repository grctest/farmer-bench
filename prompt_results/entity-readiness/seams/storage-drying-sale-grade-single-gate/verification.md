# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Audit lens

- Seed `seam05-audit-20261229` (fixed audit label; no dispatcher run)
- Ruleset `standard`
- Opening scenario: wet corn lot in a bushel bin, no owned dryer
- Horizon: 1 year / 4 phases per day / 1,460 ticks

All claims below are **source-verified**; no `runtime-probed` claim is made.

## Core seam anchors (all resolve, all have live callers)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/drying.ts#dryGrainLot` | yes | yes | yes | 12 | `tools/registry/storage.ts` (`dryBatch`), `automation-effects.ts` |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | 15 | `markets.ts`, `logistics.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts` |
| `src/farmbench/engine/storage-logistics.ts#binMixingDecision` | yes | yes | yes | 6 | `tools/registry/storage.ts` (`enter_bin`, `move`) |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 | `engine/agronomy.ts:2401` (Night only) |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 | `tools/registry/logistics.ts` (`settle_elevator`) |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 | runner, operator, tools |
| `src/farmbench/engine/lender.ts#recordWarehouseReceipt` | yes | yes | yes | 3 | warehouse receipt seam |
| `src/farmbench/engine/lender.ts#warehouseReceiptKey` | yes | yes | yes | 5 | warehouse receipt seam |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | yes | 3 | `harvestGradeForCrop`, `settlementGradeCapForLot` |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes | yes | 2 | produce grading |

## Supporting anchors for this seam (source-verified)

| Anchor | Occurrences | Role |
|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` | 9 | shrink/drying fee + prepaid credit (F2) |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | 32 | lot quality dock at every outlet |
| `src/farmbench/tools/settlement-guard.ts#lotSettlementGuard` | 17 | shared outlet guard |
| `src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock` | 10 | quarantine/assay hold skipped by F1 |
| `src/farmbench/engine/elevator.ts#binGradeAfterMixing` | 4 | bin-spread grade downgrade |

## Tool exposure (source-verified)

| Tool | File | Schema/action surface |
|---|---|---|
| `manage_storage` | `tools/registry/storage.ts:2593` | actions: estimate, prep_bin, enter_bin, dry, dry_batch, aerate, move, set_drying_temp, refuel_dryer, hold_flowers, protect_clamp, bait, bin_prep_status, clean_bin, assign_bin_observer |
| `get_storage_status` | `tools/registry/observability.ts:247` | read-only per-lot risk |
| `sell_spot` | `tools/registry/markets-tool-sell-spot.ts:123` | spot sale with elevator path |
| `settle_elevator` | `tools/registry/logistics.ts:1486` | elevator settlement ticket |
| `sell_direct` | `tools/registry/market-channels.ts:499` | direct channel |
| `settle_specialty_contract` | `tools/registry/markets-specialty.ts:828` | specialty contract (F1) |

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/crop-operations.md` (storage quality authority) | yes |

## Defect confirmation re-check

| Defect | Source confirmation |
|---|---|
| F1 `settle_specialty_contract` bypasses `effectiveGradeForLot` | `markets-specialty.ts:1381-1388` builds grade from `lot.grade`; no `effectiveGradeForLot` call in the file; `lotSettlementGuard({..., foodSafety:false})` at `markets-specialty.ts:986` |
| F1 hold bypass | `lotFoodSafetyBlock` (`livestock-sale-gate.ts:175`) is not called in `markets-specialty.ts` |
| F2 outlet-local credit | `dryingFeePaidCents` read only in `logistics.ts:1781`, `markets-tool-sell-spot.ts:548`, `drying.ts:897`; not in `community.ts` |
| F2 unconsumed credit | `consumeInventoryQuantity` (`storage-logistics.ts:1063-1079`) does not clear `dryingFeePaidCents` |
| F3 night temperature | `advanceStoredCropQuality` (`crop-quality.ts:1319`) never writes `grainTemperatureC` |

## Summary

- Core anchors checked: 10 — missing 0, zero-caller 0, unexported 0
- Supporting anchors checked: 5 — all present
- Tools exposed with complete schemas: 6
- `lat.md` references checked: 8 — unresolved 0
- Runtime probe: not performed

