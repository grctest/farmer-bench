# Stage 9 - Settlement, ledger and NAV

**Claim under test:** one `contractor_expense` debit at rate x acres; the enabling planting does not charge a second time; `scoreFarmRun` counts the expense and the resulting stand/seed drawdown; +2 once; booking, stand, expense and reputation survive the tick and year.

## Verdict: Fully Functional

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate entry | N/A - immediate plant is rejected; booking only | source-verified | Pass by construction |
| Booked entry | `src/farmbench/engine/coop-system.ts:1239-1251` | source-verified | Pass |
| Locked cost | `hire-contractor.ts:605` | source-verified | Pass |
| Exactly once | `coop-system.ts:982-984,1260-1262` | source-verified | Pass |
| No second charge by `plant_field` | seed/inventory entries only; no contractor expense | source-verified | Pass |
| Expense in NAV | `src/farmbench/engine/scoring.ts:806-880,1320-1377` | source-verified | Pass |
| Stand and seed drawdown in NAV | growing-crop value `scoring.ts:806-880` (`crops.growing`) and inventory | source-verified | Pass |
| +2 once | `coop-system.ts:1252-1279` | source-verified | Pass |
| Year durability | `dueYearIndex` `hire-contractor.ts:606,635` | source-verified | Pass structurally |

## Trace

- **Public tool/action.** `hire_contractor`, `plant_field`.
- **Registration and availability.** M/A/E.
- **Handler.** Booking; Night settlement after the bound plant.
- **Engine mutation.** Ledger, cash, removal, reputation.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Balanced entries; stand persists.
- **Observation and alerts.** `CONTRACTOR_BOOKING_SETTLED`.
- **Ledger/NAV.** One contractor expense.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
