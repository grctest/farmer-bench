# Stage 3 — Haircut and delay

Question: are `BUYER_DEFAULT_HAIRCUT_PCT` and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` applied to the
real cash timing and amount?

## What works

- **source-verified** `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:148`) is used to reduce the deferred-pay receivable: `paidCents = receivable - haircutCents` and the ledger posts only `paidCents` (`:855-905`).
- **source-verified** The contract's `receivableCents` is zeroed and its status moved to `settled` after the reduced payment (`:890-915`).
- **source-verified** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`:156`) is added to the payment day when a collection is booked (`:920-935`).

## What is broken

- **source-verified** The delay never applies: with `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` no collection is scheduled, so the 30-day constant has no live effect. The code emits a write-off notice instead (`:975-1000`).
- **source-verified** The haircut amount is posted only if the marker branch runs, which requires the unwritten `buyerDefaultKey`.
- **source-verified** The receivable reduction is permanent: there is no later recovery of the haircut, and the appeal restores reputation, not the 50% cash.

Fix: make the recovery share and delay one published policy pair, or drop the delay and say the haircut is final.
