# Gate 07 — Recoverable at real cost

Aerate, re-dry, cool, transfer, clean, prep, bait, inspect, repair, commercial-dry, and dispose actions are reachable, bounded, and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Aerate, dry, transfer, prep, inspect, and repair verbs on storage/infrastructure tools | `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability predicate | Aeration capped per call; dryer window capped; repair needs parts/shop | `src/farmbench/engine/drying.ts#AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, `src/farmbench/engine/drying.ts#MAX_DRYER_BUSHELS_PER_CALL` |
| Handler | Aeration handler charges fan cost and checks cash before mutating | `src/farmbench/engine/drying.ts#aerateGrainLot` |
| Engine mutation | Dry-lot math conserves dry matter and accrues paid fee stamp | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Scheduler/Night caller | Night shrink and heating continue until moisture is truly safe | `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, `src/farmbench/engine/storage-logistics.ts#siloHeatingLossBu` |
| Persisted state | Quantity, moisture, value, fee stamp, and prep/condition stamps updated | `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` |
| Observation/alert | Equilibrium moisture and avoided-spoilage disclosed per aeration call | `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`, `src/farmbench/engine/drying.ts#aerateGrainLot` |
| Recovery action | MISSING — no dryer-asset fault/repair seam; breakdown of drying capacity is not modellable | MISSING — see F-06-03 |
| Buyer/disposal gate | Commercial schedule prices elevator drying from catalog band only | `src/farmbench/engine/drying.ts#commercialDryingFeeCents`, `src/farmbench/engine/drying.ts#commercialScheduleFromFeeBand` |
| Ledger/NAV settlement | Fuel, fan, fee, handling, and repair post once via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Partially functional

Evidence class: source-verified
