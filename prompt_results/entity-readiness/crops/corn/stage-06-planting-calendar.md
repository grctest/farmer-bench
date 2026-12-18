# Stage 6 - Planting calendar: right, too early, too late

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState`, 365 days. No runtime probe: **not re-probed**.

## Verdict: Partially functional

The calendar is fully published and reaches several real gates: cold soil,
late-planting tiers, final-planting void, frost override and replant advice.
But the game publishes three different corn optima and settles against a
fourth combination depending on field shape: the catalog optimal window
(Apr 25-May 20), the legacy slope optimum (day 121), and the calibrated
penalty-free window (day 110-125, tiers from 131). Early-planting loss is priced
only on the zoned path, while the final-planting void is priced only on the
whole-field path.

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | Catalog window Apr 15-Jun 5, optimal Apr 25-May 20 | committed-artifact | `catalog/data/crops/corn.json` `planting` |
| 2 | RMA final planting day is 151 for corn (155 for corn_early) | source-verified | `engine/calibrated-finance.ts#RMA_CROP_PROFILES`; `engine/timing-curves.ts#FINAL_PLANTING_DAYS` |
| 3 | `PLANTING_SLOPES.corn` = optimum day 121, 0.004/day early, 0.009/day late, 10 C gate | source-verified | `engine/timing-curves.ts#PLANTING_SLOPES` |
| 4 | Calibrated corn window = 110-125, 10 C gate, 0.005/day 131-140 and 0.015/day from 141 | source-verified | `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` |
| 5 | Whole-field settlement prefers the calibrated curve whenever the crop is calibrated | source-verified | `engine/crop-completion.ts#applyPlantCompletion` |
| 6 | Zoned settlement uses the legacy slope only | source-verified | `engine/crop-zones.ts#plantZone` (`plantingDateYieldFactor`) |
| 7 | Post-deadline planting is allowed but voids insurance coverage, applying the 0.7 fitness factor | source-verified | `engine/timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `engine/crop-completion.ts` |
| 8 | The public planting tool refuses a caller `finalPlantingOverride` | source-verified | `tools/registry-work-order-planting.ts` (`coverage is derived from published state`) |
| 9 | The zoned path never calls `finalPlantingCoverage` | source-verified | grep: no reference in `crop-zones.ts`/`crop-zone-commit.ts` |
| 10 | Cold seedbed warns and reduces predicted germination; refused only at zero seed quality | source-verified | `tools/registry-work-order-planting.ts` (`plantingSeedbedAssessment`, `COLD_SEEDBED_ZERO_YIELD`); `engine/timing-curves.ts#germinationFactor` |
| 11 | A replant order rebinds seed, machine and operator and produces a new stand | source-verified | `tools/registry-work-order-planting.ts` (`replant` path), `engine/crop-zone-commit.ts` (`replantZone`), `engine/crop-zones.ts#replantZone` |
| 12 | Replant advice uses one remaining-season GDD formula | source-verified | `engine/varieties.ts#remainingSeasonGddForDay`, `#SEASON_GDD_PER_DAY`; `engine/timing-curves.ts#replantEconomics`, `#replantFeasibleForDay` |
| 13 | Insurance prevented-planting uses the same RMA calendar | source-verified | `engine/insurance-engine.ts#policyDeadlineDay`, `#preventedPlantingClaimKey`; `engine/finance/insurance-night.ts#insuranceSettlementNight` |
| 14 | Planting-window deadlines are published to the agent with a `plant_field` enabling tool | source-verified | `tools/work-order-planning.ts#plantingWindowDeadlines`, `#deadlineObservation`; exposed through finance obligations |
| 15 | Runtime calendar outcomes | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | `plant_field` (11, `*`; required field/crop/seed_units alternatives; optional `planterDepthIn`, `downForcePsi`, `trafficOverride`, `frostOverride`, `variety`, `seedLotId`, `zoneId`/`zones[]`), `get_replant_advice`, `get_upcoming_obligations`, `enroll_insurance`. |
| Registration / availability predicate | `TOOL_REGISTRY`; `plant_field` whole-field or zoned by `field.zones`; insurance tool group. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `#createZonedPlantingWorkOrder`; `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-zone-commit.ts` plant case. |
| Engine mutation | Stand `plantingFitness`, `gddTarget`, `populationFactor`, `seedQuality`; work-order effect `finalPlantingOverride` (internal only), `seedFrostGated`, `frostStandFailed`. |
| Scheduler / Night caller | Scheduler dispatch and completion; `crop-zones.ts` GDD advance; insurance Night settlement. |
| Persisted state / invariants | `CropStand.plantingDay/plantingYear/plantingFitness`; `WorkOrderEffectData`; `assertCropStands`, `assertInsuranceState`. |
| Observation / alert | `get_crop_guide` (`window`, `windowRunDays`, `finalPlantingDay`, `lateTiers`); `plantingWindowDeadlines` obligations; `outsideCatalogWindowWarning`; `REPLANT_REQUIRED` advice. |
| Ledger / NAV settlement | Seed expense, premiums and prevented-planting indemnity; late planting reduces yield potential and thus NAV and lot value. |
| Exact source symbol | `engine/timing-curves.ts#PLANTING_SLOPES`, `#calibratedPlantingYieldFactor`, `#calibratedPlantingSoilTempGate`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`; `engine/crop-completion.ts#clampVarietyGddTarget`; `engine/crop-zones.ts#plantZone`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-11 (Medium)** - three published corn optima disagree:
  catalog optimal DOY 115-140, `PLANTING_SLOPES` day 121, calibrated
  penalty-free 110-125 with late tiers from 131. An agent following the crop
  guide's "optimal" end of May 20 (DOY 140) pays 0.5%/day for May 11-20 under
  the calibrated settlement. `get_crop_guide` publishes the catalog window as
  the optimum while settlement reads the calibrated table.
- **FB-CORN-10 (Medium)** - whole-field calibrated settlement drops the
  published early slope (no penalty before day 110), while the zoned path
  applies `plantingDateYieldFactor` (0.004/day from the day-121 optimum). Same
  corn, same date, different penalty by field shape.
- **FB-CORN-02 (High)** - the zoned path never applies
  `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR`, so a post-day-151 corn
  planting on the opening zoned field keeps full fitness while the whole-field
  path takes the 0.7 void factor.
