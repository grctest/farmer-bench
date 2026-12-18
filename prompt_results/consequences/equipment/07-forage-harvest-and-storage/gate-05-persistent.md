# Gate 5 - Persistent

**Gate question:** do wear, lot moisture/grade, combustion/rot loss, cover failure, weed escape and feed debt survive documented boundaries?

**Verdict: Supported.**

Run identity: seed 1, ruleset `realism_v1`, standard opening, observability full, perturbation baseline, difficulty standard, stance pragmatist, 365 days; 730-day multi-season check. Runtime not re-probed.

## Consequence record

| Persisted fact | Public tool/action + schema | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state | Observation/alert | Recovery | Buyer/disposal gate | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Machine condition/hours/calibration | `get_machinery_status`, `repair_machine`, `calibrate_equipment` | Machine owned | Machinery tools | Condition, `engineHours`, `calibrationDays`, `lastServiceEngineHours`, `repairResumeWorkOrderIds` | Machinery tick | Machine records | Status + notices | Repair/service/calibrate | Resale | NAV resale; repair ledger | `machinery-system.ts`; `machinery.ts#withRecomputedResale` | source-verified |
| Forage lot moisture/quality/risk | `manage_forage status`, `sell_forage` | Lot live | Forage engine/tool | `moisturePct`, `qualityPct`, `combustionRiskPct`, `foragePriceFactor`, `testedRfv`, `storageId` | Labor Night pass | `forage.lots[]` | Status lots | Sell/test | Sale quote | Lot value in NAV | `forage.ts#ForageLotRecord` | source-verified |
| Rot and combustion loss | Night | Lot live | `advanceForageNight` | `quantityKg` reduced; inventory reduced; combustion ledger posted | Labor Night pass | Lot kg, inventory, ledger | Combustion notice | Sell | Sale gate | Loss posting only for combustion | `forage.ts:795-906` | source-verified |
| Storage stamps | `manage_storage` | Lot stored | Storage tool/Night | `storageQuality.storedYearIndex/Day`, `storageLossPct`, aeration metadata, `storageStructureId` | Market Night pass | Inventory row | `get_storage_status` | Move/dry/aerate | Sale grade | Lot value | `crop-quality.ts#advanceStoredCropQuality`; `storage-logistics.ts#withAerationMetadata` | source-verified |
| Cover failure / weed legacy | `terminate_crop`, `get_field_status` | Field | Crop completion | `weedSeedbank` only reduced on termination; cover stand persists until terminated; intercrop N/residue amendments persist across years | Agronomy/Night | Field soil/seedbank/cropStand/intercrop | Field status weeds | Re-terminate | None | Soil value only | `crop-operations.ts:1511-1521`; `lat.md/crops.md` intercropping | source-verified + committed-artifact |
| Feed debt / emergency purchase | `manage_forage budget` | Budget set | `applyForageBudgetClosure` | Inventory lots and notice keyed by crop year; ledger inventory/cash | Labor Night pass | Inventory, notice, ledger | Shortfall notice | Buy/sell | None | NAV neutral-ish, cash down | `forage.ts:692-770` | source-verified |
| Work-order debt/repair | `get_work_orders`, `repair_machine` | Paused/out of service | Scheduler/machinery | `pausedReason`, `pausedDay/YearIndex`, resume conditions, `readyTick`, `repairResumeWorkOrderIds` | Scheduler/machinery | Orders + machines | Alerts naming recovery tools | Resume/repair/cancel | None | Repair ledger | `scheduler/carry-over.ts`; `machinery-system.ts:1049-1121` | source-verified |

## Year-boundary assertions (day 365 -> year 1 day 1)

- `src/farmbench/engine/clock.ts#advancePhase` only increments the clock (`yearIndex+1, day:1, phase:'morning'`); it resets no farm state. **source-verified**
- Forage seam, windrows, lots, tests and budget are not cleared: no year-boundary writer touches `extendedSystems.forage` (no forage reference in `src/farmbench/season/**`). **source-verified**
- Machine wear, engine hours, calibration stamps and repair records persist on `machinery.machines`. **source-verified**
- Windrow `cutYearIndex` comparisons naturally allow a new cut in the new year while the old windrow, if any, persists until baled. **source-verified**
- Resolved lab tests are pruned by design after their RFV lands; baled windrows retire on a later cut; depleted lots are pruned - all with monotonic sequences so ids are never reused (`lotSequence`, `testSequence`). **source-verified**
- Cover stands and `weedSeedbank` persist until a paid termination; a 730-day run keeps the legacy into the second crop year. **source-verified**

## Per-asset decisions

- **Baler:** condition, calibration and lot damage persist across the year boundary.
- **Forage cutter:** condition, calibration stamp and the field's `lastForageCutYearIndex` persist (the latter is compared per year, so it does not reset but does not block next year's cut).
- **Roller:** condition and field roll stamps persist.
- **Mulcher:** condition, calibration stamp and residue/compaction persist.

## Notes

No silent reset was found. The only "loss" of records is documented pruning of terminal records, guarded by monotonic sequences. Storage kind cannot change after baling (F-07-05), which is a recovery gap rather than a persistence failure.
