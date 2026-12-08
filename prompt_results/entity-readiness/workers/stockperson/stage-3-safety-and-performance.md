# Stages 7-8: safety/health and performance/autonomy

Covers section-3 stages 7-8 for the `stockperson` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | injury roll | passive | `rollInjury` | sets `WorkerState.injury` | Night | `injury`, `illness` | `WORKER_INJURY` | comp claim | `labor-system.ts:212-276`, `:799-834` | source-verified |
| 7 | availability gate | stock tools | `workerAvailable`, `stockOperatorQualified` | none | binding | worker fields | rejection | n/a | `labor.ts:452-463`, `routine-husbandry.ts:144-162` | source-verified |
| 7 | deadstock disposal | `husbandry_task task=dispose` | care handler | disposal clock, carcass removal, fine | Night | `herd.care.recentTasks`, movements | `DISPOSAL_LATE`, `COMPOST_COLD` | `losses` renderer/compost cost | `tools/registry/animal-care.ts:669-796` | source-verified |
| 7 | quarantine / movement | `quarantine_herd`, sale/movement path | quarantine/sale gate | `quarantineUntilDay`, movement certificate | sale gate | herd quarantine + movements | `standstill_status` | n/a | `registry-livestock-sales.ts:1551-1593`, `livestock-sale-gate.ts` | source-verified |
| 7 | PPE | apply paths | `ppeStatus` | ppe factor / refusal | spray activation | ppe stock | `PPE_REQUIRED` | `buy_ppe` | `labour-compliance.ts:216-235`, `tools/registry-work-order-activation.ts:494-528` | source-verified |
| 8 | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | labor-performance entries | performance handlers | seam changes | `advanceWorkerPerformanceNight` | `workerSeams` | performance report | feedback only | `worker-performance.ts:132-232` | source-verified |

## Trace notes

- **Biosecurity and health consequences are real.** Deadstock disposal runs a 24-72 h clock with a late fine and health debit, a compost-vs-renderer cost, and removal of carcasses from the yard (`animal-care.ts:669-796`). Quarantine blocks sale outlets until its persisted day passes (`registry-livestock-sales.ts:1551-1593`, sale gate). Movement records/certificates gate sales (`livestock-sale-gate.ts`).
- **PPE is gated only on some paths.** The work-order PPE gates are `PPE_REQUIRED` (`buy_ppe`) for machine work and spray at `tools/registry-work-order-activation.ts:494-528`; the flower-cut path is `engine/labor.ts:252-257` via `flowerCutPPEStocked`; `ppeStatus` itself is consumed at `labor-system.ts:229`, `tools/registry/compliance.ts:940` and `tools/registry/labor.ts:2066`. The deadstock/vet husbandry handler read here does not check PPE. See SP-03.
- **Injury removes availability and recovers.** `rollInjury` stores an injury with a day countdown (`labor-system.ts:212-276`, `:683-698`); `stockOperatorQualified` requires `workerAvailable` plus the specialty (`routine-husbandry.ts:144-162`).
- **Performance is live.** Coaching, warnings and autonomy persist on the seam and fold at Night (`worker-performance.ts:132-232`); review outcomes gate wage release (`delegation.ts:226-...`, `labor.ts:351-393`).

## Stage verdicts

- Stage 7: **Partially functional** (disposal/quarantine/movement real; PPE not applied to
  deadstock/vet - SP-03; invasive-procedure qualification is cert-or-specialty - SP-02).
- Stage 8: **Fully functional** (source-verified performance, coaching, warnings, autonomy).
