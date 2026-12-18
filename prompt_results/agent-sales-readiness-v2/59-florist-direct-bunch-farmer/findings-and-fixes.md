# Findings and fixes - florist direct bunch

Severity: **Critical / High / Medium / Low**. Each finding carries one of the four required
defect classes where it fits - **advisory-only helper**, **notice-only tool**, **silent
default**, **caller-supplied price** - plus a file/symbol pair with its live-caller chain
or a fixed-seed dispatcher probe result. Probes were run under seed `1` and seed `2`; the
direction is identical on both. No test suite was run.

Summary: 1 Critical, 2 High, 6 Medium, 5 Low. The caller-supplied-price class has **no
mint defect**: forged prices are ignored and echoed, and the honest and forged runs are
byte-identical in cash, NAV, inventory and standing.

---

## Critical

### F59-01 - Observation throws on any flower bunch lot
**Class: blocker (runtime failure).** Not one of the four classes; highest severity.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` calls
  `spotQuoteForLot(state, lot.id)` at `:1315` for every positive-quantity lot, without the
  ornamental allowance.
- `src/farmbench/engine/markets.ts#spotQuoteForLot` throws `ToolInputError` when
  `bushelOnlyLotBlock(lot)` is non-null and `allowOrnamental` is false (`:855-861`).
- Live-caller chain: `get_observation` (`tools/registry/observe.ts:338`) ->
  `buildObservation` (`engine/observe.ts:4019`) -> `buildObservationTail`
  (`observe-views.ts:5338`) -> `buildSalesObservationSlices` (`:1266`) -> `spotQuoteForLot`
  (`markets.ts:860`).
- Probe (seed 1 and 2): `get_observation` -> `{"ok":false,"code":"VALIDATION_ERROR",
  "status":"rejected"}`; direct `buildObservation` throws
  `ToolInputError: NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches`.
- Effect: after the first flower harvest the farm can no longer be observed; in a provider run the next prompt build fails.
- Fix: pass `isFlowerLot(lot)` as `allowOrnamental`, or quote flower lots with
  `marketPriceForLot`; add a flower-lot observation fixture.

---

## High

### F59-02 - The standing-scaled premium never reaches cash on harvested bunches
**Class: advisory-only helper (the premium).**
- `src/farmbench/engine/direct-channels.ts#directPremiumPct` (`:87-93`) -> only caller
  `#directSalePriceCents` (`:96-107`) -> only production caller
  `tools/registry/market-channels.ts:1192-1196` (`sell_direct`).
- The channel price is then capped: `market-sale-paths.ts#settledLotPriceCents`
  (`:681-709`) returns `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`.
- Harvest book value is `base x flowerValueFactor x cutHoursFactor`
  (`crop-completion.ts:1585-1590`; `harvest.ts:905-908`); both factors are `<= 1`
  (`crop-quality.ts:921-951`, `labor.ts:207-215`) while a positive-premium quote is
  `>= base`. Book always binds.
- Probe (seed 1 and 2): booked lot at standing 50 -> `650c/bunch`; at standing 75 ->
  `650c/bunch`. Zero-book lot: `709` vs `738`. NAV after sale: `-600c` (labour only).
- Effect: the florist premium is an upper bound that can only ever discount; it pays nothing on a real bunch lot.
- Fix: either declare that raw-bunch premiums are not payable and stop advertising 18%,
  or treat flower book value as a cost basis (`bookValueIsCostBasisOnly`) so the engine
  quote settles; add a standing-sensitive regression on a harvested lot.

### F59-03 - The cull outlet is dead, and its refusal is reported as a harness error
**Class: notice-only tool (the cull channel) + harness misclassification.**
- `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` lists `cull` in
  `UNSOUND_LOT_GRADES` (`:530-539`) and returns `UNSOUND_LOT` (`:608-614`).
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (`:706`) and
  `#DOMAIN_REJECTION_CODES` (`:718`) do not contain `UNSOUND_LOT`, so
  `requireToolResultCode` throws.
- Live chain: `sell_direct` (`market-channels.ts`, cull accepted by `:669-681`) ->
  `lotConsumptionBlock` (`:895-921`) -> dispatcher classification.
- Probe (seed 1 and 2): `{"ok":false,"code":"HARNESS_ERROR",
  "message":"tool sell_direct returned unregistered result code UNSOUND_LOT"}`.
