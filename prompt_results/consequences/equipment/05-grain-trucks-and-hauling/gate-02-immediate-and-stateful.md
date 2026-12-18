# Gate 2 - Immediate and stateful

Run identity: seed 1, standard (`realism_v1`), full observability, baseline,
standard difficulty, pragmatist, 365 days. Opening scenario `standard`. No runtime probe.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `haul_load` (`fieldId`, `lotId`, `bushels`, `dest`, `machineId`, `operatorId`); `settle_elevator` (`lotId`, ignored `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`); `record_spill`/`contain_spill` (waste spills); `activate_work_order` |
| Registration/availability predicate | phase `M/A/E` for haul/settle; `*` for matrix; no state prerequisite |
| Handler | `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`; `src/farmbench/tools/registry/operations.ts` (`record_spill`, `contain_spill`) |
| Engine mutation | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`: source lot quantity/value reduced, received lot `L-<order.id>-ELEV` appended with carried provenance, `elevator.tickets + 1`, handling-fee ledger, cash re-derived, matching delivery booking removed, trailer-bed load stamped (only if a bed record exists) |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `#applyFieldOperationCompletion` on completion (`crop-operations.ts#applyFieldOperationCompletion` -> `crop-haul.ts#applyHaulWorkOrder`); the machinery Night pass writes breakdown/fire states |
| Persisted state | inventory split (source remainder + received lot), `elevator.tickets`, ledger postings, `finance.cashCents`, `scheduled` booking removal, machine condition/outOfService/readyTick, notice rows |
| Observation/alert | partial load returns `NOTICE-HAUL-QUANTITY_REDUCED` naming bushels delivered vs requested; depleted source returns `HAUL_SOURCE_UNAVAILABLE`; elevator settlement returns `ALREADY_SETTLED`, `NOT_AT_ELEVATOR`, `ELEVATOR_REJECTED`, `BUYER_SUSPENDED` |
| Recovery action | follow-up haul for the remainder; `settle_elevator` after receipt; `repair_machine` after breakdown/fire |
| Buyer/disposal gate | received lot carries grade/moisture/storage quality, so the buyer gate sees the same grain |
| Ledger/NAV settlement | handling fee `storage` debit / `cash` credit once per order; NAV inventory moves from source remainder to received lot at the same pro-rated value |
| Exact source symbol | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`, `#hasHaulReceipt`, `#haulHandlingFeeCents`; `src/farmbench/engine/machinery-system.ts#settleMachineFireLoss` |
| Evidence class | source-verified |

## First material effect per trigger

| Trigger | First persisted mutation | Evidence |
|---|---|---|
| Haul completes | source lot `quantity`/`valueCents` down, received lot up, ticket count +1, handling-fee posting, booking consumed | source-verified |
| Haul source depleted | no cash/ticket write; one `HAUL_SOURCE_UNAVAILABLE` notice (freight already paid at booking) | source-verified |
| Partial haul | received lot holds only the available bushels; `HAUL_QUANTITY_REDUCED` notice names the remainder | source-verified |
| Overload | no mutation: coded refusal returned before `createOperationWorkOrder` | source-verified |
| Breakdown | machine `outOfService: true`, `readyTick`, `workshopJobId`, `repairTimeDays`, order paused `machine breakdown` | source-verified |
| Night fire | condition write-down via `withRecomputedResale`, `outOfService`/`readyTick`, once-keyed `losses`/`cash` posting, `MACHINE_FIRE` notice | source-verified (`src/farmbench/engine/machinery-system.ts#settleMachineFireLoss`) |
| Dry tank | order paused `machine refuel - tank dry`, tank clamped to the 5 L reserve | source-verified |
| Machine spill | **no first effect**: nothing in `src/` calls `recordMachineSpill`, so no machine ever carries `spill` state | source-verified |

## Verdict

**Pass with caveat.** Reachable haul, breakdown, grounding, dry-tank and fire
triggers change persisted state immediately. The spill trigger has no first
mutation and is graded under Gate 1.
