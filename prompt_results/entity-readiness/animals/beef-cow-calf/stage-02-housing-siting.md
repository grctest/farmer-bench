# Stage 2 — Housing and siting: best and worst

## Scope

Managed pasture with a hay barn versus overstocked/overgrazed pasture or a
barn past capacity; show THI before stock is bought; confirm grazing rotation is
state the tick consumes.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Housing cap enforcement | `HERD_HOUSING_CAPS` (`livestock-constants.ts:51`, `beef_cow_calf: 40`) is read by the live tick density/overstock blocks (`livestock-tick.ts:260`,`:1132`), `herdWelfare` (`livestock-welfare.ts:98`), and `livestock-husbandry.ts`. | source-verified |
| Housing struct capacity | `housing.ts#checkHousingCapacity` gates `HOUSING_FULL`; `move_herd` (`housing.ts:1105`) and `create_housing` expose capacity. | source-verified |
| Grazing rotation state | Paddock state lives on `FarmState.paddocks`; `grazing.ts#advancePaddocksNight` runs on the Night pass in `createLivestockSystem`; `graze_paddock`/`rotate_pasture`/`check_rotation`/`establish_paddock` mutating tools exist (`housing.ts:1142`, `:1308`, etc.). | source-verified |
| Rest gate | `grazing.ts#PADDOCK_REST_DAYS_REQUIRED = 21`; `checkRotation` refuses a paddock with too little rest; `advancePaddocksNight` gains a rest day and regrows forage. | source-verified |
| Overgrazing effect | `pastureIntake` draws standing biomass per assigned acre (`livestock-tick-helpers.ts#pastureIntake`); grazing density feeds `overstockingConditionPenalty`/`overstockingMortalityUplift` (`livestock-tick.ts:1338-1342`), which feed `adjustedHealthPct` and condition. | source-verified |
| THI visible before purchase | `get_livestock_guide` and `get_herd_guide` publish forecast `tMaxC`; `herdClimateProjection` (`observe-views.ts`) publishes `thi`, `heatDanger`, thresholds and ceilings for every herd. No pre-purchase THI field exists in the catalog guide. | source-verified |
| Winter/forage | `isPastureGrowingSeason`, `winterRationForHousing` switch ruminants to stored hay in the cold season (`livestock-tick.ts:~1360`). | source-verified |

## Findings in this stage

- **F-02 (Medium)**: the forward-looking heat-window alert covers only
  `layer`, `feedlot` and `broiler`; see [findings-and-fixes.md](findings-and-fixes.md).
  Current-day THI/heatDanger is observable, but advance warning is not.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed | pass (paddock/rotation/move tools) | source-verified |
| Reachable | pass (establish paddock, assign pasture, move herd) | source-verified |
| Executed | pass (Night `advancePaddocksNight`, `pastureIntake`) | source-verified |
| Effective | pass (grazing density → health/condition; overstock → welfare) | source-verified |
| Observable / recoverable | partial (no beef heat-window alert, F-02) | source-verified |
| Settled / durable | pass (paddock forage persisted across ticks) | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified; one Medium observability finding.