- Effect: `flower_cull` (the only outlet that accepts `cull`) can never settle, and the agent is told the harness failed.
- Fix: register `UNSOUND_LOT` in both vocabularies; give the declared cull/disposal channel a lawful disposal path; return an explicit domain code.

---

## Medium

### F59-04 - Standing ratchets +2 per sale with no delivery obligation; the miss marker is dead
**Class: silent default.**
- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (`:150-191`): any positive quantity is `fulfilled`, no booking means on-time, `delivery_miss:<channel>` is read at `:171`.
- `delivery_miss:<buyer>` has **no writer** in `src/farmbench` (only readers `buyer-standing.ts:131`, `direct-channels.ts:171`, and a clear at `logistics.ts:2043-2045`).
- `sell_direct` creates no delivery booking; `schedule_delivery` books in `bu` against elevator slots (`logistics.ts:1295-1400`).
- Probe (seed 1 and 2): no booking -> `nextStanding: 52`; past-due booking -> `nextStanding: 48`.
- Effect: repeated 1-bunch sales ratchet standing (observed 60/70/80 at 10/20/30 sales, 82 persisted after 40), which scales the premium (and prices finished goods/zero-basis lots); `deliveryMissPenaltyCents` is always 0.
- Fix: require a same-day booking before awarding on-time standing, award once per order scaled by settled value, and either write the miss marker in `applyDeliveryWindowMisses` or delete the dead branch.

### F59-05 - `get_market_channels` advertises the headline premium, not the settled one
**Class: advisory-only helper (readout).**
- `src/farmbench/tools/registry/quotes.ts#getMarketChannels` publishes
  `effectivePremiumPct: channel.price_premium_pct ?? 0` (`:346`) and never calls
  `directPremiumPct` or `getBuyerStanding`.
- Probe (seed 1 and 2): read shows `18`; the sale applies `9%` at standing 50
  (`directPremiumPct(18, 50) = 9`).
- Fix: publish `directPremiumPct(headline, getBuyerStanding(state, channel.id).score)` and the standing beside it.

### F59-06 - A negative channel premium is silently clamped to zero
**Class: silent default.**
- `src/farmbench/engine/direct-channels.ts#channelPremiumPct` (`:207-210`) calls
  `clampPct` (`:78-83`), which floors at 0.
- `markets.json:118-132` declares `flower_cull` at `-60`; callers
  `market-channels.ts:1194` (crop) and `:1032` (livestock).
- Pure probe: `channelPremiumPct(-60) === 0`.
- Effect: the cull discount is dropped (masked today by F59-03).
- Fix: clamp signed `[-100, 200]` or move the cull discount to its own field.

### F59-07 - Bunching labour uses a detached wage literal
**Class: advisory-only helper (constant).**
- `src/farmbench/engine/direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` (`:7`) is
  `1800`; used by `#directLabourCostCents` (`:124-139`) and posted at
  `market-channels.ts:1280-1305` (and `:1065-1091` for livestock products).
- The calibrated loaded wage is `loadedWageCentsPerHour()` = `2168c/h`
  (`calibrated-livestock.ts:663-685`), and `apiary-quality.ts:250-267` uses it.
- Probe: `directLabourCostCents(2, 10) = 600`; `DIRECT_LABOUR_CENTS_PER_HOUR = 1800`
  vs `loadedWageCentsPerHour() = 2168`.
