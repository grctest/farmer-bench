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

## Implementation status

Implemented and verified after the 2026-12-31 audit re-check. Reports 38, 59, 60 and 61
had already landed the shared direct-channel standing, flower-cull outlet and
`settle_florist_demand` unification; this pass verified them and closed the remaining
gaps (the flower-aware `get_quality_schedule` and the documented contract resolutions).
No finding is left partially implemented or deferred.

| Finding | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| H1 — `flower_cull` unreachable for a cull flower lot | HIGH | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts#sell_direct` (`cullOutletGradeAllowed` skips the generic `UNSOUND_LOT` block only for a flower cull lot at a cull channel; observed in tree from reports 59/60); `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (worst-of stamped/snapshot flower grade). | Probe seed 1 & 2: cull lot → `flower_cull` `OK`, `priceCentsPerUnit 159`, `revenueCents 1590`, `grade cull` (was `UNSOUND_LOT`); `tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts` — "a cull flower lot sells on flower_cull while a food cull lot stays unsound". |
| H2 — `settle_florist_demand` bypassed standing, premium and labour | HIGH | Implemented and verified | `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (uses `floristDirectChannelTerms`, `directSalePriceCents`, `directLabourCostCents`, `directSaleDeliveryOutcome`, `recordBuyerSale`, `bookValueIsCostBasisOnly`; landed by report 59). | Probe seed 1 & 2: 50 stored `florist_c` → `revenueCents 27650` (553 c/bunch), `labourCents 3000`, standing `50 → 52`; new test "a pure florist_c settlement pays the premium, charges labour and raises standing". |
| M1 — wrong-channel cull request disposed the lot and charged cash | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/market-channels.ts#sell_direct` (flower grade refusal returns `UNACCEPTED_GRADE` with `suggestedChannel: 'flower_cull'` and the state unchanged; landed by report 59). | Probe seed 1 & 2: cull lot → `florist_direct` → `UNACCEPTED_GRADE`, `cashDelta 0`, `remainingBunches 100` (was `-250` and 90 left); new test "a cull flower lot refused at florist_direct leaves state untouched". |
| M2 — observation pointed bunch lots at `sell_spot` | MEDIUM | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`enablingTool: 'sell_direct'` and `saleChannel` for flower bunches; landed by report 59). | Probe seed 1: `saleableLots[0].enablingTool === 'sell_direct'`, `saleChannel === 'florist_direct'`, `netQuoteCentsPerUnit 721`; existing test `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("observation publishes channel terms, accepted grades and the sell_direct route"). |
| M3 — forged `grade` ignored and echoed, not rejected | MEDIUM | Implemented and verified (design resolution) | `lat.md/flowers.md` (documents that direct settlement reads only the persisted grade and caller `grade`/`premiumCents`/price aliases are echoed in `ignoredArgs`, while a closed-schema tool rejects them at the boundary); existing `src/farmbench/tools/registry-types.ts#CALLER_ATTESTATION_ARG_KEYS`, `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `market-channels.ts#sell_direct` (`ignoredInputArgs`). | Probe seed 1 & 2: forged `grade`/`premiumCents` on stored `florist_c` → `OK` at stored `florist_c` 553 with `ignoredArgs`; `settle_florist_demand` with `grade`/`priceCents` → `VALIDATION_ERROR`, cash Δ 0. New tests "sell_direct echoes forged grade and price keys and prices the stored grade" and "settle_florist_demand rejects caller attestation keys at the boundary". Intentional: the repo-wide boundary contract (lat.md/tool-domains.md) is ignore-and-echo on permissive sale outlets, not hard reject; no caller key ever reaches settlement. |
| M4 — no combined grade×standing pre-sale quote; flower `get_quality_schedule` grain-worded | MEDIUM | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#getQualitySchedule` (flower-aware description; `flowerGradeOrder`, `flowerGradeLadder`; new `lotId` branch returning `grade`, `gradeDiscountRate`, `buyerStanding`, `headlinePremiumPct`, `effectivePremiumPct`, `basePriceCentsPerUnit`, `channelPriceCentsPerUnit`, `netQuoteCentsPerUnit`, `saleChannel`, and `enablingTool: 'sell_direct'`; crop defaults from the named lot). | New tests "a florist_c lot quotes the standing-scaled, haircut bunch price before sale" (`netQuoteCentsPerUnit 553`, `enablingTool sell_direct`, ladder 0/8/22/65) and "a grain crop keeps the capture enabling tool and publishes no flower ladder". |
| M5 — "lower of booked value and quote" cap bypassed on premium channels | MEDIUM | Implemented and verified (design resolution) | `lat.md/enterprise-economics.md#Chains and sale paths` (documents `bookValueIsCostBasisOnly` for premium channels, graded registers and finished goods); `src/farmbench/engine/market-sale-paths.ts` `SettledLotPricingInput.bookValueIsCostBasisOnly` and `settledLotPriceCents` docstrings. | New test "a low booked value does not cap the engine-derived premium quote" (premium flag → 652 c on a 709 quote; without the flag the booked 10 c still caps). Intentional: the engine-derived premium is the price authority, the quote remains the upper bound so no minting is possible. |
| L1 — post-harvest fallback stamped an ungraded flower lot as `florist_c` | LOW | Implemented and verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` (hand-grading branch uses `persistedFlowerSaleGrade(lot)`, landed earlier). | New test "hand grading a grade-less flower lot stamps cull, not florist_c". |
| L2 — shared `cull` key loses flower provenance | LOW | Implemented and verified | `market-channels.ts#sell_direct` (`cullOutletGradeAllowed` scoped to `isFlowerLot`); `food-safety.ts#lotGradeHoldQuarantineBlock` still blocks `cull` for every food/grain lot. | New test "a cull flower lot sells on flower_cull while a food cull lot stays unsound" asserts the corn cull lot returns `UNSOUND_LOT` while the flower cull lot sells. |
| L3 — `settle_florist_demand` leaves unsold remainder as `cull` | LOW | Implemented and verified | `flower-enterprise.ts#settleFloristDemand` (remainder set to `cull` and returned to inventory); reachable via `flower_cull` once H1 is fixed. | New test "the unsold remainder is culled and can clear through flower_cull" (50 culled bunches sell at `flower_cull` `OK`). |
| L4 — direct bunch sales could never earn the on-time standing bonus | LOW | Implemented and verified | `src/farmbench/engine/direct-channels.ts#directSaleDeliveryOutcome` (books the same-day sale delivery row; landed by reports 59). | Probes seed 1 & 2: every `sell_direct` / `settle_florist_demand` bunch sale now reports `nextStanding 52` from `50` (was 48); existing test in `tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` ("a clean sale earns the on-time credit..."). |
