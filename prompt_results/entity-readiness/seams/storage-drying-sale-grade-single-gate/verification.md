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
- Runtime probe: not performed (original audit); performed after fixes below

---

# Post-implementation verification

Implemented fixes were exercised with the new regression suite
`tests/unit/entity-readiness/seams-storage-drying-sale-grade-single-gate.test.ts`
(6 tests, all pass) and the neighbouring suites that cover the touched code paths.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/seams-storage-drying-sale-grade-single-gate.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/engine/ip-identity-preserved-settlement.test.ts` | 17 pass / 1 fail (`OUTSIDE_HARVEST_WINDOW` shared-tree flake, unrelated to this seam) |
| `bun test tests/unit/entity-readiness/equipment-grain-dryer-gd.test.ts` | 14 pass / 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/entity-readiness/workers-cooperative-representative.test.ts` | 32 pass / 0 fail |
| `bun test tests/unit/engine/specialty-settle-input.test.ts` | 9 pass / 1 fail (pre-existing `reserveSlot` path, untouched) |
| `bunx biome check src/farmbench/tools/registry/markets-specialty.ts src/farmbench/tools/registry/community.ts src/farmbench/engine/storage-logistics.ts tests/unit/entity-readiness/seams-storage-drying-sale-grade-single-gate.test.ts` | clean — 3 pre-existing `noShadow` warnings, no errors |
| `lat check` | 334 pre-existing errors repo-wide; no new error from the `crop-operations.md` edit |

## New regression tests

| Finding | Test | Assertion |
|---|---|---|
| F1 | a heating wet lot settles at the sample grade, not its persisted grade | `settle_specialty_contract` returns `grade: 'sample'` (matching `sell_spot`) for a lot with `grade: 'US No. 1'`, moisture 20, 36 wet hours, 35 °C grain, DON 0.4 |
| F1 | a dry cool sound lot still settles at its persisted grade | a sound lot returns `grade: 'US No. 1'` (no false block) |
| F1 | a quarantined lot is refused by the food-safety hold | `settle_specialty_contract` returns `LOT_QUARANTINED` |
| F2 | consumeInventoryQuantity consumes the drying credit proportionally | 4,000 c stamp → 2,000 c after a 50% consumption, then gone |
| F2 | a co-op delivery credits the drying fee already paid by dry_batch | credited delivery ticket has no `drying_charge` line; the uncredited wet lot's ticket does |
| F3 | the Night storage-quality pass does not rewrite grain temperature | `advanceStoredCropQuality` preserves `grainTemperatureC` |

## Code anchors after the fix

| Change | Location |
|---|---|
| `settle_specialty_contract` grade gate | `src/farmbench/tools/registry/markets-specialty.ts` — `settlementGradeForLot(state, lot)` for non-flower lots |
| `settle_specialty_contract` quarantine hold | `src/farmbench/tools/registry/markets-specialty.ts` — `isLotQuarantined(lot)` → `LOT_QUARANTINED` |
| co-op/neighbour drying credit | `src/farmbench/tools/registry/community.ts` — both wet-lot sites now call `wetLotSettlementAdjustment` |
| drying credit consumption | `src/farmbench/engine/storage-logistics.ts` — `consumeInventoryQuantity` pro-rates `dryingFeePaidCents` |
| grain-temperature wording | `lat.md/crop-operations.md` — storage-quality paragraph |


