# Stage 6 - Booking-fee fallback

## What works (source-verified)

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` in `src/farmbench/engine/apiary-booking-fee.ts`, re-exported through `bees.ts`, is applied when no colony is fulfilled: `round(feePerHive * colonyIds.length * 0.25)` with kind `booking`.
- The invariant recomputes a settled contract's cents from its persisted kind and fee factor, so the fallback cannot drift between settlement and validation.
- Deposit, refund and settlement each use separate once-keys on the offer identity, and `pollinationDepositPostedCents` reads the posted advance back from the journal.

## Gaps for an agent

- The fallback is a quarter of the fee for zero delivered service - a windfall when the agent intentionally books and does nothing. That is the documented design ("the contract was signed and the beekeeper held the slots"), but it creates an incentive to book speculative offers (and with the no-stand fallback in stage 2, a guaranteed 25% for no work) (Medium).
- No consequence (standing, buyer reputation) attaches to a booking-only settlement (Low).

## Fix

Pay the booking share only when the beekeeper held colonies through the window (delivered attempts or a reserved slot), not when none were ever assigned/at the field; add a standing hit for no-delivery settlements.
