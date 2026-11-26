# Stage 7 — Repair and parts

**Stage verdict: Partially functional.** The repair tool implements every published pricing/downtime rule and posts cash once, and rejected repairs are non-destructive. Its downtime is not enforced against milking: `collectLivestock` ignores `outOfService`, so a parlor in a 2–4 day repair queue still milks.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Downtime 2/4 + parts delay | `base = conditionGain <= 20 ? 2 : 4`; `+ repairPartsDelayDays` | `src/farmbench/engine/machinery.ts:554-582` | source-verified |
| Parts 0 in stock / 5 peak / 2 otherwise | `repairPartsDelayDays` | `machinery.ts:539-551` | source-verified |
| Express 1.5× and −1 day | `REPAIR_EXPRESS_MULTIPLIER = 1.5`; downtime `-(express?1:0)` | `machinery.ts:536-537,576-581,584-597` | source-verified |
| Yard: half cash, skill ≥0.5, 4 h | `costCents = quotedCents/2`; skill gate; `REPAIR_YARD_LABOUR_HOURS = 4` | `src/farmbench/tools/registry/machinery-repair.ts:25,108-114,191-196,203-216` | source-verified |
| Rejected repair debits nothing | All validation/insufficient-cash returns precede `applyEffects` | `machinery-repair.ts:44-71,73-79,94-115,197-199` | source-verified |
| Quote and condition post once | One `applyEffects` post; `repairMachine` writes condition once | `machinery-repair.ts:217-269`; `machinery.ts:243-253` | source-verified |
| No milking during downtime | `collectLivestock` checks only delivery; `outOfService`/`readyTick` not read | `src/farmbench/tools/livestock/registry-livestock.ts:723-743`; `machinery-repair.ts:217-233` | source-verified (defect MP-01) |
| Downtime elapsed returns to service | `completeReadyRepairs` clears outOfService at `readyTick` with a notice | `src/farmbench/engine/machinery-system.ts:493-533` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `repair_machine` (`machinery`, `repair`, `M/A/E`) accepts `machineId`, `conditionGain`, `express`, `vendor`, `workerId`/`worker_id`/`operatorId`/`operator` (`src/farmbench/tools/registry/machinery-repair.ts:33-50`; fallback JSON `repair_machine`). `get_machinery_status` reports `outOfService` and `readyTick`.
- **Registration / availability predicate.** `repairToolEntries` spread once into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:635`); no state predicate beyond phase.
- **Handler.** `repair_machine` resolves the machine, validates gain/vendor/operator, computes parts, downtime and quote, rejects when cash is short, then calls `repairMachine`, stamps downtime fields and posts one balanced entry (`machinery-repair.ts:44-289`).
- **Engine mutation.** `repairMachine` raises condition via `withRecomputedResale` so resale is recomputed in the same write (`machinery.ts:243-253,286-298`); `readyTickAfterDays` converts days to ticks ×4 (`machinery.ts:644-653`).
- **Scheduler / Night caller.** `completeReadyRepairs` runs at the start of every machinery tick and publishes `REPAIR_COMPLETED` (`machinery-system.ts:155,493-533`); no Night system pauses or resumes milking for repairs.
- **Persisted state + invariants.** `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested` persist on `MachineState`; integer cents and unique ids checked (`invariants.ts:795,896-904`).
- **Observation / alert.** `MACHINE_BREAKDOWN` and `paused_operator` alerts name `repair_machine` + `activate_work_order` (`observe-alerts.ts:1499`; `src/farmbench/engine/observe.ts#buildObservation`), but no milking order is ever paused because none exists.
- **Ledger / NAV settlement.** One post debits `repairs` by `costCents + partsValueCents` and credits `cash` by `costCents` (plus inventory credit for consumed parts) (`machinery-repair.ts:236-262`); `netNavCents` is reported as data, not separately booked (`machinery.ts:633-642`).
- **Exact symbols / evidence class.** All **source-verified**; no runtime repair call or tick crossing `readyTick` was probed.
