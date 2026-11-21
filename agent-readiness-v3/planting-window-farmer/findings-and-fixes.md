# Findings and fixes — planting-window farmer (v3)

This scenario has no v1 or v2 audit folder. All timing-specific findings below are **NEW**; the one cross-cutting blocker (PW-10) is **still-open** because it is shared with every crop persona and documented as needing external economic data. The final section maps the relevant cross-cutting findings from the related crops-only v1/v2 audits to their current status, verified against current source during this audit.

## Severity-ranked findings

| ID | Severity | Status | Location | One-line impact |
|---|---|---|---|---|
| PW-10 | Critical | still-open | `docs/reference/scripted-year-baseline.json`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | No fixed seed profits (seed 1 −$56,345.94); timing cannot clear fixed costs. |
| PW-01 | High | NEW | `src/farmbench/engine/timing-curves.ts:310,330,358,406,457` | Five calibrated timing helpers have zero live callers. |
| PW-02 | High | NEW | `src/farmbench/tools/registry/observability.ts:1009-1105`; `src/farmbench/engine/observe.ts:1608-1770`; `src/farmbench/providers/prompt.ts:95` | No optimum window or final deadline is agent-visible. |
| PW-03 | High | NEW | `src/farmbench/tools/registry-work-order-planting.ts:580-605` vs `src/farmbench/engine/crop-completion.ts:463-474` | Cold gate warns at booking, silently zeroes seed quality at settlement. |
| PW-05 | High | NEW | `src/farmbench/tools/registry-work-order-planting.ts:685-748`; `src/farmbench/engine/water-rights.ts:640-684` | Frost override writes `frostRiskFlag` nobody reads; `failedStandRisk` never rolled. |
| PW-04 | Medium-High | NEW | `src/farmbench/engine/crop-completion.ts:433,574` | Settlement prices completion day, not booking day; scheduler delay crosses deadlines. |
| PW-07 | Medium-High | NEW | `src/farmbench/engine/timing-curves.ts:192,358,406`; `src/farmbench/tools/registry-work-order-planting.ts:133-156` | Crusting and population replant triggers dead; replant economics recommend "abandon". |
| PW-08 | Medium | NEW | `src/farmbench/engine/agronomy.ts:957-965`; `src/farmbench/engine/timing-curves.ts:457,432-454` | Flowering heat is a binary kill; calibrated stage factor dead and stage names incompatible. |
| PW-06 | Medium | NEW | `src/farmbench/engine/timing-curves.ts:687-702`; `src/farmbench/engine/calibrated-finance.ts:132,145` | Two conflicting final-planting date tables. |
| PW-09 | Medium | NEW | `src/farmbench/tools/registry/insurance.ts:252-353` | Prevented-planting claim never checks the window was actually missed. |
| PW-11 | Info (n-a) | NEW | multiple | Verified working: settlement, GDD/advance, legacy timing pricing, deadline warning, replant, PP payout, tool schemas. |

## Exact fixes

### PW-01 — wire the calibrated Plan 29 tier functions (High)

- `src/farmbench/engine/crop-completion.ts:428-449`: for `calibratedPlantingCropForCrop(crop.id) !== null`, compute the date factor with `calibratedPlantingYieldFactor(group, plantingJanDay)` instead of `plantingDateYieldFactor`, and the gate with `calibratedPlantingSoilTempGate(group, field.soil.temperatureC)` instead of the raw `germinationFactor` threshold. Keep the legacy curve for other crops.
- `src/farmbench/engine/agronomy.ts` emergence branch (`:917-929`): apply `crustingEmergenceLossFraction(rainMmWithin48h, field.soil.texture)` to stand establishment; fall back to `crustingStandFactor` where no calibrated texture band applies.
- `src/farmbench/engine/observe.ts#buildObservation`: call `replantTriggered` for the candidate crops and emit a `replant_candidate` alert; call `floweringHeatYieldFactor` (see PW-08) for heat advisories.
- Add regression tests in `tests/unit/engine/calibrated-agronomy.test.ts` that assert the helpers are reached from the engine, not just that their math is correct. Regenerate golden/reference artifacts because standard physics changes.

