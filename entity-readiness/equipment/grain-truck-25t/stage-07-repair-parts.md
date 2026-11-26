# Stage 7 — Repair and parts (`grain_truck_25t`)

Verdict: **Fully functional**. `repair_machine` quotes from the engine's NAV-consistent basis, enforces stocked-parts and crew-skill gates, computes 2/4-day plus parts downtime with express/yard reductions floored at one day, debits cash once and returns the machine to service when `readyTick` elapses.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `repairDowntimeDays` = base 2 (≤20 gain) / 4 + parts 0/5/2 −1 express −1 yard, floor 1 | Confirmed | source-verified | `engine/machinery.ts:537-582`; `tools/registry/machinery-repair.ts:169-176` | Effective |
| `repairQuoteCents` 1.5× express; NAV basis via `dealerRepairQuoteCents` | Confirmed | source-verified | `engine/machinery.ts:584-615`; `tools/registry/machinery-repair.ts:177-196` | Effective |
| Yard repair = half cash quote + spare-parts lot + 4 crew-hours with skill ≥0.5 gate | Confirmed | source-verified | `tools/registry/machinery-repair.ts:24-25,84-157,193-216` | Executed |
| `repairNetNavCents` = value uplift − true cash cost, reported once | Confirmed | source-verified | `engine/machinery.ts:617-642`; `tools/registry/machinery-repair.ts:271-292` | Settled |
| `outOfService` + `readyTick` set; `completeReadyRepairs` clears at Night | Confirmed | source-verified | `tools/registry/machinery-repair.ts:217-235`; `engine/machinery-system.ts:493-533` | Executed |

## Full trace

**Public tool / action + exact schema.** `repair_machine` (`tools/registry/machinery-repair.ts:29-295`, domain `machinery`, action `repair`, `phase:'M/A/E'`; generated closed schema admits `machineId`/`machine_id`, `conditionGain`, `express`, `vendor`, `workerId`/`worker_id`/`operatorId`/`operator`). `manage_shop` shares the same engine quote helpers (`engine/shop.ts:209,271,284`).

**Registration / availability predicate.** `repairToolEntries` spread into `machineryToolEntries` (`tools/registry/machinery.ts:635`), one entry per name, provider-visible, duplicate assertion at `registry.ts:431-441`; no hidden domain/state gate — handlers enforce cash, parts and skill.

**Handler → engine mutation.** The handler validates machine/condition gain/vendor (`:39-81`), resolves an optional worker and rejects unknown/exhausted hands and `skill < 0.5` for yard repairs (`:84-116`), requires and consumes a `spare-parts` lot for yard repairs (`:117-157`), derives `partsInStock` from inventory or a stocked lot (`:162-168`), computes downtime and quotes (`:169-196`), charges half for yard (`:193-196`), accrues 4 crew-hours for a named worker (`:200-216`), stamps `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested` and the repaired condition (`:217-235`), and posts `repairs`/`cash` (+ `inventory` credit for consumed parts) once (`:236-262`). `repairMachine` recomputes resale from the stable full-condition basis (`engine/machinery.ts:244-253`).

**Scheduler / Night caller.** `completeReadyRepairs` runs at the start of every machinery tick (`engine/machinery-system.ts:154-155,493-533`), returning the machine to service when the ready tick is reached and emitting `REPAIR_COMPLETED`. Paused haul orders resume only through explicit activation (`engine/scheduler/carry-over.ts#autoResumeDecision`), so repair does not silently restart work.

**Persisted state + invariants.** `repairTimeDays`, `repairVendor`, `partsStatus`, `readyTick`, `expressRequested`, `workshopJobId` validated at `invariants-foundation.ts:306-363`; inventory quantity/value safe-integer bounds at `invariants.ts:896-903`; unique machine IDs at `:795-796`.

**Observation / alert.** `MACHINE_BREAKDOWN` maps to `repair_machine` (`engine/observe-alerts.ts:1495-1550`); `get_machinery_status` shows `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `outOfService` (`tools/registry/machinery.ts:256-259`); the handler result reports `downtimeDays`, `partsInStock`, `netNavCents`, `partsCostCents`.

**Ledger / NAV settlement.** `applyEffects` recomputes cash from the single `repairs`/`cash` posting; `repairNetNavCents` (`:634-642`) is reported for audit; asset uplift and cash charge both flow to `scoring.ts:461-462`.

**Exact source symbols.** `tools/registry/machinery-repair.ts:24-295`; `engine/machinery.ts:537-642,244-253`; `engine/machinery-system.ts:154-155,493-533`; `engine/shop.ts:209,271,284`; `engine/observe-alerts.ts:1495-1550`; `tools/registry/machinery.ts:256-259,635`; `engine/state/invariants-foundation.ts:306-363`; `engine/scoring.ts:461-462`.

**Evidence class.** `source-verified` throughout. No runtime probe.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable+recoverable ✓ · Settled+durable ✓ · Repeatable ✓.

Note (not a finding): the yard skill gate applies to a named hired worker; the implicit `W-owner` path skips it, consistent with the general owner-capability convention elsewhere in the engine.
