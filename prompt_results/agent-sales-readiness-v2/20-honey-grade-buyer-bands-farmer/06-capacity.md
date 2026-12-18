# Stage 6 — Capacity

**Prompt stage:** confirm the buyer band limits the quantity the agent can sell, not just a
displayed label.

**Stage verdict: PARTIAL.** The band is a real all-or-nothing limit on one call, and harvest
extraction/storage capacity is a real limit, but the buyer-band cap is not cumulative, so it does
not bound what the agent can sell.

## What the docs intend

- `lat.md/enterprise-economics.md` (Apiary quality): bands clear up to the channel capacity per
  sale; extraction throughput is 200 kg per worker-day.
- `lat.md/livestock.md` (Apiary): `harvestCapacity` is the saleable-honey authority; a
  capacity-limited harvest is a successful partial harvest.

## Traced reality

- Buyer cap: `registry-livestock-sales.ts` 1114–1128 sets 2,000/500/100 lb by band and calls
  `buyerChannelGate`; 1141–1153 rejects when `saleableLb < quantity`. There is **no write** of sold
  pounds anywhere in the handler; the only per-call costs are the spot friction posting
  (`markets.ts` 1095–1134) and `recordSaleReputation` (1499–1518).
- Contrast: `sell_direct` persists `directSales[key]` keyed by `channel:crop:unit` and
  `directSalesDay` (`market-channels.ts` 933–960, 1107–1112), and refuses over-capacity against the
  remaining daily capacity (946–960).
- Harvest capacity: `registry-apiary-harvest.ts` 143–193 calls `harvestCapacity` with the default
  200 kg extraction / 500 kg storage lines plus booked seams; a zero-capacity attempt is rejected
  (180–193) and a partial harvest is booked at `harvestableKg` (179, 234–235). Booked capacity is
  priced by `manage_apiary_upkeep` (`registry-apiary-upkeep.ts` 365–414).
- Readout: `honeyStorageEconomics` uses `DEFAULT_BUYER_CHANNEL_LB` (500) instead of the band cap
  (`registry-apiary-upkeep.ts` 317–323).

## What works

- A single oversized honey sale is rejected with `BUYER_CHANNEL_CAP` and `saleableLb`.
- Harvest extraction/storage capacity binds and produces a partial-harvest lot; upgrading capacity is
  a priced, persisted action.
- `suspended` capacity is zero (blocked before the cap check).

## What is broken or missing for an AI agent

- **F1 Band capacity is bypassable.** Because capacity resets every call, the agent can always sell
  a lot in slices: at the watch band, twenty 100 lb calls move 2,000 lb. The band is a negotiable
  speed bump, not a channel limit. There is no daily or seasonal counter to inspect or exhaust.
- **F11d Storage-economics readout disagrees with the real cap**: it always assumes 500 lb, so it
  overstates watch capacity and understates preferred capacity.
- **F5b Capacity bands are not published** to the agent in observation or `get_apiary_quality`, so
  the only way to learn them is a failed sale or a dry run.

## Fix

- Add a persisted per-year honey channel counter (mirroring `directSalesCounterKey`) and compute
  `saleableLb` from `bandCap − soldThisPeriod`; publish the remainder in `ApiaryObservation` and in
  the gate result.
- Have `honeyStorageEconomics` resolve the same band-derived cap as the sale.
- Publish the band caps in the apiary readout.

**Evidence:** source-verified; probe confirmed caps 100/500/2,000 lb by band. No 365-day probe was
run to demonstrate repeated capped sales (operator compute constraint), but the handler has no
counter write, so each call starts from the full cap.
