# Cancellation

Checks the published 25% cancellation term, single-charge idempotency and the standing effect.

## Documented intent
- `lat.md/machinery-labor.md#Contractor capacity`: late cancellation charges a single published penalty and adjusts counterparty standing.

## Current source
- `CONTRACTOR_CANCELLATION_PCT = 0.25` in the engine and `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25` in `coop-system.ts`; `cancellationPenaltyCents` = `Math.round(rate * crewDays * 0.25)`. `[source-verified]` (`contractor-capacity.ts:102,440,450`; `coop-system.ts:481`).
- `hire_contractor` refuses a caller-supplied `cancellationPct` other than 0.25 with a `VALIDATION_ERROR` echoing the published term. `[source-verified]` (`machinery.ts:2286–2301`).
- `cancel_contractor_booking` calls `settleBookingForfeiture` once, charges the booked cost at 25% and emits `NOTICE-CONTRACTOR-FORFEIT-*`. `[source-verified]` (`machinery.ts:3129–3144`; `coop-system.ts`).

## Gap
- **CG-7 (still open, Low):** the tool result reports penalty and standing effect but not the notice id or a reason field, so an agent cannot tie the cash charge to the standing change from tool data alone. `[source-verified]`.

## Resolved
- Earlier "15% engine vs 25% tool" split: **fixed** — both constants are 0.25. `[source-verified]`.

## Verdict
Penalty correctness: **pass**. Disclosure: **minor gap**.
