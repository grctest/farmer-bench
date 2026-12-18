# Stage 7: Repair and parts

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `repair_machine` registered once with closed input schema (`machineId`, `conditionGain`, `vendor`, `workerId`, `express`) |
| Reachable | PASS | unknown machine, pending repair, exhausted worker, skill and funds gates all state-derived |
| Executed | PASS | `machineRepairQuote` prices and `applyEffects` posts cash/repairs/parts once |
| Effective | PASS | condition, NAV, `outOfService`, `readyTick`, `repairResumeWorkOrderIds` persist; bound orders resume |
| Observable and recoverable | PASS | status exposes `readyTick`, `repairTimeDays`, `partsStatus`, `repairVendor`; codes `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_SKILL`, `NO_OPERATOR` |
| Settled and durable | PASS | `lastRepairKey` idempotency, canonical `withRecomputedResale`, invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Quote authority | `src/farmbench/engine/machinery.ts#repairQuoteCents` (base `max(1, round(resale × gain/100))`, express ×`REPAIR_EXPRESS_MULTIPLIER` 1.5); `#dealerRepairQuoteCents` uses NAV basis; `#repairNetNavCents = repairValueGainCents − cost` | source-verified |
| Downtime/parts | `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` (days 110–150, 270–310), `#readyTickAfterDays` (4 ticks/day) | source-verified |
| One quote record | `src/farmbench/engine/machinery.ts#machineRepairQuote` returns `{partsCents, labourCents, days, vendor, resumeWorkOrderIds, conditionGainApplied, totalCents}`; yard labour = half cash quote, yard parts = stocked part value | source-verified |
| Tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` → `repair_machine`: gate on `REPAIR_ALREADY_PENDING`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL` (yard hand skill ≥0.5, 4 crew-hours `REPAIR_YARD_LABOUR_HOURS`); `pausedWorkOrderIdsForMachine` builds the resume list | source-verified |
| Ledger | `registry/machinery-repair.ts` lines 423–435 post `partsCents + labourCents` to `repairs` debit and cash/parts legs; `withRecomputedResale` writes condition/NAV; `lastRepairKey`/`lastRepairTick` prevent double charging | source-verified |
| Resume | Night completion pass (`src/farmbench/engine/machinery-system.ts#completeReadyRepairs`) clears `outOfService` and resumes exactly the persisted list; scheduler breakdown recovery handles anything not resumable | source-verified |

## Entity-specific checks

- Express multiplies the quote by 1.5 and saves one day; yard repair halves the cash labour leg and requires a stocked part plus a skilled hand, floored at one day.
- NAV debits the true cost once; a second claim on a pending repair is refused non-destructively.

## Findings

- No stage-specific finding.

Back to the [index](README.md).
