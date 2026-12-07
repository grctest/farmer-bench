# Flower enterprise budget - verification

## Evidence setup

- Seed: **42**; Ruleset: **current**; Opening scenario: **standard diversified farm**; Horizon: **365 days**.
- Runtime: **not re-probed**. No dispatcher probe authorized; no test runner, provider or lat CLI was run.

## Verified in source

- Flower crop catalog rows (bunch yield, bunch price, provenance): `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`.
- Indicator maths: `catalog/economics.ts:61-216`.
- Demand cap, headroom, settlement, disposal, budget, observation: `engine/flower-enterprise.ts:28-699`.
- Tools: `tools/registry/diversification.ts:561-641`.
- Grade ladder and persisted sale grade: `engine/grade-discounts.ts:58-64`; `engine/flower-quality.ts:240`.
- Cut labour rate and posting: `engine/labor.ts:19`, `:193-314`.
- Cooler capital/spec/operating cost and capacity gate: `engine/infrastructure-assets.ts:344-522`; `engine/market-system.ts:438`.
- Grading/packing lines: `engine/value-added-processing.ts:152-196`, `:619-701`.
- NAV infrastructure bucket: `engine/scoring.ts:578-589`.
- Observation inclusion: `engine/observe-views.ts:3648`; `engine/observe.ts:3231-3238`.

## Not verified

- A seed-42 365-day flower run and terminal state (not run).
- Actual realized bunch revenue and margin (not run; and the budget is incomplete).
- Whether every flower sale outlet has been enumerated (grep evidence, not proof).

## Queries used

`rg`: `cut_flowers|sunflower_flowers`; `cropEconomicIndicators|grossRevenueCentsPerAcre|seedCostCentsPerAcre|nitrogenCostCentsPerAcre|provenanceGaps`; `floristDemandCapBunches|flowerDemandHeadroom|settleFloristDemand|FLOWER_COOLER_CAPITAL_CENTS|flowerCoolerCapacityGate|GRADE_DISCOUNTS|settledLotPriceCents`; `flowerCutLabour|FLOWER_CUT_HOURS_PER_ACRE|flowerCutHoursForAcres|flowerCutPostingKey|FLOWER_COOLER_OPERATING_MEMO_PREFIX|flower_cooler`; `isFlowerLot|FLOWER_SALE_UNIT`.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | all technical claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt FBE-02..06 used as leads; FBE-05 confirmed resolved for NAV, FBE-02/03/04/06 re-confirmed in current source |

## Verdict

**Partially functional.** Technical support partial; economic result not established.
