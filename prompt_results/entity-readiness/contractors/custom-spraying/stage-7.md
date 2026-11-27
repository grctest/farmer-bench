# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` | `machinery.ts:2483-2497` | Yes |
| Missing field / wrong phase | `UNKNOWN_FIELD` / dispatcher phase gate | `machinery.ts:2089-2092`; `registry.ts:667-671` | Yes |
| Below quote | `VALIDATION_ERROR` (future only) | `machinery.ts:2346-2362` | Yes |
| Missing product/rate | `ENABLING_TOOL_REQUIRED` → `spray_field` | `machinery.ts:2813-2829` | Yes |
| External labour disallowed | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% + −3 | `machinery.ts:3053-3104`; `coop-system.ts:501-559` | Consequential, balanced |

## Trace
`cancel_contractor_booking` charges `cancellationPenaltyFromCostCents(lockedCost)` (`machinery.ts:3075-3077`), refuses if cash is short (`3077-3083`) and delegates to `settleBookingForfeiture`, which posts `contractor_expense`/`cash`, removes the item, emits `CONTRACTOR_BOOKING_FORFEITED` and applies −3 (`coop-system.ts:511-557`). Expired/missed-window bookings use the same forfeiture (`914-962`). A booked spray with no matching `spray_field` order is forfeited at Night (`1108-1120`), so a paid booking cannot silently expire without consequence. No chemical effect is minted on refusal paths.

## Verdict
**Functional with drift** — penalties are correct; the below-quote guard and enabling rejection are branch-limited (SP-01/SP-03).
