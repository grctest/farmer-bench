# Stage 7 — Cancellation, penalties and failure modes

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Failure | Refusal | Source | Non-destructive |
|---|---|---|---|
| Peak/zero capacity | `CONTRACTOR_UNAVAILABLE` + next week | `machinery.ts:2483-2497`; `contractor-capacity.ts:409-414` | Yes |
| Missing field | `UNKNOWN_FIELD` | `machinery.ts:2089-2092` | Yes |
| Wrong phase | tool unavailable (dispatcher phase gate) | `tools/registry.ts:667-671`; `runner/dispatcher.ts` | Yes |
| Below quote | `VALIDATION_ERROR` (future only) | `machinery.ts:2346-2362` | Yes |
| No mature stand | `CROP_NOT_MATURE` + `advance_one_day` | `machinery.ts:2579-2593` | Yes |
| External labour disallowed | `EXTERNAL_LABOR_DISABLED` | `dispatcher.ts:1016-1029` | Yes |
| Cancellation | 25% forfeiture, −3 standing | `machinery.ts:3053-3104`; `coop-system.ts#settleBookingForfeiture:501-559` | Consequential, balanced |

## Trace
`cancel_contractor_booking` finds the item, computes `penaltyCents = cancellationPenaltyFromCostCents(lockedCost)` = 25% of locked cost (`contractor-capacity.ts:456-460`), refuses when cash cannot cover it (`machinery.ts:3077-3083`), then `settleBookingForfeiture` posts `contractor_expense`/`cash`, removes the item, emits a notice and applies `adjustReputation(..., -3)` (`coop-system.ts:511-557`). Expired/window-missed bookings use the same forfeiture (`914-962`), so the term cannot be dodged by waiting. All guard paths return the unchanged state before mutating. No cash, crew-day or grain mint path found.

## Verdict
**Functional with drift** — the 25%/−3 protocol is applied once; the below-quote guard is limited to future bookings (CH-03).
