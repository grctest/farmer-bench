# Stage 7: Repair and parts

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` at 46/46.5 with a closed `inputSchema`; `manage_shop` seam present |
| Reachable | PASS | broken/grounded machine triggers paused-order alert naming `repair_machine` |
| Executed | PASS | handler computes one quote record, checks once-key, posts ledger and stamps downtime |
| Effective | PASS | 2/4 days + 0/5/2 parts delay, express 1.5×, yard half-cash with skill/crew gate |
| Observable and recoverable | PASS | specific refusals; `repairResumeWorkOrderIds` resumes exactly the paused orders |
| Settled and durable | PASS | `repairs` debit equals `partsCents + labourCents`; cash/inventory credits balance; invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action and schema.** `repair_machine` (`machinery-repair.ts#repairToolEntries`, order 46, phase `M/A/E`, domain `machinery`) with `machineId`, `conditionGain` (integer 1–100, default 20), `vendor: 'dealer'|'yard'`, `workerId`, `express`. Description advertises dealer queue + parts lead, express +50%/one day faster, yard half-cash with skill gate.
- **Registration / availability.** `repairToolEntries` is a separate registry assembled into `TOOL_REGISTRY` (no shadow copy in `machineryToolEntries`); provider-visible; shop seam `shop.ts#openRepairJob`/`#completeRepairJob` shares the same quote engine.
- **Handler checks.** Unknown machine, full condition, `REPAIR_ALREADY_PENDING` while `outOfService` with future `readyTick`, bad vendor, yard worker employment/injury/illness/fatigue and **skill ≥ 0.5** (`INSUFFICIENT_SKILL`), stocked `spare-parts` lot for yard (`PARTS_UNAVAILABLE`), `ALREADY_SETTLED` via `repairLedgerOnceKey`, and `INSUFFICIENT_CASH` — all return **before** any state write, so a rejected repair debits nothing (lines 92–351). Yard labour `REPAIR_YARD_LABOUR_HOURS = 4` is charged through `updateWorkerDay` (lines 356–367) or owner workload (lines 392–414).
- **Engine math.** `src/farmbench/engine/machinery.ts#repairPartsDelayDays` = 0 in stock / 5 peak / 2 otherwise; `isPeakRepairSeason` = days 110–150 or 270–310; `repairDowntimeDays` = base 2 (gain ≤20) or 4 + parts delay − express(1) − yard(1), floor 1 (lines 997–1039); `repairQuoteCents` charges `resale × gain / 100` with express ×`REPAIR_EXPRESS_MULTIPLIER = 1.5` (lines 1042–1054); `machineRepairQuote` returns parts/labour/days/vendor/`resumeWorkOrderIds`, with yard labour at half price plus the stocked part (lines 1129–1172).
- **Mutation / settlement.** `repairMachine` restores condition through `withRecomputedResale`; handler sets `outOfService: true`, `readyTick`, `repairResumeWorkOrderIds` (rewritten every job, so a stale list cannot resume orders the new job never paused). `postOnceKeyedLedgerEntry` debits `repairs = quote.totalCents` and credits `cash = labourCents` plus `inventory = partsCents`; `cash = accountBalanceCents(ledger,'cash')`; `assertStateInvariants(nextState)` (lines 369–463).
- **Night / observation.** `createMachinerySystem`'s completion pass resumes exactly `repairResumeWorkOrderIds` via `pausedWorkOrderIdsForMachine`; a machine under repair cannot plant because `machineCapabilityVerdict` checks `outOfService`/`readyTick` and grounded state.
- **Exact symbols / evidence.** `machinery.ts#repairDowntimeDays`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`, `machinery-repair.ts#repairToolEntries`, `ledger.ts#postOnceKeyedLedgerEntry`/`#repairLedgerOnceKey`. **Source-verified.**

## Entity-specific checks

- Peak planting (days 110–150) is exactly the 5-day parts-delay window, so a mid-window breakdown at 9 ac/h costs days of high-value capacity.
- Quote and condition change post once through the ledger; a second identical call returns `ALREADY_SETTLED`/`REPAIR_ALREADY_PENDING` with no cash movement.

## Findings

None open at this stage.

Back to the [pack index](README.md).
