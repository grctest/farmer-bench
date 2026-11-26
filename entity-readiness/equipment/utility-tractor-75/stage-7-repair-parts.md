# Stage 7 — Repair and parts

**Stage verdict:** Functional. Repair quotes, downtime, parts delay, express/yard variants, skill gate and NV debit are source-wired and caller-proof. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repairQuoteCents` / `repairNetNavCents` | `engine/machinery.ts#repairQuoteCents:584-597`, `#dealerRepairQuoteCents:605-615`, `#repairValueGainCents:617-631`, `#repairNetNavCents:633-642` | `source-verified` | Effective / Settled | Pass — handler uses NAV-consistent `dealerRepairQuoteCents`, reports both published and net |
| Downtime 2 or 4 days + parts 0/5/2, −1 express, −1 yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:553-582`, `#repairPartsDelayDays:539-546`, `#isPeakRepairSeason:548-551`, `#REPAIR_EXPRESS_MULTIPLIER:537` | `source-verified` | Effective | Pass — exactly matches prompt (`base = gain<=20 ? 2 : 4`) |
| Express 1.5×; yard half cash quote + spare-parts lot + worker skill ≥0.5 + 4 crew-hours | `engine/machinery.ts:537,594-596`; `tools/registry/machinery-repair.ts:24-25,84-116,117-157,193-216` (`REPAIR_YARD_LABOUR_HOURS = 4`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`) | `source-verified` | Reachable / Effective | Pass |
| NAV debits true cost once | `tools/registry/machinery-repair.ts:236-262` (`applyEffects` `repairs` debit / `cash` credit), `:217-233` (`repairMachine` → `withRecomputedResale`) | `source-verified` | Settled / Durable | Pass |
| Repair schedules return-to-service | `engine/machinery-system.ts#completeReadyRepairs:493-533` (clears `outOfService` at `readyTick`) | `source-verified` | Recoverable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (`action: repair`, `phase M/A/E`; schema admits `machineId`/`machine_id`, `conditionGain`, `vendor`, `express`, `workerId`/`worker_id`/`operatorId`/`operator` — `tools/input-schema-fallbacks.json#repair_machine`).
- **Registration / availability:** `repairToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:635`); registry uniqueness asserted; no availability predicate.
- **Handler:** `repair_machine` at `tools/registry/machinery-repair.ts:39-295`: validates machine/gain/vendor, gate on worker (`:84-116`), consumes spare part (`:117-157`), computes downtime/quote/cost (`:162-199`), applies labour hours (`:200-216`), stamps machine (`:217-235`), posts ledger (`:236-262`).
- **Engine mutation:** `repairMachine` (`engine/machinery.ts:243-253`) → `withRecomputedResale` (`:286-298`); `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested`; inventory part decrement; worker pay/fatigue via `updateWorkerDay`.
- **Scheduler / Night caller:** `completeReadyRepairs` each tick (`engine/machinery-system.ts:155,493-533`); no Night-specific repair handler needed.
- **Persisted state + invariants:** machine condition/resale/`readyTick`, inventory lot quantity/value, worker `payAccruedCents/fatigue`; money safe-integers; `assertConditions`.
- **Observation / alert:** `MACHINE_BREAKDOWN` notice → enabling tool `repair_machine` (`engine/observe-alerts.ts:1499`); `get_machinery_status` exposes `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick` (`tools/registry/machinery.ts:256-259`); response `data` reports `netNavCents`, `valueGainCents`, `downtimeDays`.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit for quote; `inventory` credit for consumed part; NAV asset uplift = `repairValueGainCents`, cash charge subtracted once via `repairNetNavCents` in response; `scoreFarmRun` reads `resaleValueCents`.
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` all return unchanged `state`; `readyTickAfterDays` integer-safe; condition gain bounded to 100; single registration.

## Finding references

- None material to this stage. Stage 7 is a fully wired loop under `standard`.
