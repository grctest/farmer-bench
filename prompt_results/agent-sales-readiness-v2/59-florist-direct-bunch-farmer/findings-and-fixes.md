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

## Implementation status (2026-12-31)

### F1 — HIGH — on-time standing (already fixed in tree; verified)

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/direct-channels.ts#directSaleDeliveryOutcome`
  wired into `src/farmbench/tools/registry/market-channels.ts#sell_direct`.
- **Tests/probes:** `probes/probe-florist-direct.seed1.ts` (honest sale `standing 50 →
  nextStanding 52`); `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts`
  ("a clean sale earns the on-time credit and a past-due booking makes the next sale
  late"); `tests/unit/agent-sales-readiness-v2-direct-channel.test.ts`.

### F2 — HIGH — stale capacity readout (already fixed in tree; verified)

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/quotes.ts#get_market_channels`
  builds the day-scoped key (`directSalesCounterKey(...):year:day`).
- **Tests/probes:** probe seed 1 now returns `soldToday: 100, remainingCapacity: 2300,
  counterKey: "florist_direct:cut_flowers:bunch:0:1"`;
  `tests/unit/agent-sales-readiness-v2-direct-channel.test.ts` ("a crop-scoped channel
  read sees the sold units today").

### F3 — HIGH — flower-enterprise budget omitted direct-channel labour

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  posts `Direct-market labour: <channel> (<crop>)` (both livestock and non-livestock
  paths); `src/farmbench/engine/flower-enterprise.ts#labourLedgerPostings` reads that
  memo suffix for the flower crop.
- **Tests/probes:** probe seed 1 `flowerEnterprise.byCrop[cut_flowers].labourCents`
  `15000` (was `0`), `costCents 415000`, `marginCents -240200`;
  `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("direct-market bunching
  labour is counted in the flower budget"); `tests/flower-demand.test.ts`; existing
  `tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` passes.

### F4 — MEDIUM — observation hid the florist channel terms and route

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/observe-views.ts` (`directChannels` now
  publishes `acceptedGrades`; a flower/processed lot accepted by a direct channel gets
  `enablingTool: 'sell_direct'`); `src/farmbench/engine/observe.ts` enriches
  `catalogues.channels` with live direct terms and prioritizes `sell_direct_channel`
  when a direct-sellable lot exists. `sell_direct_channel` was already in
  `PERSONA_CRITICAL_OPPORTUNITY_IDS`.
- **Tests/probes:** probe seed 1 `catalogueChannelRow` carries `acceptedGrades`,
  `effectivePremiumPct`, `buyerStanding`, `soldToday`, `remainingCapacity`,
  `saleUnit`, `gateSatisfied`; `saleableLots[0].enablingTool = "sell_direct"`;
  `opportunities` includes `sell_direct_channel`;
  `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("observation publishes
  channel terms, accepted grades and the sell_direct route").

### F5 — MEDIUM — forked flat-price `settle_florist_demand` path

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
  now uses `floristDirectChannelTerms()`, the standing-scaled `directSalePriceCents`,
  `directLabourCostCents` debit (memo `Direct-market labour: <channel> (<crop>)`),
  the same day-scoped channel counter and 2,400/day cap, `directSaleDeliveryOutcome`
  + `directStandingDelta`, `recordBuyerSale`, and `bookValueIsCostBasisOnly` so the
  channel premium is not capped by the booked cost basis. The tool description
  in `src/farmbench/tools/registry/diversification.ts` was updated.
- **Tests/probes:** probe seed 1 `settle_florist_demand` now returns `priceCentsPerUnit
  709`, `labourCents 6000`, `revenueCents 70900`, `standing 50 → nextStanding 52`
  (was flat 650 c). `tests/flower-demand.test.ts` updated to the unified contract;
  `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("settle_florist_demand
  pays the channel premium, charges labour and uses the daily counter").

### F6 — MEDIUM — off-grade rejection mutated cash and inventory

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/tools/registry/market-channels.ts#sell_direct` —
  a flower cull grade refusal now returns `UNACCEPTED_GRADE` with
  `enablingTool: 'sell_direct'`, `suggestedChannel: 'flower_cull'` and the state
  unchanged (no `disposeRefusedLotForForcedSale`). The dedicated `flower_cull` outlet
  is reachable: the generic unsound-lot block is skipped for a cull flower lot at a
  cull channel.
- **Tests/probes:** probe seed 1 cull refusal now returns `cashDelta: 0` with the
  outlet named (was `-625`); `tests/flower-cooler.test.ts` ("a refused flower lot is
  left intact and the refusal names the cull outlet");
  `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("a cull lot refused at
  florist_direct names flower_cull without disposing it", including a successful
  `flower_cull` sale).

### F7 — MEDIUM — dead `flowerLotMassPathRefusal`

- **Status:** Implemented and verified (already fixed in tree).
- **Files/symbols:** `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal`
  is now called by `src/farmbench/engine/drying.ts#dryGrainLot` and
  `#aerateGrainLot`, both reachable from `storageToolEntries`.
- **Tests/probes:** source sweep `rg -n "flowerLotMassPathRefusal" src/` shows live
  callers; existing flower cooler tests pass.

### F8 — GAP — 365-day season probe

- **Status:** Blocked for the literal 365-day horizon; short-form season probe
  implemented and verified.
- **Files/symbols:** `probes/probe-florist-season.seed1.ts` (dispatcher-driven,
  configurable day count).
- **Evidence:** a 365-day run was attempted and killed by the probe time budget after
  ~300 s with zero output; day timing shows ~15 s spikes every ~10 days (e.g. days 1,
  10, 17, 26, 28, 31), so 365 days is a very-long-running sweep that the task
  instructions explicitly forbid. The 30-day short-form run completed in ~93 s:
  30/30 sales `OK`, standing `50 → 52 → 70 → 90 → 100`, revenue `2,340,400 c`, labour
  `180,000 c`, cash delta `+1,212,889 c`. The daily mechanics and standing trajectory
  are proven; the literal 365-day horizon remains environment-limited.

### F9 — LOW — direct labour used lot quantity instead of channelQuantity

- **Status:** Implemented and verified (already fixed in tree).
- **Files/symbols:** `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  derives `labourQuantity` from `channelQuantity`.
- **Tests/probes:** source-verified; direct-channel tests pass.

### F10 — LOW — flower channel catalog provenance uncalibrated

- **Status:** Documented (not a code defect).
- **Evidence:** `src/farmbench/catalog/data/markets/markets.json` keeps
  `provenance: { source: "estimate", confidence: "low" }` on both `florist_direct` and
  `flower_cull`; neither is presented as a calibrated buyer quote. No calibration band
  exists for these channel constants, and none was fabricated.
