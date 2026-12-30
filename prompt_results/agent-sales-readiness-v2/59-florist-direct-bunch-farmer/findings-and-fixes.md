# Findings and fixes — florist-direct bunch farmer

Severity-ranked. Each finding names a file/symbol pair with its live-caller chain or a
fixed-seed (`--seed 1`) dispatcher result that demonstrates it.

## HIGH

### F1 — Every florist direct sale is scored late (−2 standing); the on-time +2 is unreachable

- **File/symbol:** `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`,
  called only by `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (line 1013) → `#directStandingDelta` → `#clampStanding`.
- **Live-caller chain:** `sell_direct` creates no `state.scheduled` `delivery`
  booking whose `productId === channelId`, so `channelBookings.length === 0` in
  `directDeliveryOutcome` and it always returns `{fulfilled: true, deliveredOnTime:
  false}`. `directStandingDelta(true, false) === -2`.
- **Probe (`--seed 1`):** honest sale reports `standing: 50, nextStanding: 48`;
  seed 2 identical. Standing drops on every fulfilled sale.
- **Fix:** in `sell_direct` (non-livestock branch) either credit the on-time outcome
  from the sale's own persisted delivery obligation (create the `state.scheduled`
  delivery row with `productId: channelId`, due `state.clock.day`, and clear it on
  fulfilment) or have `directDeliveryOutcome` treat a same-day fulfilled sale with no
  recorded miss as `deliveredOnTime: true`. Keep the `delivery_miss:` guard so a
  caller cannot supply the flag. Add a regression test asserting `nextStanding ===
  standing + 2` for a clean sale and `−2` when a past-due booking exists.

### F2 — `get_market_channels` reports stale capacity after a sale

- **File/symbol:** `src/farmbench/tools/registry/quotes.ts#get_market_channels`
  (`counterKey = directSalesCounterKey(channel.id, channelCrop, saleUnit)`) vs
  `src/farmbench/tools/registry/market-channels.ts#sell_direct` (writes
  `...:year:day`). `directSalesCounterKey` in
  `src/farmbench/engine/direct-channels.ts`.
- **Probe (`--seed 1`):** after selling 100 bunches, `get_market_channels
  {cropId:"cut_flowers"}` returns `soldToday: 0, remainingCapacity: 2400` while the
  sale already returned `remainingCapacity: 2300`. Seed 2 identical.
- **Fix:** in the crop-scoped `get_market_channels` branch, build the key with the
  same `:${state.clock.yearIndex}:${state.clock.day}` suffix (or share a helper
  `directSalesDayKey(channelId, crop, unit, yearIndex, day)` used by both writer and
  reader). The unfiltered prefix aggregation already works.

### F3 — Flower-enterprise budget omits direct-channel bunching labour

- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`
  (`labourLedgerPostings` filters memo `startsWith('Flower cut labour (')`), while
  `sell_direct` posts `Direct-market labour: <channel.name>`.
- **Probe (`--seed 1`):** after three sales posting 6,000 + 6,000 + 3,000 =
  15,000 c of direct labour (and a 144,000 c cap sale in another run),
  `observation.flowerEnterprise.byCrop[cut_flowers].labourCents === 0` and
  `costCents === 400625` (cooler + cull loss only).
- **Fix:** include the direct-market labour postings for the flower channels in
  `labourLedgerPostings` (filter memo prefix `Direct-market labour:` joined to a
  `florist_direct`/`flower_cull` ledger memo), or tag the posting with the crop id in
  its memo so the budget can attribute it per crop. Ensure the cooler allocation and
  margin stay consistent.

## MEDIUM

### F4 — `buildObservation` hides the florist channel terms and points at `sell_spot`

- **File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` channel
  projection (`catalogues.channels` maps only id/name/type/cropIds) and
  `src/farmbench/engine/observe-views.ts` sale opportunity (`enablingTool:
  'sell_spot'`).
