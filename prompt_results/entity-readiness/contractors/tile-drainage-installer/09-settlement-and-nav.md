# Stage 9 - Settlement, ledger and NAV

**Claim under test:** one `contractor_expense` debit at rate x acres; no second charge at completion; `scoreFarmRun` counts the expense and any durable field-value change in NAV; +2 once; booking, drainage, expense and reputation survive the tick and year.

## Verdict: Partially functional

Cash and expense post once, but the durable drainage asset is not counted in NAV (`TD-03`). The ledger debit goes to `structures`, yet NAV values `state.structures[]` and priced infrastructure entries, not the ledger account, and `landMarketValueCents` ignores drainage.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate entry | `hire-contractor.ts:1088-1100` (debit `structures` when tile installed) | source-verified | Pass as an entry |
| Booked entry | `src/farmbench/engine/coop-system.ts:1239-1251` | source-verified | Pass as an entry |
| Locked cost | `hire-contractor.ts:605,764` | source-verified | Pass |
| Exactly once | `coop-system.ts:982-984,1260-1262` | source-verified | Pass |
| No second charge | completion path posts nothing else | source-verified | Pass |
| Expense/asset in NAV | `src/farmbench/engine/scoring.ts:806-880` | source-verified | Fail - `structures` bucket is `state.structures[]` + infrastructure + manure facilities (`:824-837`), not the ledger |
| Land value includes drainage | `scoring.ts:1524-1534` | source-verified | Fail - parcel market value only |
| +2 once | `hire-contractor.ts:1139-1153`; `coop-system.ts:1252-1279` | source-verified | Pass |
| Year durability | `dueYearIndex` `hire-contractor.ts:606,635`; drainage is field state | source-verified | Pass structurally |

## Trace

- **Public tool/action.** `hire_contractor`; settlement internal.
- **Registration and availability.** Stage 1.
- **Handler.** Immediate posts after install; booked at Night.
- **Engine mutation.** Ledger, cash, removal, reputation, field drainage.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Balanced entries.
- **Observation and alerts.** Settlement notice includes relief when installed.
- **Ledger/NAV.** Cash falls; no offsetting NAV asset.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-03` (Medium).
