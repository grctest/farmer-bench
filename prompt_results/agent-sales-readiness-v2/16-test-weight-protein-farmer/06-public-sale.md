# 06 — Public sale

## What the persona needs

The spot-sale tool must price the lot from the engine's graded quote, reject any caller-supplied price, and pay the same quality band the agent saw before sale.

## Docs intent

- [[crops.md#Crops and soil#Engine-authoritative settlement]]: `spotQuoteForLot` is the single pre-sale quote chain; `sellSpotLot` validates against the engine quote; a caller price above twice the quote is overridden unless marked state-derived.
- [[events-markets.md#Markets and prices]]: quotes are state-derived and settlement is on the graded lot.
- [[tool-catalog.md]]: `settle_elevator` ignores caller price/basis/premium (echoed in `ignoredArgs`).

## Source trace

- `spotQuoteForLot` ([markets.ts:860](/workspace/farmer-bench/src/farmbench/engine/markets.ts:860)) → `effectiveGradeForLot` → `settledLotPriceCents` ([market-sale-paths.ts](/workspace/farmer-bench/src/farmbench/engine/market-sale-paths.ts)).
- `sell_spot` ([markets-tool-sell-spot.ts:123](/workspace/farmer-bench/src/farmbench/tools/registry/markets-tool-sell-spot.ts:123)) resolves `settlementGradeCapForLot`, calls `settledLotPriceCents` and posts `sellSpotLot` with `priceIsStateDerived=true`.
- `IGNORED_SALE_PRICE_ARGS` rejects caller price keys up front (`CALLER_PRICING_IGNORED`) and `attemptedSpotOverrideArgs` echoes destination/buyer overrides.
- `settle_elevator` ([logistics.ts:1486](/workspace/farmer-bench/src/farmbench/tools/registry/logistics.ts:1486)) re-prices through `settledLotPriceCents`, then applies the malting premium/discount block.
- `settlementGradeCapForLot` ([crop-quality.ts:2884](/workspace/farmer-bench/src/farmbench/engine/crop-quality.ts:2884)) is the grade the spot tool actually feeds settlement (mycotoxin + persisted grade), not `effectiveGradeForLot`.

## Fixed-seed runtime evidence (`--seed 1`)

`probe-quality-chain.ts`, evening phase, 1,000-bu malting barley lot:

- `get_spot_quote` → `OK`, `priceCentsPerUnit 450`, `grade "malting"`.
- `sell_spot` → `OK`; result `priceCentsPerUnit 450` (market unit quote), `effectivePriceCentsPerUnit 450`, `grossRevenueCents 450,000`, `frictionCents 1,125`, `netRevenueCents 448,875`, cash delta `448,875`.
- Feed lot `sell_spot` → `OK`; result `priceCentsPerUnit 451` (ungraded unit quote), `effectivePriceCentsPerUnit 397`, `grossRevenueCents 397,000`, cash delta `396,007`.
- Caller price attempt (`priceCentsPerUnit: 9999`) → `INVALID_SALE`, `rejectionCode: "CALLER_PRICING_IGNORED"`, `ignoredArgs: ["priceCentsPerUnit"]`; no state change.
- `sell_spot` is phase-locked to `E`; called in the morning it returns `PHASE_NOT_ALLOWED` with `enablingTool: "advance_one_day"`.
- `settle_elevator` with a lot not at the elevator returns `NOT_AT_ELEVATOR`, `enablingTool: "haul_load"`, `nextTool: "activate_work_order"`.

## What works

- The engine quote is authoritative: a caller price is refused before posting; the sale price comes from `settledLotPriceCents`; the cash movement equals `grossRevenueCents` less the friction; grade drives the paid price (feed 397c vs malting 450c).
- The green-grade / `malting` / `feed` label is re-checked inside settlement (`settlementGradeCapForLot`, `cropQualityRefusal`), so a caller cannot relabel a feed lot as malting.
- `settle_elevator` ignores caller price keys and pays the malting premium.

## What is broken or missing for an agent

1. **`sell_spot` result field naming is misleading (Low).** In the feed sale the result contains `priceCentsPerUnit: 451` (the un-graded market quote) next to `effectivePriceCentsPerUnit: 397` (the price actually paid, matching `grossRevenueCents`). An agent reading `priceCentsPerUnit` as the settlement price will over-report revenue by ~14%. Fix: rename the quote field (`marketQuoteCentsPerUnit`) or add `paidPriceCentsPerUnit` and make `priceCentsPerUnit` the effective price.
2. **The premium rail is not reachable from `sell_spot` (High).** The spot tool is the advertised enabling tool for the quality schedule; it never pays the malting premium (see [05-malting-band.md](05-malting-band.md)). The only hint that another rail exists is the `NOT_AT_ELEVATOR` response on `settle_elevator`, which the agent gets only if it tries that tool.
3. **`sell_spot` cannot sell a non-elevator-stored lot without a haul (Medium).** With delivery enforcement, a lot not already at the elevator needs `scheduleHaul: true` (which schedules a haul, not a sale) or `haul_load` + `settle_elevator`. The probe's fresh lots needed `storageStructureId: 'elevator'` to reach `settle_elevator`; a real harvested lot needs a haul leg. Fix docs/observation hint: after `harvest_field`, point the agent at `haul_load`/`sell_spot scheduleHaul` explicitly.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **working for engine-price authority and caller-price rejection; misleading field names and missing premium link.**
