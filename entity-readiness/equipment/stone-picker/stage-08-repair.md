# Stage 8 — Repair and parts

**Status: Fully functional (source-verified).** All three advertised paths are
registered with one schema, price/downtime helpers are live callers, rejected quotes
consume nothing, and restored condition matches the quote when the machine returns.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `repairQuoteCents` parts pricing, express 1.5× | source-verified | `engine/machinery.ts#repairQuoteCents` 585-597, `#dealerRepairQuoteCents` 605-615, `REPAIR_EXPRESS_MULTIPLIER=1.5` (537) | pass |
| Parts lead 0 / 5 peak / 2 baseline days; downtime 2 or 4 days | source-verified | `#repairPartsDelayDays` 540-546, `#isPeakRepairSeason` 549-551, `#repairDowntimeDays` 554-582 | pass (the prompt's "0/5/2" are *lead days*, not price) |
| Express 1.5×, yard half cash, skill ≥0.5 + 4 crew-hours | source-verified | `repair-machine.ts:162-176` (downtime), 186-196 (cost), 108-114 (skill), 24 + 203-216 (4 h labour), 241-259 (parts) | pass |
| `repairToolEntries` exposes dealer/yard/express through one exact schema | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` 29-296; fallback schema keys `machineId`, `conditionGain`, `vendor`, `express`, `workerId` | pass |
| Rejected quote consumes nothing | source-verified | validation/vendor/parts checks precede all state writes; `costCents > cash` returns original `state` at 197-199; parts inventory consumed only into local `inventory` before the cash check | pass |
| Restored condition/hours match quote at return to service | source-verified | `repairMachine` 243-253 via `withRecomputedResale`; `readyTick` at 217-233; `completeReadyRepairs` clears `outOfService` at `machinery-system.ts:492-533` | pass |

## Full trace

- **Public tool/action + exact schema.** `repair_machine` (domain `machinery`, action
  `repair`, phase `M/A/E`; keys `machineId`, `conditionGain` default 20,
  `vendor: dealer|yard`, `express`, `workerId`/`operatorId`). `repair_structure` is
  out of stone-picker scope.
- **Registration/availability.** `...repairToolEntries` spread into
  `machineryToolEntries` (`machinery.ts:635`); one registry entry per name asserted at
  `registry.ts:431-441`; dry-run wrapper applies to `machinery` domain.
- **Handler.** `repair_machine.invoke` validates gain/vendor, resolves worker skill,
  consumes a stocked `spare-parts` lot for yard repairs, computes `quotedCents` from
  the machine's current resale basis, checks cash, accrues 4 crew-hours for yard work,
  stamps `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`,
  and posts the ledger.
- **Engine mutation.** `repairMachine(machine, conditionGainApplied, cost).machine`
  recomputes condition and resale from the stable full-condition basis
  (`machinery.ts:243-253, 286-298`); engine hours are unchanged by repair; downtime is
  `readyTickAfterDays` (4 ticks/day, `machinery.ts:644-653`).
- **Scheduler/Night caller.** `completeReadyRepairs` runs at the start of every
  machinery tick (`machinery-system.ts:155`) and clears `outOfService` when
  `readyTick <= clock.ticks`, emitting `REPAIR_COMPLETED`.
- **Persisted state + invariants.** machine `condition`, `resaleValueCents`,
  `outOfService`, `readyTick`, `partsStatus`, `repairVendor`, `expressRequested`,
  `workshopJobId`; inventory lot quantity/value; worker pay/fatigue. Invariants:
  ledger balance + cash (`invariants.ts:697-700`), non-negative machine values
  (`invariants.ts:896-904`).
- **Observation/alert.** `get_machinery_status` exposes `partsStatus`,
  `repairTimeDays`, `repairVendor`, `readyTick` (`machinery.ts:257-259`); a paused
  work order with reason `machine breakdown` surfaces an alert naming both
  `repair_machine` and `activate_work_order` (`lat.md/tools.md:24`).
- **Ledger/NAV settlement.** `repairs` debit / `cash` credit for the cash quote;
  `inventory` credit for the consumed part (`machinery-repair.ts:236-262`). NAV asset
  uplift is `repairValueGainCents` (`machinery.ts:617-631`); `netNavCents` is reported
  to the agent but is not itself a settlement path.
- **Exact source symbols.** `tools/registry/machinery-repair.ts#repairToolEntries`,
  `#REPAIR_YARD_LABOUR_HOURS`; `engine/machinery.ts#repairQuoteCents`,
  `#dealerRepairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`,
  `#repairMachine`, `#readyTickAfterDays`, `#repairValueGainCents`, `#repairNetNavCents`;
  `engine/machinery-system.ts#completeReadyRepairs`.
- **Evidence class.** source-verified; no runtime probe.
