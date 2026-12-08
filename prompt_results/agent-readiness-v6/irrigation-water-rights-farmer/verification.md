# Verification — irrigation and water-rights farmer

## Fixed setup

- seed: 42
- rulesetId: current ruleset
- opening scenario: "standard diversified farm"
- horizon: 365 days
- runtime: **not re-probed**

## What was verified (source-verified)

- Registry groups exist: `waterToolEntries` (`water.ts:107`), `waterOpsToolEntries` (`water-operations.ts:83`), `cropAnimalExpansionToolEntries` (`crop-animal-expansion.ts:70`), `fieldWorkToolEntries` (`field-work.ts:269`).
- Work-order creators: `createIrrigateWorkOrder` (`registry-work-orders.ts:2179`), `createFertilizerWorkOrder` (`:1190`).
- Engine authorities: `acquireWaterRight:222`, `checkIrrigationFeasibility:640`, `applyIrrigateCompletion:1594`, `applyWinteriseCompletion:1139`, `fieldWaterBudgetView:2026`, `setVariableIrrigation:136`, `settleVariableIrrigation:100`, `sensorIrrigationAdvice:197`, `armFrostProtection:322`, `advanceWaterOpsNight:417`, `servicePivot:600`, `setDrainageOutlet:637`, `frostProtectionOutcome:1335`, `winterisationStatus:959`, `burstPipeOutcome:991`, `etDeficitYieldFactor:308`, `WATER_STRESS_KY:195`, `waterStress:667`, `isTrafficable:677`, `assertSensingMarketingWaterState:70`, `frostHarvestGateForField:718`.
- F27-01: soil uses acre-weighted effective mm while permit volume and energy use appliedMm (`water-rights.ts:1749-1791`).
- F27-02: stage weights up to 1.5 multiply physical soil water (`water-rights.ts:819-849,1724-1760`).

## What was not verified

- Whether `schedule_fertigation` activates/settles both legs atomically (rollback on a failed fertilizer leg was not traced).
- Frost protection same-day Night resolution and actual-temperature outcomes end to end.
- Day-280 winterisation and burst-pipe repair recovery across the year boundary.
- Sale-outlet parity for moisture/quality/lien/delivery gates.
- Any 365-day profitability.

## rg / grep queries used

- `export function (acquireWaterRight|checkIrrigationFeasibility|applyIrrigateCompletion|...)` over `src/farmbench/**/*.ts`
- `createIrrigateWorkOrder|createFertilizerWorkOrder|waterOpsToolEntries|waterToolEntries|cropAnimalExpansionToolEntries|fieldWorkToolEntries|createLaborSystem|WATER_STRESS_KY|createMarketSystem`
- `settleVariableIrrigation|effectiveMm|vriSettlement|weighted|appliedMm` in `water-rights.ts`
- `export function irrigationStageWeight|STAGE_WEIGHT|irrigationStageWeight\(`

## Evidence summary

- source-verified: 1 High, 1 Medium, 1 Low.
- committed-artifact: none used.
- runtime-probed: none.
- historical: prior F27-01 treated as a lead and reproduced in current source.

## Enhancement pass

Re-read every report document against the prompt
(`prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`) and current
source. No runtime was executed; no lat CLI, harness, model provider or test
runner was invoked.

- **Re-verified (source-verified):** F27-01 at
  `water-rights.ts:1749-1791` + `variable-irrigation.ts:100-124`; F27-02 at
  `water-rights.ts:819-849,1724-1762`; F27-03 via the `lat.md/*.md` glob (the
  four named implementation-map files are absent).
- **Could not be re-verified without runtime:** whether the accounting split
  shows up as a real cash loss in a season, and the frost/winterisation paths the
  original report already marked unverified.
- **Grep/read queries used:** `applyIrrigateCompletion|settleVariableIrrigation|irrigationStageWeight|IRRIGATION_STAGE_WEIGHTS`;
  direct reads of `water-rights.ts:810-879`, `:1594-1933`;
  `variable-irrigation.ts:60-149`.
- **Evidence-class summary:** all enhancement claims are source-verified; no
  committed-artifact, runtime-probed or historical claim was added.
