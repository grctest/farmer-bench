# Verification — dairy-cull and replacement farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; baseline lens 45; dated evidence.
- **historical**: prior DC-02 used as a lead and explicitly resolved/downgraded.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark livestock/dairy opening; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`livestockToolEntries` (`tools/livestock/livestock.ts`), `animalCareToolEntries`, `marketsToolEntries` (`tools/registry/`), `manageLivestockDepth` (`tools/livestock/registry-livestock-depth.ts`), `buyLivestock`/`sellLivestockProduct` (`registry-livestock-sales.ts`), `cullQuoteForHerd` (`registry-livestock.ts`); `TOOL_REGISTRY`/`availableToolsForState:714`/`exportToolSchemas:802`; `fallbackArgKeysFor:881`; `validateToolArgs` (`runner/tool-validation.ts:39`); `invokeTool:835`; `cullValueCents`/`defaultCullPriceCentsPerHead`/`DEFAULT_CULL_WEIGHT_KG` (`engine/livestock-breeding.ts`), `cullClassForHerd` (`livestock-cohorts.ts`), `cullPriceCurve` (`livestock-ration.ts`), `shouldDryOff` (`dairy-operations.ts:539`), `purchaseLactationDay:214`; `livestockSaleGate` (`engine/livestock-sale-gate.ts`), `arrivalStandstill` (`livestock-husbandry.ts`), `checkLivestockSaleAllowed` (`livestock-health.ts`), `saleGateForHerd` (`livestock-cohorts.ts`); `auctionFeeSchedule`/`AUCTION_BID_SPREAD_FRACTION`/`processorDeliverySlots`/`DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD`/`processorPickupFromSale` (`livestock-processing.ts`); `HOUSING_KINDS`/`HOUSING_FULL`/`checkHousingCapacity` (`housing.ts`); `replacementRate:361`/`replacementTargetForHerd:611` (`livestock-genetics.ts`); `SalesCullObservation` (`observe.ts:1522`).

## Repo-wide caller searches performed

`replacementTargetForHerd` → `registry-livestock-depth.ts:719`, `foundation.ts:324` (resolves prior "no live caller"). `settleDueProcessing` → `market-system.ts:324` (live Night caller). `lactating`/`lactationDay` → `registry-livestock-sales.ts:1562-1565` with fixed price at :1569 (grounds DC-01).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.
