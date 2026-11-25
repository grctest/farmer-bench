# Stage 3 — Completeness

`traceabilityComplete` is a genuine gate on livestock and finished-good sales, and now accepts `processedFromLotId` and object-shaped origins (a v1 gap closed). But the completeness it measures is *lot metadata*, not the chain-audit records the persona records, and grain sale paths never call it. An incomplete chain-audit row does not change buyer acceptance or price.

## What works

- `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:182-204`) requires a stable `id`/`productId` and one of `seedLotId`, `processedFromLotId`, `seedLot`, `harvestReport`, string `origin` or an object origin with a non-empty string value. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- The livestock sale calls it as `traceable: testedLot !== undefined && traceabilityComplete(testedLot)` (`tools/livestock/registry-livestock-sales.ts:372`); `finished-good` sales call it at `tools/registry/markets.ts:142` through `finishedGoodSaleBlock`.
- Harvested grain lots carry a `harvestReport` (`engine/crop-completion.ts:1132-1166`), so grain produced by the standard harvest path is traceable by construction; `collectLivestock` writes `origin` (`tools/livestock/registry-livestock.ts:859`). [[lat.md/crops#Crops and soil#Yield and harvest]]
- `traceabilityLotId` (`food-safety.ts:225-227`) returns `UNTRACEABLE` for an incomplete lot and is echoed in the sale receipt (`registry-livestock-sales.ts:436`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]

## What is broken or missing for an AI agent

- `traceabilityComplete` **never reads `state.chainAudit`**. Chain-audit completeness is a separate fact (`chain-audit.ts:33-82`), so recording custody duties cannot make a lot pass this predicate. (F-01)
- `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:103-673`) and `settle_elevator` (`tools/registry/logistics.ts:802-1431`) call `settledLotPriceCents` with grade/value/quality/standing but no traceability input; a traced and an untraced grain lot settle identically. (F-04)
- On the success path, `productQualityMultiplier`/catalog price (`registry-livestock-sales.ts:149-187,643-695`) and `settledLotPriceCents` (`market-sale-paths.ts:109-191`) contain no audit- or lineage-derived premium, so "complete chain improves realized cash" is false even when rejection is avoided. (F-03)
- `chainAuditReport`'s only effect is `stewardshipSignals.cleanAuditCreditCents`, explicitly "reported beside profit; never change the published basis" (`scoring.ts:646-647,681-697,752`). (F-03)

## How to fix

1. Pass an audit-derived completeness factor into `settledLotPriceCents` for all channels and into the livestock `traceable` argument, so the chain rows the agent files have a price effect.
2. Add a bounded traceability credit to the NAV fold (`collectRawSums`/`assembleNav`, `scoring.ts:371,453`) instead of only to `stewardshipSignals`.
3. Make `sell_spot`/`settle_elevator` reject or discount a lot whose `traceabilityComplete(lot)` is false when the persona's ruleset is selected.

## Evidence

`food-safety.ts:101-204,213-227`; `registry-livestock-sales.ts:362-436`; `markets.ts:135-152`; `markets-tool-sell-spot.ts:398-431`; `logistics.ts:1064-1097`; `market-sale-paths.ts:109-191`; `scoring.ts:646-647,681-697,752`. No fixed-seed trace-vs-untrace probe ran (EIO).
