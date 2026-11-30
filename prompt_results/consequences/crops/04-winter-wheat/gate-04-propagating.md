# Gate 4 — Propagating (winter wheat)

Winter-wheat failure reaches neighbouring small grains, the following rotation crop, shared machines/crew, bins, straw buyers and liabilities through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spread needs no extra order; it rides Night pressure/seedbank math and shared work-order contention registered in `TOOL_REGISTRY`. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Neighbour/rotation coupling applies wherever susceptible stands share weather/pest/soil systems; no wheat-only exemption. | `src/farmbench/engine/pests.ts#advancePestPressure` |
| Handler | `applyCropWorkOrderCompletion` writes stubble/residue and soil legacy at harvest; missed passes leave the legacy in place. | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Blight/DON pressure spreads via `advancePestPressure` + `diseaseInfectionPressure`; next-crop penalty via `rotationPathogenPressure`; weeds via `advanceWeedSeedbank` → `weedStageFromSeedbank`; compaction/N via `compactionUplift` + `dailyDenitrificationLossKgHa`. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `runTick` advances neighbour pressure, seedbank, and bin clocks (`binMixingSpoilageShare`, `siloHeatingRisk`) nightly. | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` |
| Persisted state | Neighbour `infectionPressure`, following-crop history debit, shared-bin lot grade, straw-lot condition, and complaint liabilities persist on their own entities. | `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Pest/neighbour alerts and storage-risk readouts disclose spread with the resolving tool before irreversible loss. | `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Corrective spray, rotation break (corn after wheat still pays `rotationPathogenPressure`), weeding, aeration — each bounded and paid. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/drying.ts#estimateDrying` |
| Buyer/disposal gate | Straw buyer reads the same straw-lot truth (`L-<order.id>-STRAW` valued by `STRAW_BEDDING_CENTS_PER_KG`); contaminated grain is refused at every grain outlet. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Complaint/cleanup costs post once via `postLedgerEntry`; neighbour yield loss settles in the neighbour lot ticket. | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` |

Verdict: Fully functional
Evidence class: source-verified
