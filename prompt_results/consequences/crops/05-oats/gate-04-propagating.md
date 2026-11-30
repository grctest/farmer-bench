# Gate 4 — Propagating (oats)

Oats failure reaches neighbouring fields, the companion nurse crop, the following rotation crop, shared machines/crew, bins, feed buyers and liabilities through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spread rides Night pressure/seedbank math and shared work-order contention; no extra order is required. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Coupling applies wherever susceptible stands share weather/pest/soil systems; nurse-crop companions share the same field systems. | `src/farmbench/engine/pests.ts#advancePestPressure` |
| Handler | `applyCropWorkOrderCompletion` writes stubble/residue and soil legacy at harvest or termination; missed passes leave the legacy in place. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Disease via `advancePestPressure` + `diseaseInfectionPressure`; next-crop penalty via `rotationPathogenPressure`; weeds via `advanceWeedSeedbank` → `weedStageFromSeedbank` / `mechanicalSeedbankAfter`; compaction/N via `compactionUplift` + `dailyDenitrificationLossKgHa`. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `runTick` advances neighbour pressure, seedbank, and bin clocks (`binMixingSpoilageShare`, `siloHeatingRisk`) nightly. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Persisted state | Neighbour `infectionPressure`, companion-crop condition, following-crop history debit, shared-bin lot grade, and feed-buyer-facing lot condition persist on their own entities. | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` |
| Observation/alert | Pest/neighbour alerts and storage-risk readouts disclose spread with the resolving tool before irreversible loss. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Corrective spray, rotation break, weeding, aeration — each bounded and paid; the companion crop is not a free cure. | `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Straw buyer reads the same straw-lot truth; mouldy grain is refused/downgraded to feed at every grain outlet. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Complaint/cleanup costs post once via `postLedgerEntry`; neighbour yield loss settles in the neighbour ticket. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Fully functional
Evidence class: source-verified
