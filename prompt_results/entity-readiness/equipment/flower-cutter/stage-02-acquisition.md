# Stage 2 - Acquisition: cash, lease, lead time, used condition

Verdict: **Pass** (source-verified).

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Cash purchase debits 850,000c once | `src/farmbench/tools/registry/machinery.ts#buy_machine`: `equipment` debit / `cash` credit, then `src/farmbench/engine/equipment-acquisition.ts#buyMachine(..., {cashAlreadyPosted:true})` | source-verified |
| Seven-day lead | `lead_time_days: 7`; `#equipmentLeadTimeDays`; `availableYearIndex/Day` stamped and `machineDelivered` gates binding | source-verified |
| Lease charges 19,000c/month through the ledger | `#lease_machine` via `#leaseMachineCostCents`, first month now plus 11 scheduled payments, same 7-day lead | source-verified |
| Too-late order refused | `LEAD_TIME_EXCEEDS_HORIZON` when arrival ordinal exceeds day 365 | source-verified |
| Used unit: condition 58, 2,000 h | `#buy_machine` (`USED_MACHINE_CONDITION`, `engineHours: 2000`, `lastServiceEngineHours: 2000`) | source-verified |
| Used unit is cheaper but works slower and breaks more | `used_price_cents` 450,000; `src/farmbench/engine/machinery.ts#machineWorkRateFactor(58) = 0.86`; `#breakdownHazard` scales with `(100 - condition)/100` | source-verified |
| Unique asset | `nextMachineId`; caller id echoed in `ignoredArgs` | source-verified |
| Balanced cash/asset/liability | `applyEffects` posting + `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Trace

`buy_machine`/`lease_machine` (`M/A/E`) -> tier gate (T1 passes) -> lead/horizon
and late-window checks -> cash check -> ledger -> `buyMachine` -> Night delivery
and lease expiry -> `get_machinery_status` -> `computeNav` -> invariants.

## Gaps

None at this stage. A used cutter at 58 starts within the 40..100 work band (rate 0.86) and is not grounded.
