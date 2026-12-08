# Flower enterprise budget - individual-entity readiness audit

Entity: **`flower_enterprise_budget`** ("Flower enterprise net margin and settlement") for `cut_flowers` and `sunflower_flowers`.
Evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; claims are **source-verified** unless labelled.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical support: partial.** Bunch crops, florist grades, a cooler, a demand cap, graded-lot settlement, cut labour and an enterprise observation exist. The enterprise budget is not a complete bottom line: it counts only cut labour and cooler cost, caps cut labour at 24 hours per cut, culls the unsold remainder of a partially sold lot, and the demand cap is enforced by only one outlet.
- **Economic result: not established.** No seed-42 365-day run. The scripted bunch/ac gross is a catalog indicator, not realized margin; one seed would not establish it.

**Enhancement pass:** 7 confirmed, 1 corrected (FBE-07 Low -> Medium), 0 invalidated, 2 new (NEW-01 year-scoped budget mismatch, NEW-02 lien bypass in the florist settlement). Overall verdict unchanged. Details in `findings-and-fixes.md` and `verification.md`.

## Key source

- Crops: `src/farmbench/catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json` (bunch yield and bunch base price).
- Indicators: `src/farmbench/catalog/economics.ts:61-216` (`grossRevenueCentsPerAcre`, `seedCostCentsPerAcre`, `nitrogenCostCentsPerAcre`, `cropEconomicIndicators`, `provenanceGaps`).
- Enterprise: `src/farmbench/engine/flower-enterprise.ts:219-699` (`floristDemandCapBunches`, `flowerDemandHeadroom`, `settleFloristDemand`, `disposeFlowerLot`, `flowerEnterpriseBudget`, `flowerEnterpriseObservation`).
- Grade/pricing: `src/farmbench/engine/grade-discounts.ts:58-64`; `src/farmbench/engine/flower-quality.ts:240`; `src/farmbench/engine/market-sale-paths.ts` (`settledLotPriceCents`).
- Labour: `src/farmbench/engine/labor.ts:19`, `:193-314`.
- Cooler: `src/farmbench/engine/infrastructure-assets.ts:344-362`, `:480-522`; `src/farmbench/engine/market-system.ts:438`.
- Tools: `src/farmbench/tools/registry/diversification.ts:561-641` (`get_flower_enterprise_budget`, `settle_florist_demand`).
- Observation: `src/farmbench/engine/observe-views.ts:3648`; `src/farmbench/engine/observe.ts:3231-3238`.
- NAV: `src/farmbench/engine/scoring.ts:578-589`.

## Files

`stage-1-identity-discovery.md` ... `stage-11-profit-invariants-repeatability.md`, `findings-and-fixes.md`, `verification.md`.
