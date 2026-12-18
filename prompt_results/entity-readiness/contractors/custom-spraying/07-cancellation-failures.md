# Stage 7 - Cancellation, penalties and failure modes

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** The 25% penalty, the -3 standing hit, and the no-chemical-effect rule are implemented and replay-safe. But a booking can be cancelled *after* its bound spray already applied, paying 25% instead of 100%, and a spray that fails or queues is forfeited at the window start even though the written window extends a week.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| `CONTRACTOR_CANCELLATION_PCT = 0.25` | `src/farmbench/engine/contractor-capacity.ts:123`; mirrored literal `CONTRACTOR_BOOKING_CANCELLATION_PCT` (`src/farmbench/engine/coop-system.ts:722-723`) | source-verified | Pass |
| Penalty is 25% of locked cost | `cancellationPenaltyFromCostCents(lockedCost)` -> `round(locked × 0.25)` (`contractor-capacity.ts:496-500`); cancel tool (`src/farmbench/tools/registry/machinery.ts:2005-2006`); forfeiture (`coop-system.ts:746-748`) | source-verified | Pass |
| Standing drops 3 | `adjustReputation(..., -3, ...)` (`coop-system.ts:787-814`); committed tests CS-04 and forfeiture (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:225-248`, `tests/unit/engine/contractor-forfeiture.test.ts:79-179`) | source-verified / committed-artifact | Pass |
| No chemical effect or crew-days minted on cancel | `settleBookingForfeiture` posts only cash/payable and removes the item (`coop-system.ts:740-816`); no field write | source-verified | Pass |
| Cancel after a completed bound spray is refused or charged in full | Cancel checks only booking id/kind and cash (`machinery.ts:1992-2035`); `settleBookingForfeiture` reads only `amountCents`; no check of `boundSprayApplication` or the booking's window | source-verified | Fail (CSP-04) |
| Penalty cannot be avoided by lapse | Expiry uses the same forfeiture and accrues an unpaid payable when cash is short (`coop-system.ts:777-784`; committed test `contractor-forfeiture.test.ts:79-120`) | source-verified / committed-artifact | Pass |
| Failure path: peak exhaustion | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` (`hire-contractor.ts:558-579`) | source-verified | Pass |
| Failure path: missing field | `UNKNOWN_FIELD` (`hire-contractor.ts:285-288`) | source-verified | Pass |
| Failure path: wrong phase | `PHASE_NOT_ALLOWED` (`dispatcher.ts:1178-1192`) | source-verified | Pass |
| Failure path: below-quote rate | `VALIDATION_ERROR` with `quotedRatePerAcre` (`hire-contractor.ts:586-601`, `755-771`) | source-verified | Pass |
| Failure path: immediate use | Productless -> `ENABLING_TOOL_REQUIRED` naming `spray_field` (`hire-contractor.ts:1012-1021`); with product it is NOT rejected (CSP-02) | source-verified | Partial |
| Failure path: label/PHI/pollinator at the enabling step | `spray_field` returns `LABEL_VIOLATION` with blocks (`registry-work-orders.ts:2231-2251`); pollinator is a strict block (`work-order-label-checks.ts:265-276`) | source-verified | Pass |
| Failure path: external labour disallowed | `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:1194-1207`; `tool-codes.ts:94-100`) | source-verified | Pass |
| Retry/rebooking path | After settlement/forfeiture the item is removed, so the freed crew-days can be rebooked; a forfeiture notice names the service enabling tool when one exists (`coop-system.ts:749-751, 801-803`) | source-verified | Pass |
| Written window usable through `endDay` | Booking `dueDay = startDay` (`hire-contractor.ts:642-644`); settlement at `dueDay` (`coop-system.ts:1144-1151`); unbound spraying forfeits at that Night (`coop-system.ts:1360-1372`), while `endDay` is only used for late expiry (`coop-system.ts:1188-1215`) | source-verified | Fail (CSP-05) |

## Full trace

- **Public tool/action and schema**: `cancel_contractor_booking` (`bookingId`/`booking_id`/`id`), order 72.5, `M/A/E`; `hire_contractor`; `settleBookingForfeiture` reachable from the cancel tool and from Night.
- **Registration and availability**: cancel has no `available` predicate but is external-labour-gated at dispatch (`tool-codes.ts:94-100`).
- **Handler**: cancel invoke (`machinery.ts:1992-2035`); `settleBookingForfeiture` (`coop-system.ts:740-816`); `settleDueContractorBookings` (`:1138-1457`).
- **Engine mutation**: posting to `contractor_expense`/`cash` (or `accounts_payable`), removal from `scheduled`, notice, standing change.
- **Scheduler/Night caller**: Night expiry/deferral/forfeiture paths in `settleDueContractorBookings`.
- **Persisted state and invariants**: removal from `scheduled[]`; ledger posting; reputation record; notice ids `NOTICE-CONTRACTOR-FORFEIT-<id>`, `NOTICE-CONTRACTOR-BOOKING-EXPIRED-<id>`, `NOTICE-CONTRACTOR-BOOKING-WINDOW-MISSED-<id>`.
- **Observation/alert**: forfeiture/settlement codes map to `get_contractor_market` (`observe-alerts.ts:4408-4411`); booking card shows `cancellationPenaltyCents` (`observe-views.ts:5493-5495`).
- **Ledger/NAV settlement**: 25% debit `contractor_expense`, credit `cash`, or `postUncoveredObligation` (`coop-system.ts:752-784`).
- **Exact symbols**: `CONTRACTOR_CANCELLATION_PCT`, `CONTRACTOR_BOOKING_CANCELLATION_PCT`, `cancellationPenaltyFromCostCents`, `settleBookingForfeiture`, `settleDueContractorBookings`, `boundSprayApplication`.
- **Evidence class**: source-verified; committed-artifact for the penalty/standing tests.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass - both voluntary cancel and Night forfeiture run |
| Effective | Partial - penalty is real but can be gamed after use |
| Observable/recoverable | Partial - notices name the service tool; no spraying booking alert before the deadline |
| Settled/durable | Pass - replay-safe via item removal and notice dedupe |
| Repeatable/economical | Partial - cancellation after use makes the service 75% cheaper |

## Assessment

The penalty machinery is deterministic and replay-safe, and a cash-poor farm cannot escape the penalty by letting the booking lapse. The two material holes are temporal: the penalty is charged on the *start* day even though the window runs to `endDay` (`CSP-05`), and it is only 25% even after the spray has been delivered (`CSP-04`). Both are source-visible; neither was runtime-probed.
