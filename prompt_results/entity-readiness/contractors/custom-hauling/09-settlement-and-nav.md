# Stage 9 - Settlement, ledger and NAV

**Claim under test:** one `contractor_expense` debit at rate x acres; the separate delivery path posts its own freight/receivable once and never double-charges the hire; `scoreFarmRun` counts the expense and any real inventory change; +2 applies once; booking, expense and delivered grain survive the tick and year.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate entry | `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Booked entry | `src/farmbench/engine/coop-system.ts:1239-1251` | source-verified | Pass |
| Locked cost | `hire-contractor.ts:605,764` | source-verified | Pass |
| Exactly once | `coop-system.ts:982-984,1260-1262` | source-verified | Pass |
| Delivery path separate | `src/farmbench/tools/registry/logistics.ts:955+` (`haul_load`) posts freight and buyer storage independently | source-verified | Pass |
| No double charge | the hire path posts no freight/receivable; the delivery path never reads the hire | source-verified | Pass |
| Expense in NAV | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| +2 once | `hire-contractor.ts:1139-1153`; `coop-system.ts:1252-1279` | source-verified | Pass |
| Year durability | `dueYearIndex` `hire-contractor.ts:606,635` | source-verified | Pass structurally |

## Trace

- **Public tool/action.** `hire_contractor`; settlement internal.
- **Registration and availability.** Stage 1.
- **Handler.** Immediate posts; booked at Night.
- **Engine mutation.** Ledger, cash, scheduled removal, reputation.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Balanced entries.
- **Observation and alerts.** `CONTRACTOR_BOOKING_SETTLED` explicitly says recorded only and lists the delivery tools.
- **Ledger/NAV.** One expense; no inventory.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
