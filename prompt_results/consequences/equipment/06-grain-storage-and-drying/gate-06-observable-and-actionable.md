# Gate 6 — Observable and actionable

Bin-safety, heating, moisture, capacity, due-inspection and grade alerts disclose cause, severity, ids, deadline and enabling tool before loss.

## Trace

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action/schema | Storage/infrastructure/repair tools registered; schemas validated | `src/farmbench/tools/registry/storage.ts#storageToolEntries` / structure+lot state |
| Availability predicate | Capacity, safe-moisture and inspection-due gates before intake/work | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` / capacity state |
| Handler | Storage/dry/inspect/repair handlers route to engine | `src/farmbench/engine/drying.ts#planDryerBatch` / batch plan state |
| Engine mutation | Wet-holding advance, heating, spoilage, mixing, drying effects | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` + `src/farmbench/engine/drying.ts#dryGrainLot` / lots |
| Scheduler/Night caller | Market/Night pass applies shrink, heating loss, failed-bin step | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` + `src/farmbench/engine/storage-logistics.ts#siloHeatingLossBu` / night state |
| Persisted state | Lot moisture/grade/clock, prep/inspection stamps, failed flags | `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` + `BIN_PREP_FRESH_DAYS` / stamps |
| Observation/alert | Heating, moisture, capacity, due-inspection, grade notices | `src/farmbench/engine/observe.ts#buildObservation` / notices with enabling tool |
| Recovery action | Aerate, re-dry, transfer, clean/prep, inspect, repair, commercial dry | `src/farmbench/engine/drying.ts#aerateGrainLot` + `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` / recovery state |
| Buyer/disposal gate | Grade + saleability + dockage gates at every outlet | `src/farmbench/engine/drying.ts#effectiveGradeForLot` + `src/farmbench/engine/elevator.ts#assertLotSaleable` / sale state |
| Ledger/NAV settlement | Shrink/spoilage/fees/fuel/repair post once; NAV reconciles | `src/farmbench/engine/ledger.ts#postLedgerEntry` + `src/farmbench/engine/scoring.ts#computeNav` / ledger+NAV |

Verdict: PASS.
Evidence class: source-verified (no runtime probe; no tests/lint/typecheck/lat-check run).
