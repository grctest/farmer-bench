# Stage: cancellation and reputation

Design intent read from `lat.md/machinery-labor.md` (Contractor capacity:
"`CONTRACTOR_CANCELLATION_PCT` is 0.25, forfeited on a locked booking
cancelled before use"), `lat.md/community-welfare.md` (Counterparty
reputation, Community standing) and `lat.md/finance.md` (Ledger).

## Cancellation

`#cancellationPenaltyCents` (`contractor-capacity.ts:456-467`) is
`round(rateCents * crewDays * 0.25)`; `#cancellationPenaltyFromCostCents`
(472-476) applies it to the locked cost. The `ContractorBooking` doc
(266-281) deliberately does not carry a forfeiture field - callers derive it,
so a caller offer cannot change the term.

Two paths settle it:

1. **Agent cancel** - `src/farmbench/tools/registry/machinery.ts`
   `cancel_contractor_booking` (order 72.5, 1991-2045). It finds the scheduled
   item by id and kind, computes the penalty from `amountCents`, refuses with
   `INSUFFICIENT_FUNDS` (enabling `borrow_operating_line`) when cash is short
   (2015-2024), then calls `settleBookingForfeiture`.
2. **Night expiry** - `src/farmbench/engine/coop-system.ts` `#settleDueContractorBookings`
   (967-1282): a booking more than 7 days stale, or 3 deferrals while
   unaffordable (991-1015), or past its written window (1017-1044), also calls
   `settleBookingForfeiture`.

`#settleBookingForfeiture` (582-640) posts a balanced
`contractor_expense` debit / `cash` credit **only when cash covers it**,
removes the item, appends `NOTICE-CONTRACTOR-FORFEIT-<id>`, and applies -3
contractor standing. A notice-id guard (`NOTICE-CONTRACTOR-BOOKING-<id>`,
line 983-984) keeps settlement single-shot.

## Reputation mechanics

`src/farmbench/engine/reputation.ts`:

- bounded 0..100 (`REPUTATION_MIN_SCORE`/`MAX`, 83-85), default 50 (71);
- `#adjustReputation` (208-260) is deterministic, clamps, stamps year/day and
  de-duplicates negative regulator hits per violation day (221-236);
- `#reputationPriceMultiplier` (109-112) is `0.95 + score/1000` (0.95-1.05);
- `#reputationTermsMultiplier` (115-117) is `0.9 + score/500` (0.9-1.1);
- `#reputationBand` (99-106) steps at 85/65/35/15.

Contractor-specific movement: `#hire_contractor` applies +2 on an honoured
immediate job (`hire-contractor.ts:1138-1153`); a booked settlement applies +2
(`coop-system.ts:1252-1279`); any forfeiture applies -3. The capacity effect
is `0.8 + score/250` as described in
[stage-capacity.md](stage-capacity.md) / `contractor-capacity.ts:499-514`.

`get_reputation` (`src/farmbench/tools/registry/community.ts:417-470`) returns
the counterparty record with band, and for `neighbour:<id>` merges the
neighbour standing view. Neighbour standing is a separate store:
`#adjustNeighbourStanding` (`community.ts:570-597`) clamps 0..100 and stamps
the interaction day; `#communityStandingMultiplier` (142) prices neighbour
terms. Only `postCustomWorkStanding` writes both stores together for custom
work. Contractor capacity reads the counterparty score, never neighbour
standing, so a neighbour dispute does not shrink contractor crews.

## Observations

- The cancellation term is consistent across the tool, the Night path and the
  booking spec (25%).
- F-09-07: when cash is short, the Night expiry path removes the booking and
  docks standing but posts **no** penalty; the agent cancel path instead
  refuses. The docstring says this is deliberate (never post negative cash),
  but the unpaid forfeiture is forgiven rather than deferred, so a zero-cash
  farm escapes a 25% liability that a solvent farm pays. Classified Low
  because it is bounded and documented, but it is an asymmetric outcome.
- Standing moves are idempotent only via the notice guard; a manual cancel and
  a Night pass cannot both settle the same item because the first removes it
  from `state.scheduled`.
