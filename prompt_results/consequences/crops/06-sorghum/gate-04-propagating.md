# Gate 4 — Propagating (sorghum)

Sorghum failure reaches neighbouring fields, the following rotation crop, shared machines/crew including the corn header, bins, buyers and liabilities through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spread rides Night pressure/seedbank math, shared work-order contention, and header-scope pricing; no extra order is required. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Coupling applies wherever susceptible stands share weather/pest/soil systems; header scope is decided in the catalog/activation path. | `src/farmbench/engine/pests.ts#advancePestPressure`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` |
| Handler | `applyCropWorkOrderCompletion` writes stubble/residue and soil legacy; a wrong-header harvest prices field loss + dockage through `headerMismatchOutcome` instead of silently succeeding. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/harvest.ts#headerMismatchOutcome` |
| Engine mutation | Disease via `advancePestPressure` + `diseaseInfectionPressure`; next-crop penalty via `rotationPathogenPressure`; weeds via `advanceWeedSeedbank` → `weedStageFromSeedbank`; compaction/N via `compactionUplift` + `dailyDenitrificationLossKgHa`; header economics via `headerMismatchOutcome`. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `runTick` advances neighbour pressure, seedbank, and bin clocks (`binMixingSpoilageShare`, `siloHeatingRisk`) nightly. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Persisted state | Neighbour `infectionPressure`, following-crop history debit, shared-bin lot grade, header-damage/repair state, and liabilities persist on their own entities. | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Observation/alert | Pest/neighbour alerts, header-mismatch facts, and storage-risk readouts disclose spread with the resolving tool. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Corrective spray, rotation break (sorghum/soybean/corn), weeding, aeration, correct-header rebooking — each bounded and paid. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Grain buyers read the same graded truth at 450¢/bu; no header choice reprices sorghum as corn. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Complaint/cleanup/repair costs post once via `postLedgerEntry`; neighbour yield loss settles in the neighbour ticket. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Fully functional
Evidence class: source-verified
