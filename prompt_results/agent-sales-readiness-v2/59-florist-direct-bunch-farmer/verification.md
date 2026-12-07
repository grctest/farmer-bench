# Verification

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365 days. No dispatcher probe was authorized,
so runtime behaviour is **not re-probed**.

## Evidence classes

- source-verified: read with `file:line`.
- committed-artifact: the reference lens list is committed source, read directly.
- runtime-probed: none.
- historical: none.

## Verified (source)

- The catalog has `florist_direct` and `flower_cull` with bunch units and accepted grades
  (`src/farmbench/catalog/data/markets/markets.json:100-132`); the prompt's "no florist channel"
  premise is stale.
- `sell_direct` enforces accepted grade after lot selection
  (`src/farmbench/tools/registry/market-channels.ts:715-738`), capacity
  (`:871-893`), labour (`:1138-1189`) and persists standing (`:1190-1216`).
- `directPremiumPct`/`directSalePriceCents`/`directCapacityRemaining`/`directLabourCostCents`/
  `directStandingDelta`/`directDeliveryOutcome`/`channelPremiumPct`/`channelAcceptsGrade`/
  `channelSaleUnit`/`directSalesCounterKey` all have live callers in `market-channels.ts` or
  `logistics.ts`.
- Lens 59 is a `proxyLens` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1551-1558`).

## Not verified

- A full 365-day bunch-sale run.
- Whether double-standing is intended.

## rg patterns

- `directPremiumPct|directSalePriceCents|directCapacityRemaining|directLabourCostCents|directStandingDelta|directDeliveryOutcome|channelPremiumPct|channelAcceptsGrade|channelSaleUnit|directSalesCounterKey`
- `directSaleEffectiveGrade|persistedFlowerSaleGrade|isFlowerLot|isFlowerCropId|flowerCoolingGate`
- `delivery_miss`, `florist`, `59-florist`, `get_market_channels`
