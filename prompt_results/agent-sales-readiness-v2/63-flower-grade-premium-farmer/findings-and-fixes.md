# Findings and fixes — 63 flower-grade-premium farmer

Ranked by severity. Each finding names a source symbol or a fixed-seed dispatcher result.

## HIGH

### H1 — `flower_cull` is unreachable for a `cull`-stamped flower lot
- **Evidence**: seed-1/seed-2 edge probe: `sell_direct` channel `flower_cull` on a lot
  `grade: 'cull'` → `code: UNSOUND_LOT`, `enablingTool: 'sample_lot'`, `payableCents: 0`.
  `sample_lot` → `UNKNOWN_PROGRAMME` (`enablingTool: 'get_specialty_terms'`); retry is
  still `UNSOUND_LOT`.
- **Caller chain**: `marketChannelsToolEntries` → `sell_direct`
  (`tools/registry/market-channels.ts:935`) → `lotConsumptionBlock`
  (`engine/food-safety.ts:928`) → `UNSOUND_LOT_GRADES.has('cull')` (`food-safety.ts:561-571`).
  The flower `cull` terminal grade therefore cannot reach the `flower_cull` channel
  despite `markets.json` accepting it.
- **Fix**: in `lotConsumptionBlock` (or the `sell_direct` caller), exempt ornamental
  bunch lots from the `UNSOUND_LOT_GRADES` grade check:
  `if (!isFlowerLot(lot) && UNSOUND_LOT_GRADES.has(grade.toLowerCase())) ...`, keeping the
  human-consumption hold for every food/grain lot. Alternatively give the flower ladder
  its own terminal token (e.g. `florist_cull`) in `FLOWER_GRADES`/`GRADE_DISCOUNTS` and
  keep the generic `cull` unsound.
- **Why high**: the `cull` haircut (0.65) is published and implemented but cannot be
  realized through any sale channel; cull bunches are forced to paid disposal.

### H2 — `settle_florist_demand` bypasses standing, channel premium and labour
- **Evidence**: seed-1/seed-2 edge probe: 50 stored `florist_c` bunches via
  `settle_florist_demand` → 25350 c (507 c/bunch = 650×0.78). Same grade via `sell_direct`
  → 553 c/bunch at standing 50. `settleFloristDemand` never calls `getBuyerStanding`,
  `directSalePriceCents` or `recordBuyerSale`.
- **Caller chain**: `tools/registry/diversification.ts:655` (`settle_florist_demand`)
  → `flower-enterprise.ts:478` (`settleFloristDemand`). It prices with
  `marketPriceForLot` then `settledLotPriceCents` only.
- **Fix**: route `settleFloristDemand` through the same `florist_direct` terms used by
  `sell_direct`: `directSalePriceCents(base, channelPremiumPct(18), getBuyerStanding(state,
  'florist_direct').score)`, `directLabourCostCents(2, soldBunches)`, and
  `recordBuyerSale`/`directStandingDelta` on settlement. Or explicitly mark the tool as a
  standing-free floor buyer and remove the standing expectation from its description.

## MEDIUM

### M1 — Wrong-channel cull request destroys the lot and charges cash, with no enabling tool
- **Evidence**: edge probe: 10 cull bunches to `florist_direct` → `UNACCEPTED_GRADE`,
  `disposedBunches: 10`, `costCents: 250`, cash Δ **−250**, lot 100 → 90.
- **Caller chain**: `sell_direct` (`market-channels.ts`, UNACCEPTED_GRADE branch around
  line 700) → `disposeRefusedLotForForcedSale` → `disposeFlowerLot`
  (`flower-enterprise.ts`).
- **Fix**: for an ornamental lot whose only fault is the channel's accepted-grade list,
  return a pure refusal with `enablingTool: 'sell_direct'` and
  `channel: 'flower_cull'`, leaving state unchanged; only dispose behind an explicit
  disposal tool/flag.

### M2 — Observation tells a flower agent to use `sell_spot` for bunch lots
- **Evidence**: probe observation `sales.saleableLots[].enablingTool: 'sell_spot'` for a
  `cut_flowers` bunch lot; `sell_spot` rejects the same lot with `NON_BUSHEL_LOT`
  (`bushelOnlyLotBlock`).
- **Caller chain**: `observe-views.ts:1831` hard-codes `'sell_spot'` for every sellable
  lot.
- **Fix**: `enablingTool: saleGate.sellable ? (isFlowerLot(lot) ? 'sell_direct' :
  'sell_spot') : ...`.

