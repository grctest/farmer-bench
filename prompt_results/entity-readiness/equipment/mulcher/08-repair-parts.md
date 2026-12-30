# 08 — Repair and parts

## Scope

Verify `repairQuoteCents`, `repairDowntimeDays`, express ×1.5, yard half cash with skill
≥ 0.5 and 4 crew-hours, `repairToolEntries` schema covering all three paths, non-destructive
rejection, and that restored condition/hours match the quote on return to service.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Quote prices from current NAV basis, gain, express | Pass | source-verified | `repairQuoteCents` `machinery.ts:1090–1104`; `dealerRepairQuoteCents` (NAV-consistent basis) `machinery.ts:1110–1128` |
| Parts delay 0 in stock / 5 peak season / 2 otherwise | Pass | source-verified | `repairPartsDelayDays` `machinery.ts:1045–1052` (`isPeakRepairSeason`: days 110–150, 270–310) |
| Downtime days (base 2 or 4), express −1, yard −1 | Pass | source-verified | `repairDowntimeDays` `machinery.ts:1059–1087` |
| Express +50% cash, one day faster | Pass | source-verified | `REPAIR_EXPRESS_MULTIPLIER = 1.5` (`machinery.ts:1042`) |
| Yard half cash, needs skill ≥ 0.5, 4 crew hours | Pass | source-verified | `machineRepairQuote` `labourCents = quotedCents/2` (`machinery.ts:1200–1205`); `REPAIR_YARD_LABOUR_HOURS = 4`; skill gate at `machinery-repair.ts:175–220`; `workerWithinDailyShiftCap` path via `updateWorkerDay` |
| Tool schema covers dealer / yard / express / worker / gain | Pass | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` `53–95` (closed `Type.Object`) |
| Rejection consumes no days or parts | Pass | source-verified | validation (`UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`) returns the untouched input state; inventory mutation is on a local copy until post-success |
| Already-settled replay blocked | Pass | source-verified | `settlementKey` from `repairLedgerOnceKey`; `hasLedgerOnceKey` checked before writes and `postOnceKeyedLedgerEntry` returns `ALREADY_SETTLED` |
| Return to service matches quote | Pass | source-verified | `repairMachine(machine, conditionGainApplied, costCents)` + `readyTickAfterDays(downtimeDays)` at `machinery-repair.ts:324–342`; `completeReadyRepairs` clears `outOfService` at `readyTick` (`machinery-system.ts:1122–1140`) and resumes paused orders |
| Ledger balanced (repairs = labour + parts) and cash updated | Pass | source-verified | `postOnceKeyedLedgerEntry` entries `repairs/parts` debit, `cash` credit, `inventory` credit (`machinery-repair.ts:398–430`); `assertStateInvariants(nextState)` at 448 |
| Quote readouts reconcile | Pass | source-verified | `machineRepairQuote` is the single quote used by both `repair_machine` and `shop#openRepairJob` (`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`) |

## End-to-end trace

- **Exposed:** `repair_machine` (order 46, `M/A/E`), `schedule_maintenance` (order 47),
  `manage_shop` (`openRepairJob`/`completeRepairJob`).
- **Reachable:** `repair_machine` accepts `machineId`, `conditionGain`, `vendor`, `workerId`,
  `express`; rejects a full-condition machine and a repair already pending.
- **Executed:** computes the single quote record, checks parts/cash, posts once-keyed
  ledger, writes `outOfService`/`readyTick`, stamps `repairVendor`, `partsStatus`,
  `repairResumeWorkOrderIds`.
- **Effective:** condition heals by the quoted gain (capped at 100); the machine returns to
  service at `readyTick`; paused operator-held orders resume via `completeReadyRepairs`.
- **Observable:** `MACHINE_BREAKDOWN`/`MACHINE_GROUNDED` alerts name `repair_machine`;
  `get_machinery_status` publishes `repairTimeDays`/`repairVendor`/`readyTick`.
- **Settled / durable:** one balanced ledger entry per settlement key; invariants checked.
- **Repeatable:** a second repair after return is a fresh quote; a replay of the same
  settlement is refused.

## Findings

None for repair itself.

## Outcome

Repair economics and downtime are reachable with an exact schema. **Functional.**
