# Gate 2 — Immediate and stateful (planters/seeding)

The first material effect of every reachable planting failure changes persisted planter, seed, order, field, stand, inventory, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant` order with planter binding; `calibrate_equipment kind=planter`; misconfiguration via `configure_machine` | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Underpowered/wrong implement refused up front; `plantingFrostStandFails` and soil-temp gates can fail the stand at planting | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/tools/work-order-planning.ts#plantingFrostStandFails`, `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate` |
| Handler | `applyCropWorkOrderCompletion` settles seed error, emergence penalty, seedbed factor, frost/crusting and void terms into the stand | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `planterSeedErrorPct(calibrationOverdue(...))` (12% when overdue) -> `unevenEmergencePenaltyPct` (squared); `plantingSeedbedFactor` with `downForceEstablishmentFactor`; `compactionUplift` on wet planting | `src/farmbench/engine/crop-completion.ts` (seed/emergence/seedbed settlement), `src/farmbench/engine/soil-grading.ts#compactionUplift` |
| Scheduler/Night caller | Row-unit/tractor/drive breakdown mid-order pauses planting with paired-unit gating | `src/farmbench/engine/machinery.ts#rollBreakdown`, `#machineGrounded` |
| Persisted state | Seed consumed; stand/emergence recorded; compaction and moisture written; planter wear/hours/fuel posted | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Observation/alert | Stand counts, emergence loss, calibration/service/breakdown alerts name field, asset and enabling action | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Recalibration clears the debit; repair restores the unit; reseed/replant writes a new stand at full cost | `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Thin/failed/contaminated stands enter crop-lot grade truth; damaged planters reprice immediately | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Seed, fuel, labour and repair lines post once per completion hook | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — contaminated/expired seed or dirty fertilizer completes planting with no
persisted contamination identity: `SeedLotState` carries lotKey/germination/vigor/
purity/harvestYear but no contamination flag consumed by settlement or outlets
(gap F-P1). Fire/spill complete with no mutation (F-P2/F-P3).

Verdict: **Fully functional** (for all implemented mechanics; missing-mechanic statefulness charged to gates 7/8)

Evidence class: source-verified
