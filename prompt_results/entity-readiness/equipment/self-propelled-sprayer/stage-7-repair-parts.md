# Stage 7 — Repair and parts

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

`repair_machine` computes downtime (2/4 base + 0/5/2 parts delay, −1 express, −1 yard, floor 1), quote against the NAV-consistent resale basis with 1.5× express, yard half-cash plus a stocked spare-parts lot, and posts balanced `repairs`/`cash`/`inventory` entries; `completeReadyRepairs` returns the machine at its ready tick. The advertised skill ≥ 0.5 / 4 crew-hours gate is only applied when the caller passes a `workerId`; omitting it silently skips both the skill check and the labour hours.

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | `repair_machine` once (machinery, `M/A/E`); provider keys `machineId`, `conditionGain`, `express`, `vendor`, `workerId`, `operator` | `tools/registry/machinery-repair.ts:29-296`; `tools/input-schema-fallbacks.json#tools.repair_machine` | source-verified | Pass |
| Reachable | Machine must exist; condition gain finite positive; `vendor ∈ {dealer,yard}`; yard requires spare-parts lot; named worker must be employed/healthy and, for yard, skill ≥ 0.5; cash check | `tools/registry/machinery-repair.ts:39-199` | source-verified | Partial — gate skipped when `workerId` absent |
| Executed | Handler stamps `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; consumes parts lot; accrues worker hours | `tools/registry/machinery-repair.ts:200-293`; `engine/machinery-system.ts#completeReadyRepairs:493-533` | source-verified | Pass |
| Effective | `repairDowntimeDays`, `repairPartsDelayDays`, `isPeakRepairSeason`, `repairQuoteCents`, `dealerRepairQuoteCents`, `repairNetNavCents`, `repairValueGainCents` | `engine/machinery.ts:537-642` | source-verified | Pass |
| Observable/recoverable | Result returns `downtimeDays`, `costCents`, `publishedQuoteCents`, `netNavCents`, `partsCostCents`, `partsInStock`, `vendor`; `MACHINE_BREAKDOWN` notice → `repair_machine` | `tools/registry/machinery-repair.ts:271-293`; `engine/observe-alerts.ts:1499` | source-verified | Pass |
| Settled/durable | `repairs` debit `cost + parts`, `cash` credit `cost`, `inventory` credit `parts`; machine condition/resale recomputed; ready tick survives ticks | `tools/registry/machinery-repair.ts:236-268`; `engine/machinery.ts#withRecomputedResale:286-298` | source-verified | Pass |
| Repeatable/economical | All prices derived from `fullConditionValueCents`/`resaleValueAtCondition`; no caller price; integer cents; `repairNetNavCents` can be negative and still posts once | `engine/machinery.ts#repairQuoteCents:585`, `#repairNetNavCents:634-642` | source-verified | Pass |

## Complete trace

- **Public tool/action + exact schema.** `repair_machine` (machinery, action `repair`, `M/A/E`); `conditionGain` number (default 20), `express` boolean, `vendor` `'dealer'|'yard'`, `workerId` alias `worker_id`/`operatorId`/`operator`. `REPAIR_YARD_LABOUR_HOURS = 4` (`tools/registry/machinery-repair.ts:25`).
- **Registration / available predicate.** `repairToolEntries` spread at `tools/registry/machinery.ts:635`; one `repair_machine` entry; no placeholder/availability predicate.
- **Handler.** `tools/registry/machinery-repair.ts#repair_machine.invoke:39-295`: clamps `conditionGainApplied`; resolves optional worker and skill gate (`:84-116`); yard consumes one `spare-parts` lot (`:117-157`); `partsInStock` from inventory for dealer (`:162-168`); `downtimeDays = repairDowntimeDays({...})` (`:170-176`); `publishedQuoteCents` from full-condition basis and `quotedCents` from `dealerRepairQuoteCents` (`:181-190`); yard cost `max(1, round(quotedCents/2))` (`:193-196`); stamps machine and posts ledger (`:217-268`).
- **Engine mutation.** `engine/machinery.ts#repairPartsDelayDays:540-546` (in stock 0, peak 5, otherwise 2), `#isPeakRepairSeason:549-551` (days 110–150, 270–310), `#repairDowntimeDays:554-582` (base 2/4, express −1, yard −1, floor 1), `#REPAIR_EXPRESS_MULTIPLIER:537` (1.5), `#repairQuoteCents:585-597`, `#dealerRepairQuoteCents:605-615`, `#repairValueGainCents:618-631`, `#repairNetNavCents:634-642`, `#readyTickAfterDays:645-653`, `#repairMachine:244-253`.
- **Scheduler/Night caller.** `completeReadyRepairs` (`engine/machinery-system.ts:492-533`) runs at the start of each machinery tick and clears `outOfService` when `readyTick <= clock.ticks`, emitting `REPAIR_COMPLETED`. Breakdown-paused work orders auto-resume once the machine is serviceable (`engine/scheduler/index.ts:1087-1161`), subject to TTL/window/gates.
- **Persisted state + invariants.** `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested` on `MachineState`; inventory lot quantity/value decremented; invariants enforce non-negative money and safe integers.
- **Observation/alert.** `MACHINE_BREAKDOWN` → `repair_machine` in `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1499`); `get_machinery_status` returns `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` (`tools/registry/machinery.ts:256-259`).
- **Ledger/NAV settlement.** Balanced three-way posting; `repairNetNavCents` reported but NAV itself moves once through the recomputed `resaleValueCents` and cash; no duplicate asset credit.
- **Exact source symbols.** `tools/registry/machinery-repair.ts#repairToolEntries:29`, `#repair_machine.invoke:39`, `REPAIR_YARD_LABOUR_HOURS:25`; `engine/machinery.ts#repairDowntimeDays:554`, `#repairPartsDelayDays:540`, `#repairQuoteCents:585`, `#repairNetNavCents:634`; `engine/machinery-system.ts#completeReadyRepairs:493`; `engine/labor.ts#updateWorkerDay`.
- **Evidence class.** **source-verified**; downtime/price constants are source-pinned (**committed-artifact**). No **runtime-probed** claim.

## Notes / caveats

- **F-07:** when `workerId` is empty (the common case for an owner-only farm), `worker` stays undefined, so `vendor === 'yard'` never checks `skill < 0.5` (`tools/registry/machinery-repair.ts:108`) and never calls `updateWorkerDay` for the 4 hours (`:203-216`). The yard path still requires the spare-parts lot and still halves cash, so it is an economic gate bypass rather than a total no-op.
- Express `partsStatus: 'express'` is stamped for a dealer express job even when parts are not in stock (`tools/registry/machinery-repair.ts:223-230`); downtime still includes the 5-day peak parts delay, so "express" shortens by one day but does not bypass parts (source-verified).
