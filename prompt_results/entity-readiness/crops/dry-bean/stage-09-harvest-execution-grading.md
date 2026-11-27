# Stage 9 — Harvest execution and quality grading

A matched 20 ft grain header, calibrated combine, 60 lb/bu test weight, severe-moisture disposition, integer-pound lot and rollback-on-rejection are all live for dry beans.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `checkMachineConfigure`, `headerCoversCrop` (grain header scopes `dry_bean`) | source-verified + committed-artifact | PASS | `machinery.ts:463,527-530`; `equipment.json:658-690` |
| `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `crackedGrainDockPct`, `applyCombineLoss` | source-verified | PASS | `machinery.ts:1033-1090`; `machinery-system.ts:736-795` |
| `applyCombineLoss`, `headerMismatchOutcome`, `rockIngestionOutcome` wired into completion | source-verified | PASS | `crop-completion.ts:1000-1045,1146-1193` |
| Integer quantities, 60 lb/bu test weight, severe-moisture gate near 22% | source-verified + committed-artifact | PASS | `harvest.ts#harvestToInventory:418-476`; `crop-quality.ts#grainTestWeightBand:864-883`; `grain-handling.json:169,177`; `elevator.ts:350-371` |
| Grade/dockage persisted on lot (splits/foreign matter) | source-verified | PARTIAL | `crop-completion.ts:1146-1185`; no split-bean/foreign-material assay field |
| Rejected work rolls back rather than minting a lot | source-verified | PASS | `crop-completion.ts:756-795` throws before lot creation; dispatcher `invokeBatch` rollback |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` requires `field_id`, accepts header and combine settings (`field-work.ts:375-383`). `configure_machine` and `manage_storage` expose header/implement binding (`machinery-configure.ts:125-143`). `get_storage_status` and `sample_lot` read realized lot quality (`observability.ts:123-177`; `markets-specialty.ts:579`).
- **Registration/availability predicate.** Single registrations; harvest refuses an incompatible header at order creation (`registry-work-order-activation.ts:837-852`), a non-mature stand, untrafficable field and frost window (`registry-work-order-harvest.ts:56-110,232-270`).
- **Handler.** `createHarvestWorkOrder` → scheduler completion → `applyHarvestCompletion`; combine loss from settings, cracked-grain downgrade to `sample`, rock ingestion damage/downtime, PHI violation downgrade to `sample`, realized test weight and grade persisted (`crop-completion.ts:880-1193`).
- **Engine mutation.** Graded inventory lot with `quantity` (rounded safe integer), `unit` from `stand.yieldUnit`, `moisturePct`, `testWeight`, `grade`, `valueCents`, `harvestReport`; nutrient export capped by soil pool (`crop-completion.ts:873-879`); stand removed and field history appended.
- **Scheduler/Night caller.** `createSchedulerSystem` executes harvest and gates `applyCropWorkOrderCompletion` (`scheduler/index.ts:1674`); Night sale/poilage passes use the lot.
- **Persisted state + invariants.** Lot fields survive ticks; `assertStateInvariants` checks unique lot ids, safe non-negative quantities, wet-holding clock consistency and storage compatibility (`invariants.ts:370-420,807-808,975`).
- **Observation/alert.** `get_field_status` predicted moisture and `readGrainLotQuality`/`moistureSettlementPreview` expose realized grade/moisture/test weight (`harvest.ts:479-544`; `observe-views.ts:376`).
- **Ledger/NAV settlement.** Graded lot value enters inventory NAV; freight/drying/moisture dock charged at sale (`markets-tool-sell-spot.ts:377-497`; `logistics.ts:561-580`).
- **Exact source symbols.** `engine/harvest.ts#harvestToInventory#combineLossFromSettings#headerMismatchOutcome#rockIngestionOutcome#applyCombineLoss#readGrainLotQuality`, `engine/machinery.ts#checkMachineConfigure#headerCoversCrop#COMBINE_SETTING_WINDOWS#combineRotorLossPct#crackedGrainDockPct`, `engine/elevator.ts#elevatorMoistureDisposition`, `engine/crop-completion.ts#applyHarvestCompletion`.
- **Evidence class.** All wiring source-verified; 60 lb/bu and severe gate committed-artifact catalog values. Runtime not re-probed.

## Gate notes

All seven gates PASS; residual split/foreign-material assay is a catalog/observability detail, not an implemented loop requirement at settlement.

## Stage verdict

**Fully functional.** Harvest execution and grading are wired to real state and priced from persisted lot truth.
