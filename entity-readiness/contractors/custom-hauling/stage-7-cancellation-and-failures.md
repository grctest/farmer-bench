# Stage 7 — Cancellation, penalties and failure modes

**Stage verdict: Mostly functional.** The 25% penalty, −3 standing, specific codes and non-destructive rollback are live; cancelled bookings leave no receivable. The unresolved failure-mode item is CH-01 (fractional cost reaching Night) plus the missing phase-level dispatch guard (CH-08). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | Effective | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT` :71; published in market data `machinery.ts:879` and booking response :1186, :1500 | source-verified | Pass |
| `cancellationPenaltyCents` charges 25% of locked cost | Effective | `contractor-capacity.ts#cancellationPenaltyFromCostCents` :359–363 → `cancellationPenaltyCents(lockedCost, 1)` :343–354; handler `machinery.ts:1450–1451` | source-verified | Pass |
| Cancelling party standing drops by 3 | Effective / Settled | `machinery.ts#cancel_contractor_booking` :1477–1492 (`adjustReputation(..., -3, 'contractor booking cancelled')`); `reputation.ts#adjustReputation` :119–151 | source-verified | Pass |
| No grain, cash or crew-days minted on cancellation | Settled | `machinery.ts:1485–1487` removes the scheduled item; cash reduced by penalty :1480–1483; no inventory/receivable write | source-verified | Pass |
| Peak exhaustion → specific `CONTRACTOR_UNAVAILABLE` | Observable / Recoverable | `machinery.ts:1100–1109`, `:1201–1210`; failure carries `nextAvailableWeek` | source-verified | Pass |
| Missing field / wrong phase / below-quote / external labour disallowed fail specifically | Observable | `UNKNOWN_FIELD` :994–997; phase only at provider list (CH-08); `VALIDATION_ERROR` below quote :1115–1129; `EXTERNAL_LABOR_DISABLED` `dispatcher.ts:966–979` | source-verified | Partial (CH-08) |
| Harness-survivable `RangeError` with clear rebooking path | Observable | `contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` `commercial-helpers.ts:12–14`; dispatcher classifies handler throws `dispatcher.ts:1384–1407`; the public handler returns a structured code instead of throwing | source-verified | Pass |
| Cancelled recorded-only hire leaves no phantom delivery receivable | Settled | Cancellation touches only `scheduled`, `ledger`, `finance.cashCents`, `reputation` :1476–1492 | source-verified | Pass |
| Insufficient cash for penalty fails safely | Observable | `INSUFFICIENT_FUNDS` :1452–1458, booking retained | source-verified | Pass |
| Deferred / expired settlement paths | Recoverable | `coop-system.ts#settleDueContractorBookings` :417–477 — notice-id dedupe, 7-day expiry, up to 3 one-day deferrals | source-verified | Pass |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `cancel_contractor_booking` (action `cancel_booking`, phase `M/A/E`) `machinery.ts:1431–1436`; schema keys `bookingId`, `id` (and handler-only `booking_id` missing — CH-10) |
| Registration / availability predicate | `machinery.ts:1428–1435` inline entry; `registry.ts:380–429`; phase offered by `availableToolsForState` :498–517 |
| Handler | `machinery.ts:1437–1503` — find booking :1439–1449, penalty :1450–1458, ledger :1459–1475, state + reputation :1476–1492 |
| Engine mutation | `contractor-capacity.ts#cancellationPenaltyFromCostCents` :359–363; `postLedgerEntry` `machinery.ts:1459–1475`; `adjustReputation` :1477–1492 |
| Scheduler/Night caller | Not applicable to explicit cancellation; the counterpart Night path is `coop-system.ts:402–515` |
| Persisted state + invariants | Booking removed :1485–1487; ledger cash sync `invariants.ts:699–700`; no receivable account touched |
| Observation / alert | Response `{bookingId, service, fieldId, lockedCostCents, penaltyCents, cancellationPct}` :1494–1501; no recovery hint naming a rebooking tool beyond `nextAvailableWeek` from failed booking |
| Ledger / NAV settlement | Single balanced posting :1459–1475; cash debited once :1482; NAV cash `scoring.ts:508` |
| Evidence class | source-verified |

**Conclusion.** Cancellation is the strongest part of the loop. CH-01 (fractional cost) and CH-08 (phase enforcement) are the only material gaps in this stage.