### PW-02 — expose the calendar (High)

- `src/farmbench/tools/registry/observability.ts#getCropGuide` (`:1035-1105`): add `plantingWindows: {optimalStartRunDay, optimalEndRunDay, minSoilTempC, finalPlantingRunDay, lateTiers}` from `PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS` and `FINAL_PLANTING_DAYS`, converting Jan DOY with `runDayFromJanDayOfYear`.
- `src/farmbench/engine/observe.ts#namedDeadlines` (`:1608-1770`): push a `planting_window` deadline per unplanted crop with `enablingTool:'plant_field'`; make it appear on the 60-day horizon as the window opens.
- `src/farmbench/providers/prompt.ts:95`: print the current run day and open windows from the same helpers.

### PW-03 — one deterministic seedbed decision (High)

- `src/farmbench/tools/registry-work-order-planting.ts:580-605`: always compute `predictedSeedQuality` (not just for root crops) and store it on `effectData` as `seedQuality` (and `coldSeedbedC`). Block with `COLD_SEEDBED_ZERO_YIELD` for any crop whose predicted quality is 0, with an `enablingTool` hint such as `wait` / `plant_transplants` where available.
- `src/farmbench/engine/crop-completion.ts:463-474`: consume `effectData.seedQuality` rather than re-reading `field.soil.temperatureC` at completion.

### PW-04 — freeze the intended planting day (Medium-High)

- Add `intendedPlantingDay: state.clock.day` to `effectData` in `createPlantingWorkOrder` and the zoned builder; validate it in `src/farmbench/engine/state/invariants.ts` with the other plant effect checks.
- `src/farmbench/engine/crop-completion.ts:433,574`: use `effectData.intendedPlantingDay` for `plantingFitness`, `finalPlantingCoverage` and `createCropStand.plantingDay`; keep `completedClock.day` only for GDD start and publish any drift in the settlement result.
- Ensure `applyCropWorkOrderCompletion`'s consistency check (`:409-416`) also validates the new field.

### PW-05 — make the frost override priced (High)

- `src/farmbench/tools/registry-work-order-planting.ts:739-748`: pass `failedStandRisk` into `effectData` on the override path instead of only setting `frostRiskFlag`.
- `src/farmbench/engine/crop-completion.ts` plant settlement: draw on a new `planting.frost` stream in `src/farmbench/core/rng.ts#RNG_STREAMS`, and on failure create the stand as `stage:'failed'`, `deathCause:'frost'` (the replant path then becomes reachable). Otherwise clear `frostRiskFlag`.
- `src/farmbench/engine/observe.ts#buildObservation`: surface the pending frost risk and `enablingTool:'plant_field'` with `frostOverride` before the agent commits.

### PW-07 — crusting, population triggers, replant economics (Medium-High)

- See PW-01 for the crusting/`replantTriggered` wiring. Gate `replant:true` on a thin stand only when the `replant_candidate` alert exists, so the population trigger is a real decision point.
- `src/farmbench/tools/registry-work-order-planting.ts:133-153`: recalibrate `provisionalCropSeedCostCents` / `replantYieldFraction` against the reference yield/price bands so `replantEconomics` can return `replant`. This shares the external data dependency with PW-10.
- Publish the crust/rain and estimated plants/acre in the observation so the agent sees *why* it should replant.

### PW-08 — graded flowering heat (Medium)

- Add `calibratedFloweringStageFor(cropId, 'flowering')` in `src/farmbench/engine/timing-curves.ts` mapping `CropStage` (`src/farmbench/engine/phenology.ts:6-13`) to `VT_R1`/`R1_R2`/`anthesis` from `FLOWERING_HEAT_RULES` (`:432-454`), so `floweringHeatYieldFactor` can be called.
- `src/farmbench/engine/agronomy.ts:957-965`: track consecutive hot days on a bounded field seam and multiply `thermalQuality` by the helper's result via `src/farmbench/engine/phenology.ts#dailyQualityProduct`; reserve the hard `deathCause:'heat'` kill for genuinely extreme sustained heat.
- `src/farmbench/engine/observe.ts#buildObservation`: add a `flowering_heat` advisory with the forecast threshold and expected factor.

