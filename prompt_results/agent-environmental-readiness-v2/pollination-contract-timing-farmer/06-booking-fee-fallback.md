# 06 — Booking-fee fallback

Stage goal: when the rental window and actual crop flowering do not overlap,
`POLLINATION_BOOKING_FEE_SHARE` collapses settlement to a booking fee.

## Source-verified mechanics

- `POLLINATION_BOOKING_FEE_SHARE = 0.25` in `src/farmbench/engine/apiary-booking-fee.ts:5`,
  re-exported from `bees.ts:492`.
- On settlement, when `fulfilledColonies === 0`:
  `bookingCents = round(feeCentsPerHive * contract.colonyIds.length * 0.25)` and
  `settlementKind = 'booking'`.
- A colony is "fulfilled" only if it has a seam field whose stand is non-failed, the crop is
  pollination-sensitive and matches the contract crop, `bloomOverlapDays > 0`, and the colony
  is still live.
- Booking is charged per **contracted hive** (`colonyIds.length`), not per delivered colony.
- The deposit posted at acceptance (only for non-internal contracts) is netted from the final
  payment (`pollinationDepositPostedCents` read back from the ledger).
- The once-keyed ledger markers are `pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`,
  and `pollinationSettlementOnceKey` — all keyed on the weather-independent
  `pollinationOfferKey` identity, so a regenerated offer ID cannot double-post.

## What works

- The fallback is applied correctly on misalignment. Probe: stand failed after acceptance →
  `settlementKind: 'booking'`, `fulfilledColonies: 0`, `settlementCents: 1855` (= round(7421 × 0.25)).
- The invariant `assertApiaryContracts` recomputes the booking amount from
  `POLLINATION_BOOKING_FEE_SHARE` so the share cannot drift.
- Cancellation reverses the deposit exactly once (`cancel_contract`, `CONTRACT_CANCELLED`).

## What is broken or missing

- **The booking fee is nominal for internal contracts.** Because every tool-accepted contract is
  `internal`, the booking payout is recorded in `settlementCents` but no cash is received and no
  deposit was posted. The "collapse to a booking fee" is a bookkeeping value on internal
  contracts, not a cash consequence.
- **No early warning.** The agent is not alerted when the window is ending with
  `bloomOverlapDays === 0`; it only learns at settlement.

## Fixes

- Reachable `rent-out` path (see 03) so the booking-fee cash consequence is real.
- Add a `contractDaysRemaining` / `contractSettlementDue` alert in observation when
  `bloomOverlapDays === 0` as the window approaches (the fields exist on `ApiaryObservation`
  but are not pushed as a notice).

## Evidence

- `source-verified`: `apiary-booking-fee.ts` (share + once keys), `bees.ts` settlement booking
  branch (lines ~1919–1955), `invariants-livestock.ts` booking recomputation.
- `runtime-probed`: booking settlement 1,855 cents on a 7,421-cent fee-per-hive offer.
