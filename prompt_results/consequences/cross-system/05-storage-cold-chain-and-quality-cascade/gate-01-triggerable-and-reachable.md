# Gate 01 — Triggerable and reachable

Gate 1 requires that a public intake, store, dry, cool, collect or Night path can create the storage failure.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Storage/dry/cool/collect tools and Night tick create wet, warm, overheld or tainted lots | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Registration | Tool registry exposes storage entries with availability predicates | `src/farmbench/tools/registry/storage.ts#storageToolEntries` |
| Handler | Bin-entry, haul, dairy, forage, postharvest and apiary handlers stamp the failure | `src/farmbench/engine/bin-entry.ts#wetHoldingHours` |
| Engine mutation | Wet hours, moisture, temperature and hold mutate persisted lot state | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.wetHoldingHours` |
| Scheduler/Night | Night systems advance shrink, spoilage, tank, forage and holding loss | `src/farmbench/engine/drying.ts#wetBinSpoilageBu` |
| Persisted state | Lot moisture, wet clock, grade, hold and source ids persist | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.moisturePct` |
| Observation | Storage and cold-chain notices surface the failure before sale | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` |
| Recovery | Dry, aerate, cool, clean or dispose actions are registered | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Elevator, market, consumption and donation gates read the same truth | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV | Charges and settlements post once through ledger and scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified
