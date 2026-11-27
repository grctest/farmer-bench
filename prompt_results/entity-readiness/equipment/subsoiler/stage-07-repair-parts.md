# Stage 7 — Repair and parts

Verdict: **Partially functional.** Repair-as-time, parts lead, express/yard splits, single posting and the under-repair till block are live. The yard skill/crew gate is skippable by omitting `workerId`.

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
|---|---|---|
| `repairPartsDelayDays`: 0 in stock, 5 peak, 2 otherwise | `machinery.ts#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549` | source-verified |
| `repairDowntimeDays`: 2 or 4 base + parts − express − yard, min 1 | `machinery.ts#repairDowntimeDays:554-582` | source-verified |
| `repairQuoteCents` base ×1.5 express; engine resale-basis quote | `machinery.ts#repairQuoteCents:585-597`, `#dealerRepairQuoteCents:605`; `REPAIR_EXPRESS_MULTIPLIER:537` | source-verified |
| Yard = half cash + skill ≥0.5 + 4 crew-hours; gate only runs when workerId resolves | `tools/registry/machinery-repair.ts#repair_machine:84-116, 193-216`; `REPAIR_YARD_LABOUR_HOURS:25` | source-verified (SUB-08) |
| Rejected repair debits nothing; under-repair machine cannot till | `machinery-repair.ts:45-199` (early returns); `machine-capability.ts:74-91`; `registry-work-order-activation.ts:113-128` | source-verified |
| Quote and condition post once; condition changes at invoke, out-of-service clears at readyTick | `machinery-repair.ts:217-269`; `machinery-system.ts#completeReadyRepairs:493-533` | source-verified |

## Full trace

- **Public tool/action + schema.** `repair_machine` (`tools/registry/machinery-repair.ts:33`, `domain: machinery`, `action: repair`, `phase: M/A/E`); fallback schema admits `machineId`, `conditionGain`, `vendor`, `express`, `workerId`.
- **Registration/availability predicate.** `repairToolEntries` spread once in `machineryToolEntries` (`tools/registry/machinery.ts:635`); no duplicate; phase gate applies.
- **Handler.** Validates machine/gain/vendor; resolves optional worker (skill gate, parts lot), computes downtime and quote, checks cash, applies hours/parts, stamps `outOfService`, `readyTick`, `repairTimeDays`, posts one balanced entry set (`repairs` debit cost+parts; `cash` credit cost; `inventory` credit parts).
- **Engine mutation.** `repairMachine` (`machinery.ts:244`) writes condition via `withRecomputedResale`; `readyTickAfterDays` (`:645`); `updateWorkerDay` charges 4 h.
- **Scheduler/Night caller.** `completeReadyRepairs` clears `outOfService` when `readyTick <= clock.ticks` and emits `REPAIR_COMPLETED`; paused orders are not auto-resumed by repair (per `lat.md/tools.md` no-auto-resume design), so agent must call `activate_work_order`.
- **Persisted state + invariants.** `MachineState.outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; inventory lot quantity/value; ledger balance = cash.
- **Observation/alert.** `get_machinery_status` publishes `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`; `MACHINE_BREAKDOWN` notice → `repair_machine` enabling tool (`observe-alerts.ts:1499`).
- **Ledger/NAV settlement.** One balanced posting at invoke; NAV machinery bucket uses recomputed `resaleValueCents`; no second cash mutation at readyTick.

## Gates (7)

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | One `repair_machine` registration. |
| Reachable | Pass | Parts/cash/worker gates clear for dealer. |
| Executed | Pass | Downtime stamp + single posting. |
| Effective | Pass | Condition and resale restored; machine unusable until ready. |
| Observable+recoverable | Pass | Specific codes; enabling tool named. |
| Settled+durable | Pass | Ledger/state survive tick. |
| Repeatable+economical | Partial | Yard half-price path bypassable without worker (SUB-08). |

## Findings

SUB-08 (Medium). See `findings-and-fixes.md`.
