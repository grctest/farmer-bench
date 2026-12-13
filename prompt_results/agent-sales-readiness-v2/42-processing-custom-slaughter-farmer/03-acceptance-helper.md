# Stage 3 - Acceptance helper

Does `processorDeliveryAcceptance` have any live caller, or is the advertised
helper unwired?

## What works

- It is **wired**: `send_to_processing` calls it at
  `src/farmbench/tools/registry/markets.ts:1722-1736` and refuses with
  `DELIVERY_REJECTED` when `accepted` is false (`:1737-1750`).
- `processorDeliveryAcceptance`
  (`src/farmbench/engine/livestock-processing.ts:964-1020`) gates clinical
  sickness, quarantine, withdrawal, welfare floor, under/overweight, past slot
  and persisted slot-ledger capacity, and returns readable `reasons`.
- Its result is echoed in the success payload
  (`markets.ts:1962-1967`).

## What is broken or missing

- **Its `priceMultiplier` is advisory, not the settled multiplier.**
  The payout uses `transportOutcome.payoutMultiplier`
  (`markets.ts:1779-1785`), which is `welfarePremiumMultiplier(welfare) *
  transport.payoutMultiplier` (`livestock-processing.ts:1140-1146`).
  `processorDeliveryAcceptance.priceMultiplier` is `1 + welfarePremium -
  weightPenalty` (`:1000-1006`). The response reports the acceptance value as
  `welfareMultiplier` (`markets.ts:1958-1961`) alongside
  `publishedWelfareMultiplier` and `transportPayoutMultiplier`, so the agent sees
  three different numbers and the one labelled `welfareMultiplier` is not the
  one applied to cash.
- **The slot-ledger check uses today's booked head for a future slot.**
  `bookedHead: slotBookedHead` is read for `state.clock.yearIndex/day`
  (`markets.ts:1715-1720`), while `slotDay` can be a later day
  (`:1559-1575`). The acceptance capacity check
  (`livestock-processing.ts:986-1000`) therefore validates the wrong day.
- **Weight penalty is dead on accepted deliveries.** `accepted` requires the
  weight inside bounds (`:976-980`), so `weightPenalty` is always 0 when the
  multiplier is used.

## How to fix

1. Settle from one multiplier: either use
   `deliveryAcceptance.priceMultiplier * transport.payoutMultiplier` and report
   it, or delete the acceptance multiplier and report only the applied one.
2. Pass the booked head for `slot.slotDay`.
3. Keep the weight penalty only if the weight gate becomes a soft cap.
