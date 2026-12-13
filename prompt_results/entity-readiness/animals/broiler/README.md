# Broiler (`broiler`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-02-broiler.md`

**Scenario anchor (chosen, not simulated):** seed `farmer-seed-12`, ruleset `realism_v1`, opening scenario "300 day-old broiler chicks in a brooder pen", 365-day horizon (about five 63-day batches fit). No run was executed.

**Evidence base:** source-only audit of the current tree. Evidence classes are `source-verified`, `committed-artifact`, `runtime-probed` (none) or `historical`. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the batch loop exists at source - catalog identity and a 300-2,500 batch, 400c/head purchase, housing cap, broiler starter/grower/finisher phases at 21/42 days, heat intake and mortality, withdrawal and sale gates, a 21-day hatchery seam, 63-day grow-out to 3.5 kg, state-derived meat-chicken grading, live-sale-only value (no daily weight accrual to NAV), manure accrual/application, and HPAI reporting/depopulation. It is not fully functional because two processing outlets settle the same birds at different weights (B-F01), and overlapping batches corrupt one shared age/weight clock (B-F02).
- **Economic result: not established.** No fixed-seed run; the 130c/lb meat-chicken and 400c/head chick prices are provisional low-confidence anchors.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Fully functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Partially functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Partially functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding, lifecycle and timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily management chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Partially functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell timing and price by quality | Partially functional | [stage-09-sale-pricing.md](stage-09-sale-pricing.md) |
| 10 | Byproducts and manure | Partially functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Fully functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Finding summary

7 active findings: **0 Critical, 2 High, 4 Medium, 1 Low.**

| ID | Severity | Stage | Title |
|---|---|---|---|
| B-F01 | High | 8/9 | Carcass outlets disagree on weight basis (72% dressing vs full live weight) |
| B-F02 | High | 6 | Overlapping batches share one herd age/weight clock; placement resets it, removal does not |
| B-F03 | Medium | 5 | Natural HPAI draw exists; control zone/depopulation need an explicit report |
| B-F04 | Medium | 6 | Post-market `weightAtAgeKg` jump (lifespan equals days-to-market) |
| B-F05 | Medium | 4 | Thermal band authority is species-blind; poultry heat sensitivity is not encoded |
| B-F06 | Low | 3 | `SPECIES_RATIONS.broiler.required` lists all three phase SKUs; an age-less caller scores a correct bin incomplete |
| B-F07 | Medium | 10 | Manure is priced in the catalog but has no herd-to-lot sale outlet |

Details, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).
