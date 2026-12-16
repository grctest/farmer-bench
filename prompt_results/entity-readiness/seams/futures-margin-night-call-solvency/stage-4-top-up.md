# Stage 4: Top-up

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `deposit_futures_margin` (markets) | `src/farmbench/tools/registry/markets.ts:1355` |
| Reachable | Known position and sufficient cash | `market-system.ts:1271-1283` |
| Executed | Posts `margin` debit / `cash` credit and raises `marginCents` | `market-system.ts:1284-1327` |
| Effective | Clears the call only when post-deposit equity reaches the floor | `market-system.ts:1301-1326` |
| Observable | Returns the new margin balance | `market-system.ts:1339-1344` |
| Settled | One balanced ledger entry per deposit | `market-system.ts:1284-1300` |
| Repeatable | No once key: each deposit is a distinct cash transfer | same |

## Trace and notes

- **F-01 (Medium):** the cure deadline is day-scoped. `marginCallDeadlineDay = clock.day + 3` with `marginCallYearIndex = clock.yearIndex` (`market-system.ts:1386-1387`), while overdue is `yearIndex !== callYear || day >= deadline` (`:1371-1374`). A call on day 364 or 365 is therefore immediately overdue on day 1 of the next year instead of receiving three days.
- **F-02 (Medium):** a market recovery does not clear the call. When `equity >= floor` the pass simply `continue`s (`:1369-1370`) and leaves `marginCallDeadlineDay` on the position; a later dip reuses the stale deadline and can liquidate at once.
- A deposit larger than the shortfall is accepted (only capped by cash), which is not a defect but means the recorded margin can exceed the floor.

Findings: F-01, F-02.
