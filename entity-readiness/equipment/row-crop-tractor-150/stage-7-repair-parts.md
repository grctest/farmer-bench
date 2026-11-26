# Stage 7 — Repair and parts

**Stage verdict:** Functional for the dealer/yard repair economics and downtime; leased-machine repair basis is degenerate (separate finding). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repair_machine` quotes through `repairQuoteCents` / `repairNetNavCents` | `tools/registry/machinery-repair.ts:181-190,277-281`; `engine/machinery.ts#repairQuoteCents:585-597`, `#dealerRepairQuoteCents:605-615`, `#repairNetNavCents:634-642` | `source-verified` | Executed / Effective | Pass |
| Downtime 2 or 4 days + parts 0/5/2, −1 express, −1 yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:554-582`, `#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` | `source-verified` | Effective | Pass |
| Express ×1.5; yard half cash quote + spare-parts lot + worker skill ≥0.5 + 4 crew-hours | `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`; `machinery-repair.ts:162-216` (`REPAIR_YARD_LABOUR_HOURS:25`, skill gate `:108-114`, parts gate `:117-157`, half quote `:193-196`) | `source-verified` | Reachable / Effective | Pass |
| NAV debits the true cost once | `machinery-repair.ts:236-262` posts `repairs`/`cash` (+`inventory` for parts) once; `repairMachine:machinery.ts:244-253` writes condition via `withRecomputedResale` | `source-verified` | Settled | Pass |
| `completeReadyRepairs` returns machine to service at `readyTick` | `machinery-system.ts#completeReadyRepairs:493-533` | `source-verified` | Executed | Pass |
| Leased tractor repair basis collapses to 1¢ because `fullConditionValueCents` was minted 0 | `machinery.ts:793-794` (leased machine `resaleValueCents:0`, `fullConditionValueCents:0`); `repairQuoteCents:machinery.ts:590-593` `Math.max(1, ...)` | `source-verified` | Effective | **Fail** (`RC150-010`) |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (`action: repair`, phase `M/A/E`, closed schema admits `machineId`/`machine_id`, `conditionGain`, `express`, `vendor`, `workerId`/`worker_id` — `input-schema-fallbacks.json#tools.repair_machine`); `schedule_maintenance` as stage 6.
- **Registration / availability predicate:** `repairToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:635`, `registry.ts:169`); uniqueness asserted; no availability predicate.
- **Handler:** `repair_machine` invoke `machinery-repair.ts:39-295`; input validation `:52-71`; yard parts/labour gates `:84-157`; quote/downtime `:162-216`; state write `:217-235`.
- **Engine mutation:** writes `condition`, `resaleValueCents`, `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested`; reduces spare-parts lot; accrues hired-worker pay/fatigue.
- **Scheduler / Night caller:** `completeReadyRepairs` clears `outOfService` at `readyTick` on each tick (`machinery-system.ts:154-155,493-533`); Night `runScheduledMaintenance` is the alternative recovery (`:301-303,1139-1235`).
- **Persisted state + invariants:** `machine.readyTick`, `partsStatus`, `repairVendor`, `expressRequested`, `inventory` spare-parts, `labour` worker pay; `assertStateInvariants` safe-integer money (`invariants.ts:896-905`).
- **Observation / alert:** `MACHINE_BREAKDOWN → repair_machine` enabling tool (`observe-alerts.ts:1499`); `REPAIR_COMPLETED` notice (`machinery-system.ts:517-531`) is passive; status exposes `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick` (`machinery.ts:256-259`).
- **Ledger / NAV settlement:** one `applyEffects` posting `repairs` debit, `cash` credit, `inventory` credit for consumed part (`machinery-repair.ts:236-262`); `netNavCents` reported but not separately posted (informational).
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` all leave state unchanged; `conditionGain` must be finite and >0; `workshopJobId` uses canonical tick id.

## Finding references

- `RC150-010` — leased-machine repair basis is 0 → 1¢ quote (Medium).
- `RC150-007` — `REPAIR_COMPLETED` passive (Medium).
