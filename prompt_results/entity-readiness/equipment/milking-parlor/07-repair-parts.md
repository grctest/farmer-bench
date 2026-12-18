# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `repairDowntimeDays` = 2 or 4 base + parts delay 0 in stock / 5 peak / 2 otherwise − express 1 − yard 1, floor 1 | `engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified | Pass |
| Express costs 1.5×; yard repair half cash with skill ≥0.5 and 4 crew-hours | `machinery.ts#repairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER = 1.5`; `tools/registry/machinery-repair.ts#repairToolEntry` lines 40, 179, 225, 355–361 | source-verified | Pass |
| Rejected repair debits nothing | `repairToolEntry` rejection branches return before `postOnceKeyedLedgerEntry` (lines 98–351) | source-verified | Pass |
| No cow is milked while downtime is active | `collectLivestock` lines 1435–1451 refuses `outOfService`/`laidUp`/`condition < GROUNDED_CONDITION` with `MACHINE_OUT_OF_SERVICE` and `repair_machine` hint; `machinery-system.ts#completeReadyRepairs` clears at `readyTick` | source-verified | Pass |
| Quote and condition change post once | `repairToolEntry` uses `repairLedgerOnceKey`, `hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`, `ALREADY_SETTLED`, `REPAIR_ALREADY_PENDING`; `assertStateInvariants(nextState)` | source-verified | Pass |
| `repairToolEntries` is the single registry source for `repair_machine` | `tools/registry/machinery-repair.ts#repairToolEntries`; aliased into `machineryToolEntries` at `machinery.ts:1608` | source-verified | Pass |

## Complete trace

- **Tool/action/schema.** `repair_machine` (`machinery`, `repair`, `M/A/E`) with a hand-written `inputSchema`: `machineId`, `conditionGain` (1–100, default 20), `vendor` (`dealer`/`yard`), `workerId`, `express`. Single registry entry; `TOOL_REGISTRY` uniqueness holds.
- **Registration/availability.** `repairToolEntries` constants and `machineryToolEntries` spread; available in `M/A/E`; `get_machinery_status` discloses `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`.
- **Handler/mutation.** Resolves machine; refuses full condition, a pending repair, bad vendor, unknown/exhausted/low-skill worker (`INSUFFICIENT_SKILL` for yard), missing spare-parts lot (`PARTS_UNAVAILABLE`), or insufficient cash. Computes `machineRepairQuote` (parts + labour + days + vendor + resume ids), checks once-key, calls `repairMachine(machine, conditionGainApplied, costCents)`, stamps `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`, and posts `repairs` debit = `quote.totalCents`, `cash` credit = `quote.labourCents`, `inventory` credit = `quote.partsCents`. `publishedQuoteCents` is full-condition audit-only; the charged quote is current-resale NAV-consistent.
- **Scheduler/Night.** `machinery-system.ts#completeReadyRepairs` restores the machine at its ready tick and resumes exactly `repairResumeWorkOrderIds`; `pausedWorkOrderIdsForMachine` rewrites the list at quote time so a stale list cannot resume orders the new job never paused.
- **Persisted state/invariants.** `MachineState.condition`/`resaleValueCents` via `withRecomputedResale`, `outOfService`, `readyTick`, `repair*`, `workshopJobId`, `repairResumeWorkOrderIds`; worker `payAccruedCents`/fatigue for yard labour; one ledger once-key journal row.
- **Observation/alert.** `MACHINE_OUT_OF_SERVICE` from collect with enabling tool; `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH` codes all specific and non-destructive; status publishes downtime fields.
- **Ledger/NAV.** One balanced once-keyed posting; `repairNetNavCents` reported; cash derived from `accountBalanceCents(settlement.ledger, 'cash')`.
- **Repeat/economical.** A second identical repair on the same state returns `ALREADY_SETTLED`/`REPAIR_ALREADY_PENDING` and moves no cash or parts; retries after downtime allow milking to resume. No runtime probe.

Back to [pack index](README.md).
