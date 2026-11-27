# Stage 8 — Repair and parts

A broken mulcher must be repairable by three priced paths (dealer, express, yard)
with an exact schema, non-destructive rejection, and restored condition after
downtime. This stage is functionally complete.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `repairQuoteCents` prices `resaleValue × gain / 100`, express ×1.5 | `machinery.ts#repairQuoteCents` (585-597), `#REPAIR_EXPRESS_MULTIPLIER` (537) | source-verified | Effective |
| Parts delay 0 in stock / 5 peak / 2 baseline | `machinery.ts#repairPartsDelayDays` (540-546), `#isPeakRepairSeason` (549-551) | source-verified | Effective |
| Downtime base 2 or 4 days, minus express and yard | `machinery.ts#repairDowntimeDays` (554-582) | source-verified | Effective |
| Express 1.5×, yard half-cash + skill ≥0.5 + 4 crew-hours | `tools/registry/machinery-repair.ts:108-114,162-216` | source-verified | Effective |
| `repairToolEntries` exposes `repair_machine` with exact schema keys | `machinery-repair.ts:29-295`; schema keys `conditionGain`, `vendor`, `express`, `workerId`, `machineId` in `input-schema-fallbacks.json` | source-verified | Exposed |
| Rejected quote consumes no cash, days or parts | `machinery-repair.ts:52-71,93-116,123-157,197-199` (all returns precede mutation) | source-verified | Recoverable |
| Downtime elapses and machine returns to service | `machinery-system.ts#completeReadyRepairs` (493-533), `readyTickAfterDays` (machinery.ts:645-653) | source-verified | Executed / Settled |
| `shop` path shares the same quote/downtime helpers | `engine/shop.ts:262-271` | source-verified | Effective |

## Full trace

- **Public tool/action + exact schema.** `repair_machine` (`domain: machinery`,
  `action: repair`, phase `M/A/E`), generated closed schema admits all three
  paths (`vendor: 'dealer'|'yard'`, `express`, `conditionGain`, `workerId`);
  `repair_structure` (order 46.5) is out of mulcher scope.
- **Registration / availability predicate.** `repairToolEntries` spread into
  `machineryToolEntries` (`tools/registry/machinery.ts:635`); one name in
  `TOOL_REGISTRY` (uniqueness asserted at `registry.ts:432-441`), phase `M/A/E`.
- **Handler.** `repair_machine.invoke` validates machine id, positive gain,
  vendor enum, operator skill/availability (yard), spare-parts lot (yard),
  cash; computes `quotedCents` via `dealerRepairQuoteCents` and charges half for
  yard (`machinery-repair.ts:39-199`). All rejection paths return before any
  state mutation.
- **Engine mutation.** `repairMachine` restores `condition` and recomputes
  `resaleValueCents` (`machinery.ts:244-253`); the tool stamps
  `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`,
  `partsStatus`, `workshopJobId` (217-233). Inventory part is consumed only on
  the OK path (117-157).
- **Scheduler / Night caller.** `completeReadyRepairs` clears `outOfService`
  once `readyTick <= clock.ticks` and emits `REPAIR_COMPLETED`
  (`machinery-system.ts:493-533`); `runScheduler` re-activates queued work after
  repair (documented in `lat.md/scheduler.md` and `observe.ts` recovery alerts).
- **Persisted state + invariants.** Machine condition/hours/resale and inventory
  part quantities survive ticks; `assertStateInvariants` verifies non-negative
  inventory and money.
- **Observation / alert.** `repair_machine` named in breakdown alerts
  (`observe-alerts.ts:1499`), `partsStatus`/`readyTick` exposed by
  `get_machinery_status` (`machinery.ts:256-259`).
- **Ledger / NAV settlement.** `repairs` debit; `cash` credit for quoted amount
  plus `inventory` credit for the consumed part (`machinery-repair.ts:236-262`);
  NAV rises with restored `resaleValueCents`, and `netNavCents` is reported for
  audit (277-281).
- **Exact symbols:** `repairToolEntries`, `repair_machine`, `repairQuoteCents`,
  `repairDowntimeDays`, `repairPartsDelayDays`, `readyTickAfterDays`,
  `completeReadyRepairs`, `repairMachine`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS (dealer needs cash; yard needs parts + skill) ·
Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS.

**Stage verdict: fully functional.** No finding is raised. One Low note recorded
in MUL-012: the published `fullConditionValueCents`-based quote and the charged
`resaleValueCents`-based quote are both returned, which is deliberate audit
transparency but a naming drift against the prompt's single "repairQuoteCents"
description.
