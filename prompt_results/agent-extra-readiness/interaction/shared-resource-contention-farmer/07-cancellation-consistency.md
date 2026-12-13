# Stage 7 - Cancellation consistency: is the same penalty applied to every enterprise?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity`: `CONTRACTOR_CANCELLATION_PCT` is 0.25, forfeited on a locked booking cancelled before use. The prompt asks whether the penalty is the same regardless of enterprise.

## What the code does

- `cancel_contractor_booking` (`src/farmbench/tools/registry/machinery.ts:1994-2055`) finds the `contractor_booking` item by id, computes
  `cancellationPenaltyFromCostCents(item.amountCents)` (`:2026-2027`), refuses with `INSUFFICIENT_FUNDS` when cash cannot cover it (`:2028-2034`), then calls
  `settleBookingForfeiture` (`:2035-2040`).
- `cancellationPenaltyFromCostCents` -> `cancellationPenaltyCents(lockedCost, 1)` -> `round(lockedCost * CONTRACTOR_CANCELLATION_PCT)` (`contractor-capacity.ts:456-476`).
- `settleBookingForfeiture` (`coop-system.ts:582-640`) independently computes the same penalty, posts `contractor_expense` debit / `cash` credit when affordable, removes the booking, adds a notice and applies a reputation hit.
- `hire_contractor` rejects a caller-supplied `cancellationPct` other than 25% (`hire-contractor.ts:462-477`), so the term cannot be negotiated.
- `CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25` in `coop-system.ts:562` duplicates the constant; its only reader is `tests/unit/w4-marketing.test.ts:236`.

## What works

One rule, one percentage, applied identically by the cancel tool and the lapse path; the tool pre-checks affordability, and the booking's enterprise/field plays no role in the penalty. The user cannot change the term. This part of the lens passes.

## What is broken or missing

- The duplicated constant is a drift risk (F3, low): the live code delegates to `contractor-capacity`, but `coop-system` still exports a second 0.25 that a future caller could use.
- `cancellationPenaltyFromCostCents` calls `cancellationPenaltyCents(cost, 1)` - treating cents as a per-day rate and 1 as crew days. Arithmetically it is 25% of cost, but the parameterization is confusing and would silently change if the helper's formula changed.
- On the lapse path an unaffordable forfeiture removes the booking and hits standing with no cash posting (`coop-system.ts:591-625`), while the cancel tool refuses. Same penalty amount, different enforcement (documented in the comment, still an inconsistency an agent can hit by waiting).

## How to fix

Delete `CONTRACTOR_BOOKING_CANCELLATION_PCT` (or make both delegate to one exported constant), add a dedicated `cancellationPenaltyForLockedCostCents` rather than the `(cost, 1)` trick, and decide whether the lapse path should also book an unpaid obligation instead of silently skipping the cash leg.

## Runtime status

Not re-probed.
