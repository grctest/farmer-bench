# Stage 8 — Repair and parts

Verdict: **Fully functional**. The full, express and yard paths are reachable through one registered tool with an exact handler surface; quotes, parts delays, downtime and condition restoration all derive from engine helpers and persisted state.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `repair_machine` registered once via `repairToolEntries` (`machinery-repair.ts:30-296`) |
| Reachable | Pass | Phase `M/A/E`; validated vendor/express/conditionGain; skill and parts gates for yard |
| Executed | Pass | Handler posts ledger, stamps `outOfService` and `readyTick`; Night returns machine to service |
| Effective | Pass | Condition restored by quote; downtime and cost respond to vendor, parts and season |
| Observable + recoverable | Pass | `repairTimeDays`, `repairVendor`, `partsStatus`, `REPAIR_COMPLETED` notice |
| Settled + durable | Pass | Balanced `repairs`/`cash` (+ `inventory` credit for consumed part); resale recomputed |
| Repeatable + economical | Pass | Rejected quote consumes nothing; a second quote after recovery works |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Quote pricing | `machinery.ts:585-597` (`repairQuoteCents`), `:537` (`REPAIR_EXPRESS_MULTIPLIER=1.5`) | `round(resale×gain/100)`, express ×1.5; `dealerRepairQuoteCents` uses current resale basis | source-verified |
| Parts delay 0/5/2 | `machinery.ts:540-546,549-551` | stocked=0; ordered peak=5; ordered baseline=2; peak days 110–150 / 270–310 | source-verified |
| Downtime 2/4 + modifiers | `machinery.ts:554-582` (`repairDowntimeDays`) | base 2 (gain≤20) or 4; +parts delay; −1 express; −1 yard; floor 1 | source-verified |
| Yard half cash + skill ≥0.5 + crew hours | `machinery-repair.ts:108-115,193-196,203-216` | skill gate, consumes a `spare-parts` lot, `costCents = quote/2`, `REPAIR_YARD_LABOUR_HOURS` | source-verified |
| Full/express/yard exposed | `machinery-repair.ts:30-296` | single `repair_machine` tool dispatches all three by `vendor`/`express` | source-verified |
| Rejected quote consumes nothing | `machinery-repair.ts:45-71,73-79,98-115,123-139,197-199` | all guards return before inventory/ledger mutation | source-verified |
| Restored condition matches quote | `machinery-repair.ts:60-65,217-233` | `conditionGainApplied = min(100, condition+gain)−condition`; `repairMachine` applies it; out of service until `readyTick` | source-verified |
| Return to field | `machinery-system.ts:493-533` (`completeReadyRepairs`) | clears `outOfService` when `readyTick <= clock.ticks` | source-verified |

## Full trace

1. **Public tool/action + schema.** `repair_machine({machineId, conditionGain=20, vendor:'dealer'|'yard', express:boolean, workerId?})` (`machinery-repair.ts:33-38`); generated schema admits keys via broad fallback set.
2. **Registration/availability.** `repairToolEntries` spread into `machineryToolEntries` (`registry/machinery.ts:635`); phase `M/A/E`.
3. **Handler.** `invokeTool` → repair handler; validates machine, gain, vendor, worker skill, spare part, cash; computes quote and downtime.
4. **Engine mutation.** `repairMachine` (`machinery.ts:244-253`) → `withRecomputedResale`; stamps downtime fields; consumes spare-parts lot; `applyEffects` posts ledger.
5. **Scheduler/Night caller.** `completeReadyRepairs` on every tick (`machinery-system.ts:155`); paused work orders auto-resume through carry-over when machine returns (scheduler design).
6. **Persisted state + invariants.** `condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, inventory parts lot.
7. **Observation/alert.** `get_machinery_status` returns all repair fields; `REPAIR_COMPLETED` notice; breakdown pause alert names `repair_machine`.
8. **Ledger/NAV settlement.** `repairs` debit / `cash` credit; `inventory` credit for yard part; condition uplift counted in NAV once (`scoring.ts:461-464`).
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

No Critical/High finding in this stage. Low-level note: `completeReadyRepairs` strips `readyTick/partsStatus/workshopJobId/expressRequested` but leaves `repairTimeDays`/`repairVendor` populated after return (`machinery-system.ts:504-511`), so status may show a historical repair vendor on an in-service cutter; cosmetic only.
