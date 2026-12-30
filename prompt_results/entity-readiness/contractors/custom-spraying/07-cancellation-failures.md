# Stage 7 — Cancellation, penalties and failure modes

Status: **functional for the 25% forfeiture, −3 standing, single-shot posting and specific rejection codes**. The failure surface has two material gaps: `spray_field` does not validate `bookingId` at creation (F4), and a spraying booking that reaches its due Night without a completed bound application is forfeited immediately with no awaiting-enablement deferral (F10).

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Cancellation rate | `CONTRACTOR_CANCELLATION_PCT = 0.25`; `contractorForfeitureCents(lockedCost) = round(lockedCost × 0.25)` | source-verified |
| Cancel tool | `cancel_contractor_booking` finds the `contractor_booking` row and calls `settleBookingForfeiture` | source-verified |
| Standing hit | `CONTRACTOR_BOOKING_CANCEL_STANDING = -3`, applied once via `adjustReputation(..., COUNTERPARTY.contractor, -3, reason, clock)` | source-verified |
| Cash posting | If cash covers the penalty: `contractor_expense` debit / `cash` credit; otherwise `postUncoveredObligation` records `accounts_payable` so lapsing is never cheaper than paying | source-verified |
| No state minting | Cancelling removes the scheduled row and posts the penalty/standing; no field, pest, chemical or crop mutation | source-verified |
| Stale / lapsed window | Night: `now − dueStamp > 7` or 3 deferrals/cash shortfalls → `settleBookingForfeiture` plus `CONTRACTOR_BOOKING_EXPIRED`/`CONTRACTOR_BOOKING_WINDOW_MISSED` notices | source-verified |
| No matching application | A booked `spraying` window that reaches Night without a completed `boundSprayApplication` is forfeited (25% + −3) with `CONTRACTOR_BOOKING_FORFEITED` | source-verified |
| No awaiting-enablement deferral | `deferAwaitingEnablement` is applied to plant/drill only; spraying goes straight to forfeiture on the due Night (F10) | source-verified |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` (non-destructive; no capacity or cash created); `hire_contractor` appends a `NOTICE-CONTRACTOR-REFUSAL-*` notice | source-verified |
| Missing field / unknown service | `UNKNOWN_FIELD` / `UNKNOWN_SERVICE` | source-verified |
| Wrong phase | Dispatcher phase gate (`PHASE_NOT_ALLOWED`) because `hire_contractor` is M/A/E | source-verified |
| Below-quote rate | `VALIDATION_ERROR` with `quotedRatePerAcre` | source-verified |
| Immediate use | Productless immediate spraying returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'`; no durable notice is appended | source-verified |
| Label/PHI/pollinator block | `spray_field` returns `LABEL_VIOLATION` / `PRECONDITION_FAILED` / `PPE_REQUIRED`; the booking remains and can be retried or cancelled | source-verified |
| External labour disallowed | `hire_contractor` is removed from `availableToolsForState` and the entry's `available` predicate denies it | source-verified |
| Retry/rebook path | A failed booking attempt writes no state; capacity and cash remain; an agent can re-quote, book another week, or cancel a locked booking | source-verified |
| Mistyped booking id | `spray_field` writes the id without validation; Night forfeits the real booking after a completed spray (F4) | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `cancel_contractor_booking` (`bookingId`), `hire_contractor`, `spray_field`. |
| Registration / availability predicate | All M/A/E; `hire_contractor` also requires external labour. |
| Handler | `cancel_contractor_booking` in `machinery.ts`; `settleBookingForfeiture` in `coop-system.ts`; refusal paths in `hire-contractor.ts`. |
| Engine mutation | `settleBookingForfeiture`: ledger or obligation; `scheduled` filter; notice; `adjustReputation` (−3). `settleDueContractorBookings` handles expiry/deferral/window. |
| Scheduler / Night caller | `runNightDomainPasses` → `settleDueContractorBookings`. |
| Persisted state & invariants | `scheduled` loses the row; `NOTICE-CONTRACTOR-FORFEIT-<id>`, `NOTICE-CONTRACTOR-BOOKING-EXPIRED-<id>` stable; ledger balanced; composite identity still passes. |
| Observation / alert | `CONTRACTOR_UNAVAILABLE` maps to `get_contractor_market`; forfeiture notice carries the service's enabling tool (`spray_field`). There is no pre-due spraying booking alert (F3). |
| Ledger / NAV settlement | `contractor_expense`/`cash` post once; the scheduled liability is removed; the penalty is visible through cash/expense in NAV. |
| Exact source symbols | `engine/contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT`, `#CONTRACTOR_BOOKING_CANCEL_STANDING`, `#contractorForfeitureCents`; `engine/contractor-capacity.ts#cancellationPenaltyCents`; `engine/coop-system.ts#settleBookingForfeiture`, `#settleDueContractorBookings`, `#deferAwaitingEnablement`; `tools/registry/machinery.ts` (`cancel_contractor_booking`); `engine/labour-management.ts#externalLaborAllowed`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `engine/state/invariants-extra.ts#assertScheduledItems`. |
| Evidence class | source-verified |

## Notes

- `settleBookingForfeiture` uses unique/stable notice ids and `settleDueContractorBookings` skips items whose `NOTICE-CONTRACTOR-BOOKING-<id>` already exists, so a replay cannot double-post.
- On cancellation the standing delta applies even if the farm cannot pay immediately; the unpaid penalty is recorded as accounts payable.
- The forfeiture notice for a spraying booking carries `enablingTool: 'spray_field'` via `contractorServiceEnablingTool`.
- An agent that completes a `spray_field` with a typo'd `bookingId` gets the crop effect and then loses the real booking to forfeiture (F4); validation should occur before the chemical is consumed.
- A productless immediate `hire_contractor` refusal returns `ENABLING_TOOL_REQUIRED` in the tool payload but does not append a notice; `buildObservation` will not surface it on the next read (F3).
