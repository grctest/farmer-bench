# Stage 6 - Wear, service and breakdown

## Stage question

Does each milking cycle add the published wear with cold-season factor; is service due at 100 h / 500 km via `machineHoursUntilService`/`runScheduledMaintenance` at 2% + 12,000 c; is `breakdownHazard` capped at 0.6; and does `machineWorkRateFactor` slow or stop real milking throughput?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Wear per milking | `registry-livestock.ts:1830-1845` (`applyMachineWear`) | source-verified | Confirmed |
| Breakdown roll sets outOfService | `registry-livestock.ts:1846-1855` (`rollBreakdown`, `readyTickAfterDays(...,2)`) | source-verified | Confirmed |
| Service clock | `src/farmbench/engine/machinery.ts:257-264`, `:730-738` | source-verified | Confirmed |
| Maintenance cost | `machinery.ts:267-273` | source-verified | Confirmed |
| Work rate factor reduces milk | `livestock-tick-helpers.ts:536-538` | source-verified | Confirmed |
| Grounded below 40 | `machinery.ts:636`; `registry-livestock.ts:1450-1465` | source-verified | Confirmed |

## Full trace

1. **Public tools** - `schedule_maintenance`, collect.
2. **Schema** - `machineId`.
3. **Handler** - service scheduling; collect.
4. **Engine mutation** - wear, hours, liner hours, outOfService.
5. **Scheduler/Night** - maintenance; ready repairs.
6. **Observation** - condition, hours, liner hours.
7. **Ledger/NAV** - maintenance debit.
8. **Invariants** - condition bounded.

## Source-verified specifics and gaps

- The parlor's condition materially reduces milk because the herd yield helper multiplies by `machineWorkRateFactor(parlorCondition)`.
- A breakdown sets `outOfService` and the next collect is refused until repair and readiness.
- No gap found.
