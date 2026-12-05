# 5 — Cull outlets (prompt 72)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

All outlets share `livestockSaleGate` + `removeHeadAndValue`
(`engine/livestock-value.ts`, value-conserving write-down) and differ in
pricing/settlement:

- `manage_livestock action=sell` (`registry-livestock.ts#sellLivestock` :2572):
  state cull quote (stage 2) — reference behaviour.
- `cull_livestock` (`animal-care.ts:905`): gate via `liveHeadSaleGateBlock`,
  then pays `defaultCullPriceCentsPerHead × transport.payoutMultiplier`
  (:997-1015) — **no class curve, no procedure multiplier** (DC-03), cash via
  `recordSale`, plus per-head genetics tombstones with restarting ids (DC-04).
  Transport is hardcoded standard/4h; caller transport args ignored+echoed.
- `manage_livestock action=auction` (`registry-livestock-depth.ts:261`):
  gate + lot hold; bids from `auctionBidsForState` over book value
  (weight/condition/genetics adjustment), reserve 85% of base
  (`AUCTION_RESERVE_FRACTION`, depth l.82), engine fees
  (`auctionFeeSchedule`: base 200bps −25 repeat +50 caller `premiumChannel`),
  shrink, transport multiplier; unsold → `AUCTION_UNSOLD` non-destructive.
  Caller fee/spread/reserve args echoed ignored (:378).
- `manage_livestock action=processor_delivery` (depth :488) vs
  `send_to_processing` (`markets.ts:1180`): two processor doors, both
  receivable-then-Night-cash (`settleDueProcessing`,
  `market-system.ts:996`), both slot-capped (`processorDeliverySlots`,
  daily capacity scaled to herd size, cap 500) — but different price bases
  (depth: book value × grade × acceptance multiplier; markets: species
  dressing-% × catalog × grade × transport × standing) and only markets
  checks buyer-standing suspension (DC-08).
- `process_livestock` (`animal-care.ts:1081`): gate (no immature bypass),
  state-derived carcass grade, mints product lot — the carcass-inventory door.
- `sell_product` for live/cull products routes through the same gate family
  (`registry-livestock-sales.ts:372,1286`).

Welfare floor: processor doors reject score <50 (depth explicit :569;
`processorDeliveryAcceptance` `livestock-processing.ts:973`); live
sell/auction/cull/process apply welfare as price multipliers only (DC-06).
