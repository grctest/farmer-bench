# 7. Cancellation, penalties and failure modes

## Scope

Verify the 25% cancellation penalty, −3 standing on cancellation, no minted grain/cash/crew-days, the documented failure paths, and that a cancelled recorded-only hire leaves no phantom delivery receivable.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | `cancel_contractor_booking` is `domain:'machinery'`, `action:'cancel_booking'`, `phase:'M/A/E'`; accepts `bookingId`/`booking_id`/`id` (schema aliases). `hire_contractor` publishes `cancellationPct:0.25` and `cancellationPenaltyCents` on booking. | `machinery.ts:2118-2165`; `hire-contractor.ts:770-780` | source-verified |
| **Reachable** | Cancellation available in M/A/E when external labour is allowed; probe cancelled a booked hauling window successfully. | `machinery.ts:2118-2125`; probe `cancellation` | runtime-probed |
| **Executed** | `cancel_contractor_booking` resolves the scheduled `contractor_booking`, calls `settleBookingForfeiture`, which computes `lockedCost * 0.25`, posts `contractor_expense`/`cash` (or `postUncoveredObligation` if cash short), removes the scheduled item, emits `CONTRACTOR_BOOKING_FORFEITED`, and calls `adjustReputation(contractor, -3)`. | `machinery.ts:2128-2165`; `coop-system.ts:808-893`; `contractor-terms.ts` | source-verified + runtime-probed |
| **Effective** | Probe: locked 28,000c → penalty 7,000c (25%); standing 50 → 47; one ledger posting; scheduled booking removed; no inventory/elevator change. `CONTRACTOR_CANCELLATION_PCT=0.25` is re-exported and read once from `contractor-terms.ts`. | probe `cancellation`; `contractor-terms.ts:1-24` | runtime-probed |
| **Observable & recoverable** | Specific codes: `CONTRACTOR_UNAVAILABLE` (peak/exhaustion or horizon), `UNKNOWN_FIELD`, `VALIDATION_ERROR` (below-quote/fractional acres/same-day), `PHASE_NOT_ALLOWED` (dispatcher), `EXTERNAL_LABOR_DISABLED` (dispatcher), `UNKNOWN_BOOKING`; each is non-destructive and carries next-action data (`nextAvailableWeek`, `enablingTool`, `get_contractor_market` hint). A zero-capacity quote does not throw through the public path: `contractorWeekQuote` returns 0 and `bookContractor` returns structured `CONTRACTOR_UNAVAILABLE`. | `hire-contractor.ts:276-405,450-666`; `contractor-capacity.ts:414-465`; `dispatcher.ts:1219-1244`; `tool-codes.ts:96-102` | source-verified |
| **Settled & durable** | Cancellation removes the row and posts the penalty once; repeat call resolves `UNKNOWN_BOOKING`; a settled booking is already removed. No receivable, inventory or drug/ticket movement is written. | `coop-system.ts:808-893`; probe `cancellation` | runtime-probed + source-verified |
| **Repeatable & economical** | Cancelling a recorded-only hire never leaves a phantom delivery; the 25% penalty is the only cost. The `contractorRate` `RangeError('CONTRACTOR_UNAVAILABLE')` exists as a pure-helper guard, but public booking paths convert exhaustion to a structured result before calling it. | `commercial-helpers.ts:16-24`; `contractor-capacity.ts:235-266,426` | source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| 25% constant | `contractor-terms.ts#CONTRACTOR_CANCELLATION_PCT` | source-verified | pass |
| Penalty formula | `contractor-capacity.ts#cancellationPenaltyCents`, `contractorForfeitureCents` | source-verified | pass |
| Cancel posts once / removes booking | `settleBookingForfeiture`; probe | runtime-probed | pass |
| Cancellation standing −3 | `CONTRACTOR_BOOKING_CANCEL_STANDING`; probe 50→47 | runtime-probed | pass |
| No grain/cash/crew minted | `settleBookingForfeiture`; probe | runtime-probed | pass |
| Failure paths specific | `CONTRACTOR_UNAVAILABLE`, `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `PHASE_NOT_ALLOWED`, `EXTERNAL_LABOR_DISABLED` | source-verified | pass |
| No phantom receivable | cancellation posts no receivable; probe | runtime-probed | pass |

## Findings

No open finding in this stage. The stale historical caveat HL-01 (immediate haul moving grain while labelled recorded-only) is not present in the current source/probe.

## Stage verdict

**Fully functional.** Cancellation, penalty, standing loss and all advertised failure paths behave as documented; cancellation is non-destructive to grain/inventory and leaves no phantom receivable.

