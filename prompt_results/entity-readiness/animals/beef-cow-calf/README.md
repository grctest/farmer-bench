# Beef cow-calf (`beef_cow_calf`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-03-beef-cow-calf.md`

**Scenario anchor (chosen, not simulated):** seed `farmer-seed-13`, ruleset `realism_v1`, opening scenario "6 purchased beef cows on pasture with a hay barn", horizon 365 days. A 283-day gestation fits inside 365; a 343-day calving interval leaves 22 days of slack. No run was executed.

**Evidence base:** source-only audit of the current tree. Evidence classes: `source-verified`, `committed-artifact`, `runtime-probed` (none), `historical`. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical support:** identity, 6-40 herd cap at 150,000c/head, pasture/rotation, hay+mineral ration, THI conception and gestation loss, dystocia, the 2-day colostrum window, breeding age/BCS gates, 283-day gestation, weaning premium, cull classification, manure application, mortality and invariants all exist at source. It is not fully functional because a calving folds the calf into the dam herd and resets the herd's age (C-F01), a purchased bred cow is silently open (C-F02), and the open-cow cull class fires immediately after calving with a `daysOpen` field no code ever writes (C-F03).
- **Economic result: not established.** No fixed-seed run; the beef-calf (150,000c/head) and cull-cow (140,000c/head) anchors are provisional low-confidence values.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Fully functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Fully functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Fully functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding and lifecycle timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily and seasonal chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Partially functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Wean, sell or cull and price | Partially functional | [stage-09-sale-cull-pricing.md](stage-09-sale-cull-pricing.md) |
| 10 | Byproducts and manure | Partially functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Fully functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Finding summary

7 active findings: **0 Critical, 3 High, 3 Medium, 1 Low.**

| ID | Severity | Stage | Title |
|---|---|---|---|
| C-F01 | High | 6 | Calving folds the calf into the dam herd and resets the whole herd's age |
| C-F02 | High | 1/6 | A purchased "bred" cow is silently open (`daysBred` accepted, `bred` hard-coded false) |
| C-F03 | High | 9 | `daysOpen` has no writer and any open status marks a fresh calver as an `open_cow` cull |
| C-F04 | Medium | 8/9 | Calf settlement is flat per head; live weight above the wean gate does not change price |
| C-F05 | Medium | 6 | Sire EPD consequences stop at birth weight/dystocia; `selectionIndex` has no live caller |
| C-F06 | Medium | 10 | Manure is priced in the catalog but has no herd-to-lot sale outlet |
| C-F07 | Low | 3 | Catalog `beef_cow_calf.feed` includes the poultry `layer-ration` SKU |

Details, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).
