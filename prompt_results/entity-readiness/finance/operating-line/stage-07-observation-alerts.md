# Stage 7 - Observation and alerts

Verdict: **Partial** (source-verified). Position, cap, available line, rollover day and standing are published; the line's live rate and an imminent-deadline alert are not.

## Evidence matrix

| Read | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Position and cap | `src/farmbench/tools/registry/finance.ts#get_credit_status`: `outstandingDebtCents`, `availableLineCents`, `operatingLine` | source-verified | Pass |
| Collateral status | `get_lender_status` borrowing base, lien/pledge fields, `creditPledgeView` | source-verified | Pass |
| Next payment/deadline | `nextDue` (upcoming obligations, 30 days), `operatingLine.rolloverDay` 275, `nextApplicationDay` | source-verified | Pass |
| Next enabling tool | `enablingTool: 'request_credit'` in status; refusals name `get_lender_status`/`borrow_operating_line` | source-verified | Pass |
| Observation finance block | `src/farmbench/engine/observe.ts#buildObservation` finance section publishes `debtCents`/`operatingLineCents` and their deltas | source-verified | Pass |
| Line's live rate | not published (only the authoritative-product `rateBps`) | source-verified | **Fail** |
| Covenant/margin alert | covenant breaches are recorded as application markers and notices; a margin call is for options/futures, not the line | source-verified | Pass |

## Trace

`get_credit_decision` inputs -> `get_credit_status` response; `buildObservation` finance section from persisted state. Read-only.

## Gaps

- `OL-1` (Medium): rate hidden.
- `OL-3` (Low): no rollover alert.
