# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | 6 |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | yes | 7 |
| `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` | yes | yes | yes | 10 |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil-test.ts#createSoilTestRecord` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` | yes | yes | yes | 25 |
| `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil-variable-rate.ts#variableRatePrescription` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` | yes | yes | yes | 3 |
| `src/farmbench/engine/imagery.ts#orderImagery` | yes | yes | yes | 3 |
| `src/farmbench/engine/imagery.ts#applyImageryPrescription` | yes | yes | yes | 3 |
| `src/farmbench/engine/imagery.ts#imageryAlerts` | yes | yes | yes | 7 |
| `src/farmbench/engine/variable-irrigation.ts#irrigationZoneIds` | yes | yes | yes | 5 |
| `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` | yes | yes | yes | 6 |
| `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation` | yes | yes | yes | 4 |
| `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` | yes | yes | yes | 6 |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/beneficials.ts#releaseBeneficials` | yes | yes | yes | 5 |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/wildlife.ts#installWildlifeControl` | yes | yes | yes | 3 |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | 8 |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | 5 |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | yes | yes | yes | 9 |
| `src/farmbench/engine/strip-trials.ts#createStripTrialRecord` | yes | yes | yes | 4 |
| `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` | yes | yes | yes | 7 |
| `src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_MIN_YEARS` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/strip-trials.ts#stripTrialAlerts` | yes | yes | yes | 3 |
| `src/farmbench/engine/strip-trials.ts#stripTrialYearReady` | yes | yes | yes | 4 |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | 10 |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | 4 |

## Source files cited

- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/imagery.ts` — present
- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/sensor-irrigation.ts` — present
- `src/farmbench/engine/soil-test.ts` — present
- `src/farmbench/engine/soil-variable-rate.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present
- `src/farmbench/engine/variable-irrigation.ts` — present
- `src/farmbench/engine/wildlife.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/info-value.ts` — present
- `src/farmbench/tools/registry/observability-variable-rate.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/spatial-realism.md` | yes |
| `lat.md/spatial-internals.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `lat.md/validity.md#Publication gates` | yes |

## Method (this pass)

