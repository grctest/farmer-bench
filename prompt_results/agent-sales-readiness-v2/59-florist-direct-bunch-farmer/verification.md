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

## Enhancement pass

### Re-verified against current source

- Direct-channel helpers and their live callers (`src/farmbench/engine/direct-channels.ts:11-215`):
  premium, bunch price, capacity key/remaining, labour, standing delta, delivery outcome, clamp.
- `sell_direct` handler (`src/farmbench/tools/registry/market-channels.ts:600-1257`): accepted-grade
  gate, capacity check, standing read, price derivation, counterparty terms, labour posting,
  standing persistence.
- Grade resolvers (`market-channels.ts:120-150`, `src/farmbench/engine/flower-quality.ts:240-255`).
- Counterparty price terms (`src/farmbench/engine/market-sale-paths.ts:595-709`).
- Delivery-miss Night pass (`src/farmbench/engine/market-system.ts:884-989`) and standing blend
  (`src/farmbench/engine/buyer-standing.ts:93-145`).
- Catalog channels (`src/farmbench/catalog/data/markets/markets.json:100-132`).
- `get_market_channels` does exist (`src/farmbench/tools/registry/quotes.ts:274-345`, registered at
  `:1184`) - Stage 1/7 corrected.
- Second florist outlet `settle_florist_demand`
  (`src/farmbench/tools/registry/diversification.ts:598-640`,
  `src/farmbench/engine/flower-enterprise.ts:236-460`).

### Could not be re-verified

- A full 365-day bunch-sale run: no probe authorized (seed 42, current ruleset, standard
  diversified farm, 365 days if run).
- Whether the double-standing is intended.

### Queries used

- `buyer_contact_id|buyerStandingKey|resolveBuyerStandingKey`
- `flowerEnterpriseObservation|settleFloristDemand|flowerDemandHeadroom`
- `get_market_channels|getMarketChannels`
- `counterpartyStanding|delivery_miss|applyDeliveryWindowMisses`

### Evidence-class summary

- source-verified: all 7 original findings and NEW-01.
- committed-artifact: lens 59 is a committed priced proxy
  (`lifecycle-drivers-environmental.ts:1551-1559`).
- runtime-probed: none.
- historical: none.

### Dispositions

6 confirmed, 1 corrected (F59-01), 0 invalidated, 1 new (NEW-01).
