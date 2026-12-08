# Broiler (`broiler`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-02-broiler.md`
Evidence base: **source-only** audit of the current tree; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.**

- Technical support: catalog identity, 300-2,500 batch bounds, 2,500 housing cap, phase rations, 21-day hatchery seam, 63-day grow-out to 3.5 kg, live/processing sale grading, manure accrual, mortality, HPAI reporting all exist in current source.
- Economic result: **not established.** Meat-chicken 130c/lb is a provisional anchor; no fixed-seed season was run.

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
| 9 | Sell timing and price by quality | Fully functional | [stage-09-sale-pricing.md](stage-09-sale-pricing.md) |
| 10 | Byproducts and manure | Fully functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Partially functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no material change; NEW-01 adds one Medium batch-age defect but not a new verdict class).

Counts: confirmed 6, corrected 1, invalidated 0, new 1 (BR-F03 remains needs-runtime). Open findings: 8 (0 Critical, 0 High, 4 Medium, 4 Low) - the original index line said "1 High, 3 Medium, 3 Low", which did not match its own findings table (3 Medium, 4 Low); corrected here. [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