- **Probe (`--seed 1`):** `catalogues.channels` for `florist_direct` has no premium,
  capacity, standing, grade list or labour; `sales.saleableLots[0]` (a `cut_flowers`
  bunch lot) reports `enablingTool: "sell_spot"`; `opportunities` has no
  `sell_direct_channel`. `get_profit_levers` does advertise `sell_direct_channel`
  (`profit-opportunities.ts:387`).
- **Fix:** have `buildObservation` reuse the `get_market_channels` row projection for
  direct channels (effective premium, standing, capacity, accepted grades, labour),
  and set a flower lot's `enablingTool` to `sell_direct` when the product is
  flower/processed and a direct channel accepts it. Add `sell_direct_channel` to the
  protected opportunity set so it survives the slice cap.

### F5 — A second forked flower price path (`settle_florist_demand`)

- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`,
  exposed by `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`).
- **Probe (`--seed 1`):** 100 `florist_a` bunches via `settle_florist_demand` return
  `revenueCents: 65000` (flat 650, no 18% premium, no labour, no daily cap) vs 70,900
  via `sell_direct`. Its `state.extendedSystems.flowerDemand` headroom is separate
  from `sell_direct`'s daily counter.
- **Fix:** route flower settlement through `florist_direct` (remove the duplicate
  price path or make `settleFloristDemand` delegate to `sell_direct`'s quote/labour/
  standing helpers), or document it as the only path and delete the duplicate channel
  settlement. If kept, unify the `flowerDemand` counter with `directSales`.

### F6 — An off-grade rejection mutates cash and inventory without naming the outlet

- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (`disposeRefusedLotForForcedSale` → `src/farmbench/engine/flower-enterprise.ts
  #disposeFlowerLot`).
- **Probe (`--seed 1`):** `sell_direct(florist_direct, cut_flowers, 25, cull lot)` →
  `ok:false, code:"UNACCEPTED_GRADE"`, `cashDelta: -625`, inventory removed.
- **Fix:** on a grade refusal at a non-cull channel, return `UNACCEPTED_GRADE` with
  `enablingTool: 'sell_direct'` and `suggestedChannel: 'flower_cull'` **without**
  auto-disposing the lot; leave disposal to the explicit cull/forced-sale outlet so a
  rejected attempt leaves balances unchanged.

### F7 — `flowerLotMassPathRefusal` has zero live callers

- **File/symbol:** `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal`.
- **Sweep:** `rg -n "flowerLotMassPathRefusal" src/` returns only its declaration.
  The sale paths use the shared `bushelOnlyLotBlock`.
- **Fix:** remove the helper or wire it into the flower mass-path callers that
  currently rely on the generic gate; do not leave a documented symbol with no live
  caller.

## LOW

### F8 — No full 365-day season probe (gap)

- **Probe:** the dispatcher probe covers one day (honest, forged, grade, cap,
  labour, standing). A 365-day tick loop was not run within the probe budget.
- **Blocker:** the season-level trajectory of cash, NAV and the always-−2 standing
  bug is unverified. Fixing F1 first is a prerequisite to a meaningful season probe.

### F9 — Direct labour uses lot `quantity` instead of `channelQuantity`

- **File/symbol:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  line ~1360 (`directLabourCostCents(labourMinutes, quantity)`) vs the capacity gate's
  `channelQuantity`.
- **Impact:** equal for bunches (`unit === saleUnit`); a drift risk for `lb`/`bu`
  channels. Fix: pass `channelQuantity`.

### F10 — Flower channel catalog provenance is uncalibrated

- **File:** `src/farmbench/catalog/data/markets/markets.json` — both `florist_direct`
  and `flower_cull` carry `source: "estimate", confidence: "low"`.
- **Impact:** the 18% premium, 2,400 cap and 2 c/bunch are provisional; note in
  calibration coverage rather than treating as calibrated buyer quotes.