### M3 — Forged `grade` is ignored, not rejected with a named reason
- **Evidence**: edge probe: `grade: 'florist_a'` + `premiumCents` on stored `florist_c`
  → `code: OK`, sold at stored `florist_c` (553), `ignoredArgs: ['grade','premiumCents']`.
  (A schema-unknown `priceCentsPerUnit` does return `VALIDATION_ERROR`, cash Δ 0.)
- **Caller chain**: `market-channels.ts` (`ignoredInputArgs`) and
  `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`.
- **Fix**: if the benchmark's probe standard requires a rejection, have `sell_direct`
  and `settle_florist_demand` return `CALLER_ATTESTATION_REJECTED` when any
  `CALLER_ATTESTATION_ARG_KEYS` is supplied for a flower sale, with state untouched.
  Otherwise document that these are ignored-and-echoed, not rejected.

### M4 — No combined grade×standing pre-sale price; `get_quality_schedule` is grain-worded
- **Evidence**: probe `get_market_channels` exposes `effectivePremiumPct` (standing) and
  `get_quality_schedule` exposes the ladder, but no tool returns `649×0.92`-style combined
  bunch price before settlement. `quotes.ts` `getQualitySchedule` returns
  `enablingTool: 'sell_spot'`.
- **Fix**: add a `lotId` branch to `get_quality_schedule` (or `get_market_channels`) that
  for `isFlowerLot` returns `gradeDiscountRate`, `buyerStanding`, `channelPremiumPct`,
  and the combined `netQuoteCentsPerUnit`, and sets `enablingTool: 'sell_direct'`.

### M5 — "Lower of booked value and quote" cap bypassed on premium channels
- **Evidence**: probe high-book 5000 c/bunch → 656; low-book 10 c/bunch → 657. The low
  booked value does not reduce the payable.
- **Caller chain**: `market-channels.ts:1329` sets `bookValueIsCostBasisOnly: true` when
  `channel.price_premium_pct > 0`; `market-sale-paths.ts#settledLotPriceCents` therefore
  uses `gradeAdjustedMarketPriceCents` directly.
- **Fix**: either document the premium-channel exemption in
  `enterprise-economics.md#Chains and sale paths` and the `settledLotPriceCents` docstring,
  or change the cap so that a booked value below the quote still reduces the payable on
  the florist channel (the quote remains the upper bound, so minting stays impossible).

## LOW

### L1 — Post-harvest fallback stamps a grade-less flower lot as `florist_c`
- **Evidence**: `postharvest.ts:669` uses
  `lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c'`. A missing
  flower grade becomes a 22% haircut instead of the `persistedFlowerSaleGrade` floor
  (`cull`) or a hard rejection.
- **Fix**: use `persistedFlowerSaleGrade(lot)` in the flower branch of
  `postharvest.ts` so an ungraded lot floors to `cull`.

### L2 — Shared `cull` key loses flower provenance in the canonical table
- **Evidence**: `GRADE_DISCOUNTS.cull = 0.65` is a generic key; `UNSOUND_LOT_GRADES` also
  uses `cull` without lot context. Flower identity only exists on the lot
  (`handlingClass: 'ornamental'`, `flowerQuality`).
- **Fix**: as in H1, either scope the unsound check by product or introduce a
  flower-specific terminal token. Keep `GRADE_DISCOUNTS` as the single object.

### L3 — `settle_florist_demand` turns unsold remainder to `cull` and leaves it in inventory
- **Evidence**: `flower-enterprise.ts#settleFloristDemand` sets leftover lot
  `grade: 'cull'` and returns it to `state.inventory`; with H1 the lot can no longer be
  sold, only paid-disposed.
- **Fix**: after H1 is fixed this becomes sellable on `flower_cull`; otherwise offer the
  disposal cost in the settlement response and its enabling tool.

### L4 — Direct bunch sales can never earn the on-time standing bonus
- **Evidence**: probe: each `sell_direct` bunch sale reports `standing 50 → nextStanding
  48`; `directDeliveryOutcome` returns `deliveredOnTime: false` when no delivery booking
  exists, and `schedule_delivery` (`logistics.ts:1371`) is bushel-only.
- **Fix**: write a same-day `kind:'delivery'` booking (or a bunch-only delivery record)
  for a direct bunch sale before `directDeliveryOutcome`, or teach
  `directDeliveryOutcome` that a same-day paid direct bunch order is on time.
