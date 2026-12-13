# Feedlot (`feedlot`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-04-feedlot-cattle.md`

**Scenario anchor (chosen, not simulated):** seed `farmer-seed-14`, ruleset `realism_v1`, opening scenario "20 feeder cattle placed at 380 kg in a pen with a confinement barn", horizon 365 days (one 180-day finish plus a partial second). No run was executed.

**Evidence base:** source-only audit of the current tree. Evidence classes: `source-verified`, `committed-artifact`, `runtime-probed` (none), `historical`. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** the pen loop exists at source - catalog `feedlot` identity, a 60-head cap, 120,000c/head placement at 380 kg, facility binding (600/1,000 head), cattle-grain+hay ration with a silage substitute, THI/heat intake, pen-condition gain bands, withdrawal and sale gates, a 180-day growth target to 650 kg, state-derived beef carcass grade with a grass-only ceiling, carcass sale, manure accrual/application, mortality and invariants. It is not fully functional because the advertised `beef_feedlot` alias is unreachable (FF-F01), the age-based phase bands make a finisher phase penalized for the whole finishing period (FF-F02), and the two carcass outlets settle different weights (FF-F03).
- **Economic result: not established.** No fixed-seed run; the graded-carcass 210c/lb anchor and 120,000c/head placement price are provisional low-confidence values, and the outlet disagreement alone can swing a pen's revenue by ~60%.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Partially functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Fully functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Fully functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding and lifecycle timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily management chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Partially functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell timing and price by quality | Partially functional | [stage-09-sale-pricing.md](stage-09-sale-pricing.md) |
| 10 | Byproducts and manure | Partially functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Fully functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Finding summary

8 active findings: **0 Critical, 3 High, 4 Medium, 1 Low.**

| ID | Severity | Stage | Title |
|---|---|---|---|
| FF-F01 | High | 1 | Advertised `beef_feedlot` alias is rejected by the buy schema and canonicalizer |
| FF-F02 | High | 6 | Age-based phase bands make the finishing sequence unreachable; finisher ration is penalized 0.8 |
| FF-F03 | High | 8/9 | Carcass outlets disagree on weight basis (62% dressing vs full live weight) |
| FF-F04 | Medium | 6 | The 180-day growth curve is also the purchase age; `weightAtAgeKg(feedlot,180) = 650` vs 380 kg placed |
| FF-F05 | Medium | 8 | Grass-only grade can be laundered by one grain feeding (no ration history) |
| FF-F06 | Medium | 2 | No pre-purchase facility/THI/pen-condition brief in the livestock guide |
| FF-F07 | Medium | 10 | Manure is priced in the catalog but has no herd-to-lot sale outlet |
| FF-F08 | Low | 3 | Feed handler computes `phaseGainFactor` then discards it |

Details, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).
