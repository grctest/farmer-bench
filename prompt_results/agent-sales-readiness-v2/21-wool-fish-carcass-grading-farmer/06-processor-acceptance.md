# Stage 6 · Processor acceptance

**Lens question:** trace `processorDeliveryAcceptance`; does rejection or yield
dockage reduce cash?

## What works

`processorDeliveryAcceptance` (livestock-processing.ts:966) is a pure gate over
weight bounds, welfare floor, quarantine, withdrawal, clinical sickness, past
slots and the persisted slot ledger. It has two live callers, and both treat a
refusal as a refusal:

1. `send_to_processing` (src/farmbench/tools/registry/markets.ts:1750) returns
   `DELIVERY_REJECTED` with the reasons when `accepted` is false (line 1763).
2. `manage_livestock action=processor_delivery`
   (src/farmbench/tools/livestock/registry-livestock-depth.ts:676) returns
   `DELIVERY_REJECTED` with `{herdId, ...acceptance}` (lines 685-690).

Because both exits return before `removeHeadAndValue` and before any receivable
posting, a rejection costs no head and pays no cash. That is the correct
fail-closed shape.

Downstream, acceptance's grade is priced:
- `send_to_processing` multiplies weight × species dressing × catalog price ×
  `gradeMultiplier(carcassGrade)` (markets.ts:1686-1724), then applies transport
  welfare (`processorTransportSettlement`) and processor standing.
- `processor_delivery` applies `gradeMultiplier(deliveryGrade)` to the auction
  book value (registry-livestock-depth.ts:782-788).

Seed-1 probe of the carcass chain on the opening layer herd
(`send_to_processing {species:'layer', headCount:1, pickupDay:2}`):

```
send_to_processing OK {"payoutCents":150,"carcassGrade":"B",
  "gradeMultiplier":0.9,"welfareScore":80,"welfareMultiplier":1.034,
  "deliveryAcceptance":{"accepted":true,"priceMultiplier":1.034,...},
  "processorStandingDelta":2,"transportPayoutMultiplier":1.003}
scheduled: PROC-0-1-1 amountCents 150 kind processing
after 2 days: scheduled [] (receivable settled)
```

Buyer standing moves (+2), the receivable is booked on the processing item and
settled by `settleDueProcessing` (market-system.ts:1124).

## What is broken or missing

### F-14 (medium) · The layer carcass grade is published but never paid

For layers the payout is the flat `priceFor('spent-hens')`
(markets.ts:1709-1711), while the response still publishes `carcassGrade: 'B'`
(from `calfCullGrade`, markets.ts:1671-1675) and `gradeMultiplier: 0.9`. The
settled 150 cents is not 150 × 0.9. An agent reading the receipt sees a grade
multiplier that did not apply. (`process_livestock` + `sell_product` *does* apply
the grade to spent hens, so the two outlets disagree.)

**Fix:** apply the grade to the spent-hens payout, or stop publishing a grade
for the flat-priced outlet.

### Note · Half the acceptance input surface is unreachable from live callers

`DeliveryAcceptanceInput` (livestock-processing.ts:932-952) declares
`quarantined`, `withdrawalActive`, `clinicalSick`, `slotDay`, `requestedHead`,
`bookedHead` and `dailyCapacityHead`.
- `processor_delivery` passes none of them (registry-livestock-depth.ts:676-684):
  the earlier `livestockSaleGate` covers quarantine/withdrawal/clinical sickness,
  and slot capacity is enforced separately through `processorDeliverySlots` and
  `withProcessorSlotBooking`.
- `send_to_processing` passes `slotDay`, `requestedHead`, `bookedHead` and
  `dailyCapacityHead` (markets.ts:1750-1762) but never the health flags.

The health branches inside the helper are therefore dead in practice; the real
gate is elsewhere. This is not a cash bug, but it means the helper's contract
overstates what it enforces, and a future caller that trusts it would not get the
health checks it reads.

**Fix:** either pass the state-derived flags from both outlets, or remove them
from the helper and document that `livestockSaleGate` owns them.

### Note · Accepted-load "yield dockage" never reaches cash

`priceMultiplier` folds a weight penalty (`weightPenalty`, lines 1002-1013), but
a penalty can only be non-zero when the load is under/overweight, which already
sets `accepted: false`. In `send_to_processing` the accepted `priceMultiplier`
is reported but not multiplied into the payout (the payout uses transport
welfare × standing); in `processor_delivery` it is divided back out against the
welfare premium. So weight dockage is a rejection criterion, not a price cut.
Real yield dockage does exist elsewhere: transport mortality removes
`effectiveHead` (processorTransportSettlement, lines 1120-1153) and the 5%
late-sale discount applies (PROCESSOR_LATE_SALE_DISCOUNT_SHARE).

## Evidence

- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`,
  `#processorTransportSettlement`, `#applyLateSaleDiscountCents`
- `src/farmbench/tools/registry/markets.ts` (`send_to_processing`, lines
  1418-2017)
- `src/farmbench/tools/livestock/registry-livestock-depth.ts`
  (`processor_delivery`, lines 512-904)
- `src/farmbench/engine/market-system.ts#settleDueProcessing`,
  `#settleProcessingItems`
- Probe: seed 1, `/tmp/opencode/probe-carcass.ts`.
