# Stage 9 - Settlement, ledger and NAV

**Claim under test:** one `contractor_expense` debit at rate x acres, no second charge from the enabling application, expense and crop-quality change counted by `scoreFarmRun`, +2 once, and durability across tick and year.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate entry | `hire-contractor.ts:1088-1100` | source-verified | Pass |
| Booked entry | `src/farmbench/engine/coop-system.ts:1239-1251` | source-verified | Pass |
| Locked cost | `hire-contractor.ts:605,764` | source-verified | Pass |
| Exactly once | `coop-system.ts:982-984,1260-1262` | source-verified | Pass |
| No second charge by application | `applySprayWorkOrderCore` posts only chemical/inventory and stop-breach entries (`src/farmbench/engine/crop-operations.ts:915-950,1190-1245`) | source-verified | Pass - no contractor expense |
| Expense in NAV | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Crop-quality change in NAV | inventory lot values (`scoring.ts:806-812`) | source-verified | Pass indirectly |
| +2 once | `hire-contractor.ts:1139-1153`; `coop-system.ts:1252-1279` | source-verified | Pass |
| Year-boundary durability | `dueYearIndex` persisted `hire-contractor.ts:606,635` | source-verified | Pass structurally |

## Trace

- **Public tool/action.** `hire_contractor`; settlement internal.
- **Registration and availability.** Stage 1.
- **Handler.** Immediate posts after the application; booked posts at Night.
- **Engine mutation.** Ledger, cash, scheduled removal, reputation.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Balanced entries; cash equals ledger balance.
- **Observation and alerts.** `CONTRACTOR_BOOKING_SETTLED`.
- **Ledger/NAV.** One contractor expense per job.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None beyond the shared `SP-05` (unaffordable forfeiture).
