# Stage 4 — Best and worst use (`seed-*` / variety ids)

Persona: seed `1`, `realism_v1`, canonical opening `standard`, 365-day horizon.
Evidence class: **source-verified**; runtime not re-probed.

**Stage result: Partially functional.** A correct rate/window and a viable variety
improve stand and yield; thin stands, stale/saved seed, out-of-window planting and
over-application produce distinct, observable penalties. The intended "best rate"
for the two flower crops is not persisted because FLW-02, so their optimum stand
cannot be selected from the catalog band alone.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `plant_field`, `get_seed_population_guide`, `get_crop_guide`, `get_variety_ranking`, `get_replant_advice`, `get_planting_thermal_advice`. |
| Reachable | Pass | Rate and window advice are read-only phase `'*'` tools; planting needs seed inventory and a bound order. |
| Executed | Pass | Rate/window penalties are applied at work-order booking and at `applyPlantCompletion`. |
| Effective | **Partial** | Population factor, seed lot quality, planting date slope, frost/cold gate and variety yield factor all move yield; flower stand target missing (FLW-02). |
| Observable/recoverable | Pass | `population_out_of_band` warning, `COLD_SEEDBED_ZERO_YIELD` with enabling tool, `untested_saved_seed`, replant advice. |
| Settled/durable | Pass | Penalties settle in the same `applyPlantCompletion` path; no second charge. |
| Repeatable/economical | Pass (support) | Guard paths refuse without posting; economics unproven (Stage 8). |

## Complete trace

| Lane | Source-verified detail | Evidence class |
|---|---|---|
| Public tool/action + schema | `plant_field` (`field_work`, `'*'`) with `seedUnits`, `variety`, `seedLotId`, `finalPlantingOverride`, `trafficOverride`, `replant`; read tools `get_seed_population_guide`, `get_variety_ranking`, `get_replant_advice`, `get_planting_thermal_advice`. | source-verified |
| Registration + availability | `field-work.ts#fieldWorkToolEntries`, `w3-read-tools.ts#w3ReadToolEntries`, `observe.ts#observeToolEntries`, `observability.ts#observabilityToolEntries`; each spread once into `registry.ts#TOOL_REGISTRY`. | source-verified |
| Handler | `registry-work-order-planting.ts#seedPopulationOutcome`: `popFactor = seedUnits / targetUnits`, capped at 1, refuses below 0.2 with `minimumSeedUnits`; `populationWarning` when effective seeds/acre outside `SEED_POPULATION_BANDS`; `plantingFrostAssessment` and cold seedbed gate; `clampVarietyGddTarget` for variety maturity. | source-verified |
| Engine mutation | `crop-completion.ts#applyPlantCompletion`: date fitness via `plantingDateYieldFactor` and `finalPlantingCoverage` (`void_uninsured` × 0.7); `seedLotEstablishmentFactor` and `germinationFactor` for saved/untested seed; `yieldPopulationFactor = planterPopulationFactor × typical_final_stand_fraction`; `varietyYieldFactor`; `plantingSeedbedFactor`; `seedbedFactor`; frost stand failure risk. Excess seed is cash waste (no minted yield bonus because `popFactor` is capped at 1). | source-verified |
| Scheduler/Night caller | `engine/tick.ts#runTick` canonical order `scheduler` → `agronomy`; `crop-completion.ts#applyCropWorkOrderCompletion` settles completed plant orders; Night freezes final-stand/quality state. | source-verified |
| Persisted state + invariants | `FieldState.cropStand` carries `populationFactor`, `seedQuality`, `gddTarget`, `varietyId`, `frostRiskFlag`; `assertStateInvariants#assertCropStands`, `#assertFieldChemicalState`, `#assertLedger`. | source-verified |
| Observation/alert | `observability.ts#getCropGuide` and `w3-read-tools.ts#getSeedPopulationGuide` publish accepted bands; `engine/varieties.ts#rankVarietiesCanonical` discounts late maturity/frost; `engine/observe-alerts.ts` replant/crust alerts; `get_replant_advice` uses `remainingSeasonGddForDay`. | source-verified |
| Ledger/NAV settlement | Seed expense posted once at order activation; growing-crop NAV via `crop-valuation.ts#growingCropValueCents` priced by potential × cumulative quality × GDD progress; forced-liquidation haircut from `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`. | source-verified |

## Evidence matrix

| Claim | Exact source symbol / file | Evidence class | Verdict |
|---|---|---|---|
| Correct population improves the intended variable | `registry-work-order-planting.ts#seedPopulationOutcome`; `crop-completion.ts` lines 1025–1065 (`yieldPopulationFactor`) | source-verified | Pass |
| Under-application is penalised and refused below 20% | `seedPopulationOutcome` refusal `VALIDATION_ERROR`/`minimumSeedUnits` | source-verified | Pass |
| Over-application wastes cash without minting yield | `seedPopulationOutcome` cap at 1; `postPlantingSeedExpense` charges consumed lot value | source-verified | Pass |
| Stale/untested saved seed reduces establishment | `input-market.ts#mintOrderedSeedLot` (certified false defaults), `crop-completion.ts` `seedLotEstablishmentFactor`, `registry-work-order-planting.ts` 1210–1223 warning | source-verified | Pass |
| Out-of-window planting is penalised and visible | `timing-curves.ts#plantingDateYieldFactor`, `#finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`; `crop-completion.ts` 861–868 | source-verified | Pass |
| Cold seedbed refusal is specific and non-destructive | `registry-work-order-planting.ts` `COLD_SEEDBED_ZERO_YIELD` with `enablingTool: plant_field` (line 1899–1911) | source-verified | Pass |
| Flower crops have no catalog-derived persisted stand target | `crop-completion.ts` 1134–1138, `crop-zones.ts` 558–560 | source-verified | **FLW-02 (Medium)** |

## Findings touching this stage

FLW-02 (Medium). S-5 also distorts "best variety" choice but is traced in Stage 3/5.
Exact fixes and regressions in [findings-and-fixes.md](findings-and-fixes.md).
