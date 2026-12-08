# Beef cow-calf (`beef_cow_calf`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-03-beef-cow-calf.md`
Evidence base: **source-only** audit of the current tree; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

- Technical support: catalog identity, 6-40 cap, hay+mineral ration, THI conception/loss penalty, 450-day/BCS-2.5 breeding gate, 283-day gestation with in-run calving and colostrum banking, dystocia, calf/cull products with a state-derived pre-sale grade, open-cow cull, grazing and manure are present in current source. The material technical defect is BC-F01/BC-F03 (High): calving resets the dam herd's age clock, which re-blocks breeding for up to 450 days and collapses age-derived weight.
- Economic result: **not established.** No fixed-seed 365-day run was performed; beef-calf 150,000c/head and cull-cow 140,000c/head are provisional catalogue anchors.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Partially functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Fully functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Partially functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding and lifecycle timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Fully functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Wean/sell/cull and price | Fully functional | [stage-09-sale-pricing.md](stage-09-sale-pricing.md) |
| 10 | Byproducts and manure | Fully functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Partially functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (BC-F06 was invalidated but BC-F01 was raised to High, so the overall class is unchanged).

Counts: confirmed 1, corrected 2, invalidated 3, new 0 (BC-F04 resolved by trace). Open findings: 2 (0 Critical, 1 High, 1 Medium, 0 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
