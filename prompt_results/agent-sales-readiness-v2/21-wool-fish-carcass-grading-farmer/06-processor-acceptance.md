# Stage 6 - Processor acceptance: does rejection or yield dockage reduce cash?

## What the loop needs

A rejected delivery should pay nothing, and accepted deliveries should settle a payout that reflects grade and yield. Any advertised acceptance multiplier should either be applied or clearly labelled.

## Source trace

`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (964-1024):

- rejects on clinical sickness, quarantine, withdrawal, welfare below floor, under/overweight, past slot and booked capacity;
- returns `priceMultiplier = 1 + welfarePremium - weightPenalty` and `grade`.

Callers: `src/farmbench/tools/registry/markets.ts:1722-1749` (processor delivery) and `registry-livestock-depth.ts:676-...` (delivery plan/readout). At `markets.ts:1735-1748` a rejection returns `DELIVERY_REJECTED` with no cash and no herd removal.

Payout: `payoutPerHead` = weightLb x dressing share x catalog price x `gradeMultiplier(carcassGrade)` (1660-1697); then `welfareAdjustedBaseCents = payoutPerHead x effectiveHead x transportOutcome.payoutMultiplier` (1798-1802), then `processorStanding.priceMultiplier` (1803-1805), then late-sale discount (1809-1813), posted to receivables (1864-1897).

`processorTransportSettlement.payoutMultiplier` (livestock-processing.ts:1118-1151) already contains `welfarePremiumMultiplier(welfareScore)`. The acceptance `priceMultiplier` is only echoed (`markets.ts:1968-1977`).

## What works

Rejection is a hard block before any state change, and the accepted payout is multiplied by real grade, transport/welfare and processor-standing terms.

## What is broken or missing

`deliveryAcceptance.priceMultiplier` is a redundant readout (F-21-03): the welfare premium it contains is applied through the transport multiplier, and on an accepted delivery its weight penalty is always zero. Applying it too would double-count - the risk is a future caller "fixing" the apparent omission.

## Fix

Rename the field to `readoutPriceMultiplier` (or drop it) and add a comment at the payout that welfare is applied once via `processorTransportSettlement`.
