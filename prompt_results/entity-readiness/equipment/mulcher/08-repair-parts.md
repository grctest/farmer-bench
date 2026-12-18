# Stage 8: Repair and parts

**Stage verdict: Fully functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` has an explicit closed schema covering dealer/yard/express |
| Reachable | PASS | gates for pending/out-of-service/cash/skill/parts with codes |
| Executed | PASS | handler prices, quotes once, sets out-of-service until ready tick |
| Effective | PASS | restored condition/hours and ledger debt match the quote |
| Observable and recoverable | PASS | repairQuote/days/vendor/partsStatus returned; ALREADY_PENDING |
| Settled and durable | PASS | once-key prevents double cash/parts; resume ids persisted |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Schema:** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` → `repair_machine` with `Type.Object` schema (lines 63–91): `machineId` required; `conditionGain` (1–100, default 20); `vendor` `dealer|yard`; `workerId`; `express`. All three paths (dealer, yard, express) are admitted by one schema.
- **Economics:** `src/farmbench/engine/machinery.ts#repairQuoteCents` prices `resaleValueCents × gain/100`, express ×`REPAIR_EXPRESS_MULTIPLIER=1.5`; `repairPartsDelayDays` 0 in stock / 5 peak-season / 2 baseline (lines 997–1003); `repairDowntimeDays` base 2 (gain ≤20) or 4, plus parts delay, −1 express, −1 yard, floored at 1 (lines 1011–1039); `isPeakRepairSeason` days 110–150 and 270–310.
- **Yard path:** half cash cost with a stocked spare-parts lot, an employed worker of skill ≥0.5 and `REPAIR_YARD_LABOUR_HOURS=4` (machinery-repair.ts lines 39, 179–235, 355–367).
- **One authority + idempotency:** `machineRepairQuote` computes the quote once; `repairLedgerOnceKey`/`hasLedgerOnceKey` short-circuit a replay with `ALREADY_SETTLED` before any state write (lines 322–334); insufficient cash returns `INSUFFICIENT_CASH` with `borrow_operating_line` and consumes no days/parts (lines 342–351).
- **Completion:** `repairMachine(machine, gainApplied, costCents)` restores condition/hours; `outOfService:true` until `readyTick`; `repairResumeWorkOrderIds` captured from `pausedWorkOrderIdsForMachine` and resumed on completion.
- **Evidence class:** source-verified.

## Entity-specific checks

- `repairDowntimeDays` is 2 or 4; express 1.5×; yard half cash with skill ≥0.5 and 4 crew-hours.
- A rejected quote consumes neither days nor parts; restored condition/hours match the quote after return to service.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
