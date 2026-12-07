# Stage 8 - Failure modes and recovery

## Verdict: partially functional

Rejections are specific and non-destructive, but fines are silently clamped to
available cash, and the pollution rider is ignored on the automation inspection
path.

## Evidence matrix

| Failure | Trigger | Result | Non-destructive? | Source | Evidence |
| --- | --- | --- | --- | --- | --- |
| Missed collection | due day passed | notice + duty charge | yes | `waste-system.ts:457-489` | source-verified |
| Expired dead stock | > 48 h (fixed 0.5 severity) | `dead_stock` inspection charge | yes | `waste-system.ts:640-659` | source-verified |
| Uncontained spill | reportable | liability + notices | yes | `waste-system.ts:496-561` | source-verified |
| Overdue notice | past 14 days | daily fine | yes | `waste-system.ts:568-626` | source-verified |
| Rider shortfall | rider not passed | full penalty charged in automation path | n/a | `automation.ts:436-447` | source-verified |
| Low cash | cash < liability | fine truncated to `max(0, cash)` | under-charged | `automation.ts:444-447` | source-verified |
| Unknown spill id | `contain_spill` | `UNKNOWN_ID` | yes | `registry/operations.ts:315-317` | source-verified |
| Already contained | repeat | `ALREADY_CONTAINED` | yes | `registry/operations.ts:318-320` | source-verified |

## Trace

- `advanceWasteInspectionNight` computes `fineCents = min(max(0, cash),
  liability)` and posts no receivable/debt for the remainder, so a large spill on
  a cash-poor farm is under-charged -> WD-03.
- It also calls `wasteInspectionOutcome` without `riderActive`/`riderCapCents`,
  so a purchased pollution rider does not reduce this path's liability ->
  WD-01.
- The Night dead-stock check uses `deadStockDeadlineHours(0.5)` rather than the
  herd's condition severity -> WD-06.
