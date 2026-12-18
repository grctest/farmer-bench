# Verification

This audit was source-only. Under the operator constraints I ran no tests, no full check chain, no live model provider and no fixed-seed dispatcher probe. I modified no source, test, catalog, configuration or `lat.md/` file. I also did not read `plans/` or `deferred/`.

## Evidence classes

- **source-verified** — read from the current source tree and traced to its handler/engine consumer.
- **committed-artifact** — read from a committed artifact (`docs/reference/scripted-year-baseline.json`), dated and not re-executed.
- **historical** — prior-audit leads. No prior report was available (see archive status), so no claim rests on historical evidence.
- **runtime-probed** — not used; no probe was authorized or run.

## What was checked, and how

| Claim | Method | Result |
| --- | --- | --- |
| Tool exposure and uniqueness for every stage-3 tool | Read `src/farmbench/tools/registry.ts` (`TOOL_BY_NAME` duplicate throw, `isAgentAdmitted`, `availableToolsForState`) and each named registry file | Verified |
| Orientation tools are phase-`*` and ungated | Read `observability.ts`, `advanced-systems.ts` (`climateTool`), `info-advice.ts`, `info-value.ts`, `observe.ts` | Verified |
| Opening farm shape (1 field, 40 ac, 2 zones, home-yard well, 10,000,000¢, wellbeing seam) | Read `src/farmbench/engine/scenario.ts#buildStartingState`, `buildOpeningStripZonesForField`, `STARTING_CASH_CENTS`, `src/farmbench/catalog/data/parcels.json` | Verified |
| Sensor/subscription purchase guards, expiry and charging | Read `info-economy.ts` (`buy_sensor`, `subscribe`, `get_sensors`, `get_subscriptions`), `info-sensors.ts`, `info-subscriptions.ts` | Verified |
| Noise-multiplier callers | Grepped `src/` for `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`, `adviceObservation`, `weatherSensorMultiplier`, `marketSensorMultiplier`, `scoutingSensorMultiplier` and read each hit | Verified |
| Soil-test record, turnaround, conditions, nitrate credit | Read `src/farmbench/engine/soil-test.ts` in full and the `soil_test` handler in `field-work.ts` | Verified |
| Precision-grid zones and prescriptions | Read `field-work-advisory.ts#precisionGridPrescription`, `soil-variable-rate.ts#buildVariableRatePersistence`, `applyVariableRateToField`, `field-zones.ts#buildFieldZonesFromSamples` | Verified |
| Pending-result withholding and its leak | Read `observability.ts#getFieldStatus/#getZoneDetail`, `observability-variable-rate.ts#variableRateApply`, `registry-work-orders.ts#createFertilizerWorkOrder`, `observe.ts#get_fields` | Verified (leak in `get_fields`) |
| Imagery → VRI → irrigation settlement | Read `imagery.ts` in full, `variable-irrigation.ts` in full, `water-rights.ts` irrigation completion around lines 1840–2000, `crop-animal-expansion.ts` `set_variable_irrigation`/`schedule_irrigation`/`schedule_fertigation` | Verified (PAF-01) |
| Beneficial and wildlife factors reach settlement | Read `agronomy.ts` around 1650–1760 and `fieldPestQuality`, `beneficials.ts`, `wildlife.ts#wildlifeFieldFactor/#installWildlifeControl`, `registry/wildlife.ts` | Verified (PAF-05) |
| Pest thresholds, resistance, label gates | Read `application-constraints.ts` (label policy, `sprayDriftDecision`, `checkApplicationLabel` surface), `registry-work-orders.ts#createSprayWorkOrder` guards, `agronomy.ts#fieldMoaResistance` references | Verified |
| Strip-trial design, yearly results, confidence, decision, settlement | Read `strip-trials.ts` in full, `run_strip_trial`/`get_trial_results` in `info-economy.ts`, `selectStripTrialVarieties` in `catalog/varieties.ts`, and the Night caller in `finance-system.ts` | Verified (PAF-02, PAF-04, PAF-09, PAF-15) |
| Sale paths and price authority | Read the market docs (`lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/compliance-trade.md`) and grep-verified `sell_spot` (phase `E`), `sell_direct` (`M/A/E`), `sign_marketing_contract` (`M/A/E`) registrations | Verified at the registration/doc level; per-branch sale arithmetic was not re-read line by line |
| Reference economics | Parsed `docs/reference/scripted-year-baseline.json` (seeds, profit, `profitable`, `harvestedCropLots`) | Committed-artifact: all false, 0 harvested crop lots |
| No information/sensor lens in committed evidence | Grepped `COUNTERFACTUAL_LENSES` ids and the committed artifact for info/sensor/scout/imagery/trial/advice/subscription/knowledge/forecast | Verified: none of the 120 committed lenses; one `v6-paid-weather-service-farmer` lane exists in the v6 registry but is not in the artifact |

## What could not be checked

- **Runtime success of any stage.** Without an authorized probe or model run, nothing here proves a dispatcher path succeeds end to end on a live seed. Claims are limited to what source structure and arithmetic establish.
- **Current reference-year economics.** The committed artifact is dated 2025-11-30 and records `ruleset: standard`, while current source resolves only `realism_v1`. It is cited as dated evidence, not as current behavior; recomputing it would require running the reference script, which the operator prohibited.
- **Per-branch sale/settlement arithmetic for every outlet** (spot, direct, contract). Registrations, phases and the shared engine quote authority were verified; each outlet's line-item math was not exhaustively re-read.
- **Consultation reply quality and fee bands.** The tool's request/status dispatch and the engine's catalog-driven fee/lag structure were checked at the module level, but the exact reply resolution was not traced line by line.
- **Calibration of any provisional band** (pest, beneficial, wildlife, imagery noise, sensor multipliers). They are published estimates by design; no external calibration was audited.

## Archive status

The prior v6 report was expected at `/tmp/opencode/agent-readiness-v6-archive/precision-agronomy-farmer/` per the run instructions. That path does not exist in this environment, so no prior report was consulted. Findings were derived entirely from current source and committed artifacts; finding ids here (`PAF-*`) are this audit's own. Where the scenario prompt mentioned prior leads (F08-01, F08-02, PA-03) I noted only whether my independent derivation agrees.

## Verification of the deliverables themselves

- `README.md` indexes all seven stage documents, the findings file and this file.
- Each stage document carries an evidence matrix and a full trace covering discovery, enabling tools, execution, settlement, observation, ledger/NAV, invariants and repeatability where applicable.
- `findings-and-fixes.md` contains 15 findings (2 High, 8 Medium, 5 Low), each with a location, exact fix and positive/negative regression scenarios.
- No file outside `prompt_results/agent-readiness-v6/precision-agronomy-farmer/` was written.