### PW-06 — one final-planting table (Medium)

- Make `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES[].finalPlantingDay` derive from `FINAL_PLANTING_DAYS` (`timing-curves.ts:687-702`), or merge the tables into one exported constant and import it in `src/farmbench/engine/insurance-engine.ts:134` and `src/farmbench/tools/registry-work-order-planting.ts:639`. This removes the 150/151 and 170/166 split.

### PW-09 — explicit prevented-planting trigger (Medium)

- `src/farmbench/tools/registry/insurance.ts:252-353`: either add `isPastFinalPlanting(crop, janDayOfYearFromRunDay(state.clock.day))` as a precondition (returning `WINDOW_NOT_MISSED`), or update the tool description and `lat.md/information-programs#Insurance` to state that the weather event alone is the trigger and `finalPlantingDay` is informational. Pick one; the current silent mismatch is the defect.

### PW-10 — profitability floor (Critical, external)

- Requires recalibrating fixed household draw, rent and per-acre yields against the `docs/reference` bands before `scripts/check-reference-year.ts` can enforce a profitability floor (`lat.md/validity-evidence#Baselines`). Do not add an arbitrary timing bonus. After calibration, re-measure a timing-optimized driver across seeds 1–3.

## Cross-cutting findings from the related crops-only v1/v2 audits (current status)

No v1/v2 folder exists for this scenario, so these are mapped from `agent-readiness/crops-only-farmer/` and `agent-readiness-v2/crops-only-farmer/` (reference only) and re-checked in current source:

- **Work orders bind or queue, seed charged only for runnable/queued orders — FIXED.** `src/farmbench/tools/registry-work-order-planting.ts:727-773`; probe returned an `active` bound order and settled stand. The old "seed consumed for a `proposed` order the scheduler never runs" defect is gone.
- **Caller-trusted insurance pricing removed — FIXED.** `claim_prevented_planting` reports `ignoredArgs:['guaranteeCentsPerAcre','factor']` when supplied and derives the amount from state (`src/farmbench/tools/registry/insurance.ts:309-352`).
- **No profitable fixed seed — still-open.** Reference seed 1 −$56,345.94; documented as needing external economic data in `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines`.
- **Observation publishes opportunities/deadlines — partially relevant.** `src/farmbench/engine/observe.ts#buildObservation` does publish named deadlines and opportunities, but none for the planting calendar (PW-02). This is a timing-specific residual, not a regression of the general fix.
- **Water-date invariant crash — FIXED in the current tree** per `lat.md/agent-readiness#Post-v2 remediation pass`; not re-probed because irrigation is outside this persona's scope.

## Verified-working inventory (PW-11)

- `plant_field` → active/bound work order → settled `cropStand`, GDD/stage advance (probe: day 1→4, GDD 0→1, stage emergence).
- Legacy `plantingDateYieldFactor` and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` applied at settlement (`crop-completion.ts:434-449,506-514`); probe: 121.8 on optimum vs 59.8 late.
- `past_final_planting` warning at order time and `finalPlantingOverride` suppression (`registry-work-order-planting.ts:639-651`).
- Frost-tender gate blocks without override; override books the order (`water-rights.ts:640-684`).
- `replant:true` resettles a failed stand; `REPLANT_REQUIRED` quotes state-derived economics (`registry-work-order-planting.ts:119-156`).
- Prevented-planting claim schedules and Night-pays real cash with `PREVENTED_PLANTING_PAID` notice (`registry/insurance.ts:244-353`, `insurance-engine.ts:269-325`, `finance/lending-night.ts:79`).
- Fallback schemas expose all planting/frost/override arguments (`input-schema-fallbacks.json`, `input-schema-fallbacks.ts#fallbackArgKeysFor`).
