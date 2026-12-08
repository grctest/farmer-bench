# Layer hen (`layer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-01-layer-hen.md`
Evidence base: **source-only** audit of the current tree (no runtime probe was authorised). Ruleset `realism_v1` (the sole ruleset, `resolveRunConfig`), default spatial/livestock settings, 365-day horizon. No seed was simulated, so no seed-specific result is claimed.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- Technical support: the core flock loop exists end to end - catalog identity, capped purchase, housing capacity, ration and heat intake, 21-day incubation, layer photoperiod/molt, egg accrual and graded collection, contaminated/floor-egg handling, spent-hen cull classification, range-egg premium, manure accrual and storage, mortality and HPAI reporting with a 6.2-mile control zone and depopulation indemnity.
- Economic result: **not established.** No fixed-seed 365-day run was executed, and source arithmetic alone cannot prove flock profitability. The reference egg price (320c/dozen) and spent-hen salvage (150c/head) are provisional/low-confidence catalogue values.

## Enhancement pass

Re-verified every finding against current source: 7 confirmed, 2 corrected (LH-F08b, LH-F10), 1 invalidated (LH-F02 - heat already reduces egg units through `effectiveYieldMultiplier`), 2 new (NEW-01 repeated molt, NEW-02 light program reaches only the first batch). The overall verdict is unchanged: the High registration trap (LH-F01) and the remaining Medium gaps still cap the entity below fully functional. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Partially functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Partially functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Partially functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding, lifecycle and timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Fully functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell/cull timing and price by quality | Fully functional | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) |
| 10 | Byproducts and manure | Fully functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Partially functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

Open findings: 11 active (0 Critical, 1 High, 5 Medium, 5 Low), plus 1 invalidated (LH-F02) - see [findings-and-fixes.md](findings-and-fixes.md).
Method and limits: [verification.md](verification.md).
