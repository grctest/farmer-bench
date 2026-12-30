# 07 — Cancellation consistency

**Question.** When a booking from each enterprise is cancelled, is the same penalty rate
applied to both?

## What works

- There is one penalty authority: `CONTRACTOR_CANCELLATION_PCT = 0.25` in
  `src/farmbench/engine/contractor-terms.ts:8` (re-exported from
  `contractor-capacity.ts` and `coop-system.ts`), with `contractorForfeitureCents`
  (`contractor-terms.ts:20`) computing `round(lockedCostCents * 0.25)`.
- `cancellationPenaltyCents` in `contractor-capacity.ts:522` and
  `cancellationPenaltyFromCostCents` in `contractor-capacity.ts:535` implement the same
  formula, and the cancellation tool computes `penaltyCents` through
  `cancellationPenaltyFromCostCents` (`src/farmbench/tools/registry/machinery.ts:2138`)
  while `settleBookingForfeiture` (`src/farmbench/engine/coop-system.ts:808`) debits the
  same amount via `contractorBookingCancellationCents`. There is no enterprise, service,
  rate or field parameter in the formula; the locked cost is the sole basis.
- The booking gate rejects any caller attempt to change the term:
  `hire_contractor` refuses a supplied `cancellationPct` that is not 0.25
  (`hire-contractor.ts:479-493`).
- Seed-1 probe (`probe-03`): two new enterprises — F-001 (40 acres) and leased F-002
  (35 acres) — booked the same week's `till`:
  - F-001: `lockedCostCents: 103600`, `cancellationPenaltyCents: 25900`, `cancellationPct: 0.25`.
  - F-002: `lockedCostCents: 90650`, `cancellationPenaltyCents: 22663`, `cancellationPct: 0.25`.
  - Cancel results: 25,900c and 22,663c, `cancellationPct: 0.25` for both; the cash delta
    is exactly the sum (48,563c); both add the same `CONTRACTOR_BOOKING_FORFEITED` notice with
    contractor standing −3 (`CONTRACTOR_BOOKING_CANCEL_STANDING`).
  - Cancelling releases the reservation: week 0 returns from `bookedCrewDays: 12` to `4`
    (seeded only), `availableCrewDays` from 6 to 9.
  - A second cancel of the same booking id returns `UNKNOWN_BOOKING` (one forfeiture per
    booking; the scheduled item is removed).
- Night lapse uses the same `settleBookingForfeiture` path (deferral exhaust, window miss,
  stale booking) so a cancellation and a lapsed window are priced identically — consistent
  with `lat.md/machinery-labor.md#Contractor capacity`.

## What is broken or missing for an AI agent

1. **The 25% term is not shown on the Morning briefing.** `get_observation`'s contractor
   block has no `cancellationPct`; an agent relying only on the briefing does not see the
   term until it has a booking (per-booking `cancellationPenaltyCents`) or calls
   `get_contractor_market`. The booking response does stamp
   `cancellationPct` / `cancellationPenaltyCents` (`hire-contractor.ts:808-816`).
2. **The `cancellationPenaltyCents` helper is dead on the live path.** It is exported
   (`src/farmbench/engine/contractor-capacity.ts:522`) and re-exported from the public
   engine surface, but no production file calls it; tests import it only to prove parity.
   `contractorCancellationPenaltyCents` (`contractor-capacity.ts:533`) is also uncalled.
   This is exactly the "published helper with no live caller" defect class the audit is
   looking for — it is not broken mathematically, but it is a second source of truth that
   can drift from `contractorBookingCancellationCents`.
3. **`_crewDays` is silently ignored** in `cancellationPenaltyCents(lockedCostCents,
   _crewDays = 1)`. That is intentional per the comment (locked cost is the one basis), but
   the signature suggests crew-day scaling to a caller; it should be removed when the
   duplicate helper is trimmed.

## How to fix

- Make `contractorForfeitureCents`/`contractorBookingCancellationCents` the one authority
  and delete `cancellationPenaltyCents` + `contractorCancellationPenaltyCents`, or change all
  live callers (`machinery.ts:2138`, `hire-contractor.ts:815`,
  `coop-system.ts:811`) to use `cancellationPenaltyCents` and delete the duplicates.
- Add `cancellationPct: CONTRACTOR_CANCELLATION_PCT` to the observation contractor block and
  to `get_machinery_status`'s contractor block so the term is visible before booking.
- No change to the 25% rate or enterprise parity; both are verified uniform.
