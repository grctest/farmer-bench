# Stage 7 — Repair and parts (`planter_8row`)

**Stage verdict: Fully functional.**

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `repair_machine` (orders 46/46.5) and `manage_shop` / `schedule_maintenance`; quote projection in `get_machinery_status`. | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Reachable | Rejections are specific and non-destructive: `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_SKILL` (yard <0.5), `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`. | `src/farmbench/tools/registry/machinery-repair.ts:99–350` | source-verified |
| Executed | `repairDowntimeDays`: base 2 (gain ≤20) / 4, plus `repairPartsDelayDays` (0 in stock, 5 peak, 2 otherwise), minus 1 express, minus 1 yard, floor 1. `repairQuoteCents` = resale×gain/100 with express ×1.5. `machineRepairQuote` returns one record (`partsCents`, `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`), yard labour half price + stocked part. | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER`, `#machineRepairQuote`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries:288–350` | source-verified |
| Effective | Repair sets `outOfService: true`, `readyTick` after downtime and condition restored via `repairMachine`/`withRecomputedResale`; paused operator-held order ids persisted in `repairResumeWorkOrderIds` and resumed by the Night completion pass; a machine under repair cannot be bound (`machineCapabilityVerdict`). | `src/farmbench/tools/registry/machinery-repair.ts:369–384`; `src/farmbench/engine/machinery.ts#repairMachine`, `#pausedWorkOrderIdsForMachine`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (completion pass) | source-verified |
| Observable | Quote record returned in result; `MACHINE_BUSY`/`REPAIR_ALREADY_PENDING` disclose state; service/breakdown notices name `repair_machine`. | `src/farmbench/tools/registry/machinery-repair.ts:466–496`; `src/farmbench/engine/machinery-system.ts:638–661` | source-verified |
| Settled | Replay guard `repairLedgerOnceKey` checked before cash or condition writes; one balanced repairs/inventory/cash posting; rejected repair debits nothing. | `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; `src/farmbench/tools/registry/machinery-repair.ts:322–334, 418–445` | source-verified |
| Durable | `outOfService`/`readyTick` survive ticks until the completion pass clears them; once-key survives replay; invariants check ledger parity. | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (call site line 269); `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| 2 or 4 days downtime + parts delay 0/5/2 | `repairDowntimeDays`, `repairPartsDelayDays` | source-verified | Pass |
| Express 1.5× and yard half cash with skill ≥0.5 and 4 crew-hours | `repairQuoteCents`, `machineRepairQuote`, repair handler skill gate, `REPAIR_YARD_LABOUR_HOURS` | source-verified | Pass |
| Rejected repair debits nothing | once-key + early returns before writes | source-verified | Pass |
| Machine under repair cannot plant | `machineCapabilityVerdict` `outOfService` | source-verified | Pass |
| Quote and condition post once | `repairLedgerOnceKey`, `withRecomputedResale` | source-verified | Pass |

## Stage findings

- None open. Shop parts lead times (`SHOP_PARTS` 1–5 days, bay hours) are an optional sequencing seam layered on the same quote; no contradiction with the repair authority.

Runtime behavior not re-probed.
