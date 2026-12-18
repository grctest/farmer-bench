# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The collector reads the same layer herd state and inventory seams as the manual `perform_species_chore chore=collect_eggs` path. |
| Reachable | PASS | Any layer herd with head > 0 is in scope when the collector is unlinked; a linked herd narrows it. |
| Executed | PASS | The Night effect mutates herd units and inventory; the control Night with no asset/rule/power/infrastructure is a strict no-op in source. |
| Effective | PARTIAL | The persisted delta is consumed by the sale, cold-chain and herd reads, but a collector with no layer herd (or a linked herd that is gone) is a silent no-op with no diagnostic. |
| Observable and recoverable | PARTIAL | Unpowered/worn paths warn; the "no herd" path does not, and there is no reassignment verb (`automationAssetReassignment: false`). |
| Settled and durable | PASS | Inventory lot, herd units and ledger persist; a failed collector leaves the eggs in the herd pool for the manual chore. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | Night effect plus downstream reads `get_inventory`, `sell_product` (`product: 'eggs'`), `get_species_status`, `dispose_contaminated_eggs`. |
| Registration/availability | `applyAutomationEffect` case `egg_collector`; manual counterpart `perform_species_chore` (species-husbandry group, order 94.7) with `collect_eggs`. |
| Handler | `automation-effects.ts#autoEggCollection`; manual `engine/species-husbandry.ts#performSpeciesChore` -> `collect_eggs` branch. |
| Engine mutation | Collector: `productUnits -= take`, floor-egg clear, egg lot appended, ledger posted. Manual: whole-dozen draw capped by `layingHead × 0.08`, requires an active laying batch and `checkLivestockSaleAllowed`, charges the 700c chore cost, stamps `lastEggCollect*`. |
| Scheduler/Night caller | Scheduler Night slot for the collector; interactive phase for the chore. |
| Persisted state/invariants | Same herd/inventory seams; the collector leaves `productUnitsByProductId.eggs` untouched while the chore updates it (latent because the live accrual does not write that bucket). |
| Observation | `AUTOMATION_EGGS_COLLECTED` notice, `get_inventory`, herd detail, `FLOOR_EGG_DEGRADED` notice from the species Night pass when uncollected eggs degrade (names `perform_species_chore chore=collect_eggs`), `projectAutomationView.lastRun`. |
| Ledger/NAV settlement | Collector posts `inventory`/`livestock_sales`; manual chore posts only the 700c chore expense (`labor` debit / `cash` credit in `performSpeciesChore`). Both lots carry the same catalog-based value and the same inventory NAV. |
| Exact source symbol | `src/farmbench/engine/automation-effects.ts#autoEggCollection`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `#floorEggNightPatch`, `#advanceSpeciesChoresNight`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- **Control Night.** With no automation rules, no automation assets, no power seam, no infrastructure assets, no drainage fields and no waste seam, every preamble of `runNightAutomations` returns the input: `advanceInfrastructureNight` has nothing to roll, `advanceDrainageNight` returns when no field carries drainage, `advanceWasteInspectionNight` returns without waste state, both maintenance workers return for an empty asset list, the rule and asset loops are empty, `advanceProtectedNight` is skipped, and `advancePowerNight` returns `applyPowerAvailabilityBucket(state)` which is the same state with no power seam. The Night is a strict no-op (same reference for the power step; the returned object is the input).
- **Downstream read of the delta.** `sell_product` consumes the AUTO-EGG lot (unit `egg`, 12 units per price unit), applies shell/housing/welfare/certification multipliers, and posts the settlement; the egg cold-chain pass ages the same lot by its `storageQuality`; `get_inventory` lists it. The herd's `productUnits` reduction is consumed by the next day's accrual and by the floor-egg pass.
- **Not silently unserved.** An unpowered collector leaves `productUnits` intact (the effect never runs) and the floor-egg pass continues to age the pool, emitting `FLOOR_EGG_DEGRADED` with the manual chore as the enabling action once losses begin. The `POWER_UNAVAILABLE` notice names the power tools. A worn-out collector is alerted with `service_automation`.
- **Silent case.** If there is no layer herd, or the collector's `linkedId` points at a herd that was sold, `autoEggCollection` returns `{ state, notes: [] }`; the execution log records `applied: false` with a generic `asset_executed:egg_collector` reason, no notice is emitted, and the asset cannot be re-linked (no reassignment seam; only `sell_automation`). The agent is not told why nothing happened (EC-F4).
- **Capacity side.** `automationLabourHoursForState` credits 1.25 h/day and charges 0.5 h/day for every installed asset regardless of rule binding or condition, so the 0.75 h/day net reach `overheadReserveHoursForState` even when the collector never executes (EC-F3).

## Findings

- [EC-F4 (Medium)](findings-and-fixes.md#ec-f4).
- [EC-F3 (Medium)](findings-and-fixes.md#ec-f3).
- [EC-F9 (Low)](findings-and-fixes.md#ec-f9).

Back to the [pack index](README.md).