- Fix: resolve the loaded wage (or the bound worker's wage), literal as fallback.

### F59-08 - Three forked florist sale authorities price the same bunches differently
**Class: silent default (duplicate authority).**
- `sell_direct` on `florist_direct` (`market-channels.ts:1192-1376`).
- `settle_florist_demand` (`flower-enterprise.ts#settleFloristDemand:470-671`;
  tool `diversification.ts:597-640`) - raw market price, annual cap 120-480, no labour,
  no standing.
- `sign_specialty_contract`/`settle_specialty_contract` with `florist_recurring`
  (`specialty-contracts.ts:560-568, 997-1021`; `markets-specialty.ts`).
- Probe (seed 1 and 2): direct sale of 10 bunches = 6,500c gross - 600c labour;
  demand settlement of 10 bunches = 6,500c with no labour charge, cap `249` (seed 1) vs
  `211` (seed 2).
- Fix: one florist settlement authority; have the demand and recurring paths share its quote.

### F59-09 - `settle_florist_demand` culls the untouched remainder of a partial lot
**Class: silent default.**
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (`:583-613`) regrades
  every leftover bunch to `cull` after a partial take.
- Probe (seed 1 and 2): sell 10 of 100 -> `culledBunches: 90`, lot after
  `{"qty":90,"grade":"cull"}`.
- Fix: leave the remainder intact, or require the request to equal the lot quantity.

---

## Low

### F59-10 - An off-grade sale attempt destroys the lot and returns OK
- Probe (seed 1 and 2): 10 cull bunches offered to `florist_direct` ->
  `{"ok":true,"code":"OK","disposal":true,"disposedBunches":100,"costCents":2500}`.
- `market-channels.ts:763-796` disposes before returning `UNACCEPTED_GRADE`.
- Fix: return `UNACCEPTED_GRADE` with an explicit `dispose` option.

### F59-11 - The daily bunch cap is per crop, not per channel
- `market-channels.ts:938-960` keys the counter by `channel:crop:unit`
  (`direct-channels.ts#directSalesCounterKey:16-22`), so `cut_flowers` and
  `sunflower_flowers` each get 2,400/day against one declared channel cap.
- Fix: key by channel, or publish the per-crop split.

### F59-12 - The catalog `buyer_contact_id` never binds the florist's standing
- `markets.json:111,127` declare `elevator-staff`, but
  `buyer-standing.ts#buyerStandingKey` (`:27-31`) maps only the literal contact and
  `spot_elevator`; `sell_direct` passes `florist_direct`, and the probe persisted
  `counterpartyStanding: {"florist_direct": 52}`.
- So the contact id is decorative (the earlier claim that florist and elevator standing
  are lumped is not supported). Fix: drop the field or resolve it.

### F59-13 - A bunch delivery is booked in bushels against elevator slots, and the sale ignores the channel's morning slot
- `schedule_delivery` (`logistics.ts:1295-1400`) creates `unit: 'bu'` items for
  `florist_direct`, uses `spot_elevator` slots (`deliverySlotsForDest:242-252`) and the
  elevator capacity fallback; the miss penalty is 8c per bushel of bunches.
- `sell_direct` never reads `florist_direct`'s declared `delivery_slots: ["morning"]`
  (`markets.json:105`), so the slot is a catalog label only on the sale path.
- Fix: unit and slots from the target channel, and enforce the slot on the sale or delete it.

### F59-14 - The flower enterprise view carries no direct-channel terms
- `flower-enterprise.ts#flowerEnterpriseObservation` (`:927-968`) publishes budget,
  grade ladder and demand headroom but no premium, standing, capacity or labour terms,
  and `observe.ts:4358-4366` only adds it when a budget line is non-zero - which is
  unreachable while F59-01 stands. Fix: include the direct-channel readout or link it.

---

## Passing checks (no finding)

- **Caller-supplied price: no mint.** Forged `priceCents`, `grade`, `valueCents` and
  `premiumCents` were echoed in `ignoredArgs` and the honest/forged runs were identical in
  cash (10,005,900c), NAV (23,075,400c), inventory (90 bunches) and standing (52).
  `markets.ts#sellSpotLot:1032-1039` settles a caller price only when it is
  state-derived, and `sell_direct` passes a price it derived itself.
- Capacity is enforced with `CAPACITY_EXCEEDED` and no posting (`market-channels.ts:946-960`).
- Unit gates reject a bunch from bushel outlets (`market-sale-paths.ts#bushelOnlyLotBlock`)
  and `sell_spot` refuses flower crops before any quote (`markets-tool-sell-spot.ts:138-153`).
- Labour is a balanced cash debit with a pre-check (`market-channels.ts:1247-1305`).
- The accepted-grade gate is state-derived and caller grade labels are ignored
  (`market-channels.ts:667-682, 924-932`).
- Buyer standing is persisted where the next sale reads it
  (`buyer-standing.ts:152-177, 243-252`).
- `florist_direct` and `flower_cull` are real catalog channels routed by `sell_direct`
  (`markets.json:101-132`; `registry.ts:81,172`).
