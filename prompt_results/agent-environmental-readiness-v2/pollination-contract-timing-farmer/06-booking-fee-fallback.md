# Stage 6 - Booking-fee fallback

Re-audit, source-verified; no runtime probe was run.

## What works

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`apiary-booking-fee.ts` line 4,
  re-exported from `bees.ts` line 455) is applied when `fulfilledColonies` is
  zero: `round(feePerHive * colonyIds.length * 0.25)` with kind `booking`
  (`bees.ts` lines 1800-1809).
- The same 25% is posted as a booking deposit at acceptance and **received as
  cash** (cash is an asset; a cash debit increases it - `ledger.ts` line 21,
  acceptance lines 520-540). So a booking settlement keeps the 25% that was
  advanced; the docs' "a booking that fulfils nothing still earns a quarter of
  its value" (`lat.md/livestock.md` line 83) matches the ledger.
- The invariant re-derives the booking amount from kind and share
  (`invariants-livestock.ts` lines 823-829), so the share cannot drift between
  settlement and validation.

## Gaps for an agent

- **The fallback pays for nothing.** 25% is kept for signing and holding slots;
  with the no-stand fallback offer it is available without any crop, and a
  next-year contract keeps it without a settlement in a one-year run (H3).
- **No standing consequence** for a booking-only settlement (L6).
- The deposit/booking equivalence is not documented, so the agent cannot tell
  that a delivered contract below its deposit still pays the deposit (M12).

## Fix

Keep the booking share as the documented floor, but add a standing hit for a
no-delivery contract that held slots, mark fallback offers speculative, and
refuse future-year acceptance inside the run horizon.
