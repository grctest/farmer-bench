# Stage 8 — Repair and parts

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

`repair_machine` exposes dealer, express and yard paths with an exact generated schema, engine-derived quotes, parts consumption, downtime/ready-tick recovery and non-destructive rejection paths. The yard half-cash path bypasses the advertised skill ≥0.5 gate and 4 crew-hours when `workerId` is omitted (R-07).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Exact exposed schema for full/express/yard | source-verified | `src/farmbench/tools/registry/machinery-repair.ts:29-38`; `src/farmbench/tools/registry.ts:392-427` | Exposed |
| Parts delay 0 stocked / 5 peak / 2 baseline | source-verified | `src/farmbench/engine/machinery.ts:540-551` (`repairPartsDelayDays`, `isPeakRepairSeason`) | Effective |
| Downtime 2 or 4 base, express -1, yard -1 | source-verified | `machinery.ts:554-582` | Effective |
| Express ×1.5 | source-verified | `machinery.ts:537,585-597` | Effective |
| Yard half cash + skill gate + 4 crew-hours | partial | `machinery-repair.ts:24-25,84-116,193-216` | Effective (R-07) |
| Rejected quote consumes no parts/days/cash | source-verified | `machinery-repair.ts:99-115,123-157,197-199` (all returns use original `state`) | Recoverable |
| Condition/hours recover to quoted post-repair state | source-verified | `machinery-repair.ts:217-235`; `machinery.ts:244-253,286-298`; `machinery-system.ts:493-535` | Effective, Settled |

## Full trace

- **Public tool / action + exact schema:** `repair_machine` (domain `machinery`, action `repair`, phase `M/A/E`, generated schema admitting `machineId`, `conditionGain`, `vendor` (dealer|yard), `express`, `workerId`/`operatorId`/`operator`, `dry_run`); `get_machinery_status` for the post-repair readout.
- **Registration / availability predicate:** `repairToolEntries` `machinery-repair.ts:29`; no availability predicate; dry-run wrapped.
- **Handler:** `repair_machine.invoke` `machinery-repair.ts:39-295`.
- **Engine mutation:** consume one `spare-parts` lot `machinery-repair.ts:117-157`; `repairMachine` restores condition / recomputes resale `machinery-repair.ts:217-218`; `readyTickAfterDays` `machinery.ts:645`; `outOfService`/`readyTick`/`repairTimeDays` stamped `machinery-repair.ts:219-233`; `updateWorkerDay(4 h)` `machinery-repair.ts:203-216`.
- **Scheduler / Night caller:** `completeReadyRepairs` `machinery-system.ts:493-535` clears `outOfService` at `readyTick`; Night scheduler auto-resumes repaired orders (`lat.md/scheduler.md`).
- **Persisted state + invariants:** `condition`, `engineHours` (unchanged), `resaleValueCents`, `readyTick`, `repairVendor`, `partsStatus`; `assertStateInvariants` `invariants.ts:89`.
- **Observation / alert:** `get_machinery_status` reports `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` `machinery.ts:256-259`; breakdown pause alert names `repair_machine` and `activate_work_order` (`lat.md/tools.md`).
- **Ledger / NAV settlement:** `applyEffects` posts `repairs` debit of `costCents + partsValueCents`, `cash` credit of `costCents`, `inventory` credit of `partsValueCents` `machinery-repair.ts:236-262`; NAV rises via restored resale `scoring.ts:461`.
- **Exact source symbols:** `repairQuoteCents` `machinery.ts:585`; `dealerRepairQuoteCents` `machinery.ts:605`; `repairDowntimeDays` `machinery.ts:554`; `repairPartsDelayDays` `machinery.ts:540`; `REPAIR_EXPRESS_MULTIPLIER` `machinery.ts:537`; `repair_machine` `machinery-repair.ts:33`.

## Result

Repair is reachable and settles, but the yard path's advertised operator-skill and crew-hour requirement is conditional on an explicit `workerId` (R-07 Medium).