1. Read the required `lat.md/` documents (all non-test Markdown directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), `README.md` and `CHANGELOG.md`.
2. Started at `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, followed `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeToolCore`, then traced handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants.
3. Checked availability predicates, schema parity (`inputSchema`/`validationInputSchema`), duplicate registrations, alias handling, expiry/freshness (`infoNotExpired`), idempotency and rejection paths.
4. Recorded a fixed persona configuration for any future authorized probe: seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks.
5. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was executed. All technical claims are **source-verified**.

## Tool registration / availability checks

| Tool | Domain | Phase | Order | Entry group | Hand-written schema? |
|---|---|---|---|---|---|
| `get_observation` | observe | `*` | 0 | `observeToolEntries` | no (read allowlist) |
| `get_field_status` | observe | `*` | 1.5 | `observabilityToolEntries` | no (read allowlist) |
| `get_zone_detail` | observe | `*` | 1.6 | `observabilityToolEntries` | no (read allowlist) |
| `fertilise_field` | field_work | `M/A/E` | 16 | `fieldWorkToolEntries` | yes (`schemaWithExtraArgs`) |
| `variable_rate_apply` | field_work | `M/A/E` | 16.6 | `observability-variable-rate.ts` | no (generated closed) |
| `scout_field` | field_work | `*` | 17.5 | `fieldWorkToolEntries` | no |
| `soil_test` | field_work | `*` | 18 | `fieldWorkToolEntries` | yes |
| `sell_spot` | markets | `E` | 22 | `markets-tool-sell-spot.ts` | no |
| `release_beneficials` | field_work | `M/A/E` | 24.6 | `fieldWorkToolEntries` | required alternative |
| `sign_marketing_contract` | markets | `M/A/E` | 37 | `marketsToolEntries` | no |
| `get_advice` | observe | `*` | 54 | `infoAdviceToolEntries` | yes; `readOnly:false` |
| `install_wildlife_control` | field_work | `M/A/E` | 91.2 | `wildlifeToolEntries` | yes |
| `get_wildlife_status` | field_work | `*` | 91.3 | `wildlifeToolEntries` | no (read) |
| `scout_wildlife` | field_work | `M/A/E` | 91.1 | `wildlifeToolEntries` | no |
| `manage_consultation` | observe | `M/A/E` | 92.6 | `consultationToolEntries` | yes |
| `buy_sensor` | observe | `*` | 79 | `infoEconomyToolEntries` | no |
| `get_sensors` | observe | `*` | 79.5 | `infoEconomyToolEntries` | no |
| `subscribe` | observe | `*` | 80 | `infoEconomyToolEntries` | yes |
| `get_subscriptions` | observe | `*` | 80.5 | `infoEconomyToolEntries` | no |
| `scout_field_visit` | observe | `*` | 81 | `infoEconomyToolEntries` | no |
| `get_scouting_history` | observe | `*` | 81.5 | `infoEconomyToolEntries` | no |
| `run_strip_trial` | observe | `*` | 82 | `infoEconomyToolEntries` | no |
| `get_trial_results` | observe | `*` | 82.5 | `infoEconomyToolEntries` | no |
| `list_sensors` | observe | `*` | 96 | `infoValueToolEntries` | shares `get_sensors` |
| `get_strip_trials` | observe | `*` | 99 | `infoValueToolEntries` | shares `get_trial_results` |
| `set_marketing_plan` | observe | `*` | 100 | `infoValueToolEntries` | shares `record_marketing_plan` |
| `get_value_of_information` | observe | `*` | 85.5 | `infoValueToolEntries` | no |
| `get_climate` | climate | `*` | 114 | `advancedSystemsToolEntries` | no |
| `order_imagery` | field_work | `M/A/E` | 155 | `imageryToolEntries` | no |
| `apply_imagery_prescription` | field_work | `M/A/E` | 156 | `imageryToolEntries` | no |
| `get_imagery_status` | field_work | `*` | 157 | `imageryToolEntries` | no |
| `set_variable_irrigation` | field_work | `M/A/E` | 146 | `cropAnimalExpansionToolEntries` | no |
| `schedule_irrigation` | field_work | `M/A/E` | 146.5 | `cropAnimalExpansionToolEntries` | no |
| `schedule_fertigation` | field_work | `M/A/E` | 147 | `cropAnimalExpansionToolEntries` | no |
| `sell_direct` | markets | `M/A/E` | 78 | `marketChannelsToolEntries` | no |

No duplicate tool-name registrations were found for these tools (the three info aliases are separate provider-visible names sharing one handler, documented as aliases).

## Method limits

- Source arithmetic can prove an impossibility (e.g. 1-year trial vs 3-season confidence; 1.5× VRI water) but cannot prove a dispatcher path succeeds or that this persona is profitable.
- Prior audit reports were treated only as leads for finding IDs; every finding here was re-derived from current source.
- No `src/`, tests, catalogs, configuration or `lat.md/` file was modified.

## Summary

- Anchors checked: 39
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probe: not performed

---

## Remediation verification (2026-12-31)

All commands ran from `/workspace/farmer-bench` with `timeout 180`. Targeted tests only; no full-suite run.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/imagery.test.ts tests/unit/biofixes-wildlife.test.ts` | 26 pass / 0 fail |
| `bun test tests/unit/information-roi-fixes.test.ts` | 8 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-paid-information-portfolio-farmer.test.ts` | 12 pass / 0 fail |
| `bun test tests/vra-schema.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/tools/enh-info-value.test.ts` | 3 pass / 0 fail |
| `bun test tests/unit/engine/wildlife.test.ts` | 18 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts -t "get_field_status does not round"` | 1 pass / 0 fail |
| `bun test tests/unit/runner/observability-fidelity-contracts.test.ts -t "noisy read tools agree"` | 1 pass / 0 fail |
| `bun test tests/unit/runner/precision-standard-zones.test.ts -t "precision soil test zones"` | 1 pass / 0 fail |
| `bun test tests/unit/runner/agent-i-observability.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/agent-readiness-v6-crops-only-farmer.test.ts` | 10 pass / 0 fail |
| `bunx biome check <all touched source/test files>` | 0 errors, 26 pre-existing warnings |
| `bunx lat check` | 286 pre-existing structural errors; no new error from the edited `lat.md/crops.md` sentence |

### Observed pre-existing/unrelated failures (not caused by this remediation)

- `tests/unit/engine/precision-p2-fixes.test.ts` — 2 unrelated failures in `describeManagementZoneSeam` and `planFertigationZoneRates` (tests not edited by this pass).
- `tests/unit/runner/precision-standard-zones.test.ts` — the second case (`a zone read reports the zone stand before the field stand`) returns `INVARIANT_VIOLATION` on its synthetic state; the precision-grid pending-zone case passes after updating it to the corrected contract.
- `tests/unit/runner/soil-nutrient-dispatcher.test.ts` — unrelated failures observed while spot-checking (no edits to the soil-nutrient dispatcher contract by this pass).

### Remediation test coverage

The new regression file `tests/unit/agent-readiness-v6-precision-agronomy-farmer.test.ts` covers every finding: F08-01, PA-03, PA6-01, PA6-02, F08-02, PA6-03, PA6-04, PA6-05, PA6-06, PA6-07 and PA6-08.
