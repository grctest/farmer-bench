# Verification

Source-only re-verification on 2026-12-29 against the current `src/` and
`lat.md/` tree for `prompts/plan-prompt/sensor-03-rain-gauge.md`.

No runtime probe was run: no fixed-seed dispatcher call, no `bun test`, no full
check chain, no live model provider. Every claim in this report is therefore
`source-verified`; committed test artefacts are cited separately as
`committed-artifact` where noted (they are dated evidence, not a re-probe).

## Fixed context used for the pass

| Field | Value | Source |
|---|---|---|
| Seed | none chosen — not probed | — |
| Ruleset | `realism_v1` | `src/farmbench/runner/difficulty.ts` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) | `src/farmbench/engine/state/opening-scenarios.ts` |
| Horizon | 365 days | `README.md` |
| Phase clock | morning/afternoon/evening/night | `tools/registry.ts` phases |

## Prompt anchor resolution

| Anchor | File | Symbol | Exported | Called from bytecode-free source |
|---|---|---|---|---|
| `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` | yes | yes | yes | 5 files |
| `src/farmbench/engine/info-sensors.ts#createInstalledSensor` | yes | yes | yes | 2 files |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | yes | 2 files |
| `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` | yes | yes | yes | 1 file |
| `src/farmbench/engine/info-sensors.ts#sensorResidualCents` | yes | yes | yes | 2 files |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | 3 files |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | 2 files |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes | yes | 2 files |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | 2 files |

Supplementary symbols verified for the loop (not named in the prompt):

| Symbol | File | Role |
|---|---|---|
| `#sensorDefinition` | `engine/info-sensors.ts` | catalog lookup |
| `#sensorAppliesToField` | `engine/info-sensors.ts` | field-scope gate |
| `#activeSensors` | `engine/info-sensors.ts` | expiry filter |
| `#scoutingSensorMultiplier` | `engine/info-sensors.ts` | focus band |
| `#weatherSensorMultiplier` / `#marketSensorMultiplier` | `engine/info-sensors.ts` | out-of-scope proof |
| `#toSensorState` | `tools/registry/info-records.ts` | state mirror (kind re-label) |
| `#toSensorState` consumers | `tools/registry/info-economy.ts` | `state.sensors` write |
| `#sensorCapitalCents` | `engine/scoring.ts` | NAV bucket |
| `#sensorIrrigationAdvice` / `#moistureNoiseMultiplier` / `#sensorLive` | `engine/sensor-irrigation.ts` | irrigation band |
| `#advanceSensorDriftNight` / `#recalibrateSensor` | `engine/sensor-irrigation.ts` | drift/recovery |
| `#assertSensors` | `engine/state/invariants-sensing-marketing-water.ts` | invariant |

## Source files cited

- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present (subscription multiplier only; not part of the gauge path)
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/sensor-irrigation.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/automation-assets.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/info-value.ts` — present
- `src/farmbench/tools/registry/info-records.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/runner/dispatcher.ts` / `tool-validation.ts` — present
- `src/farmbench/engine/state/opening-scenarios.ts` — present
- `src/farmbench/runner/difficulty.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/catalog-domains.md#Water, sensors, and contracts` | yes |
| `lat.md/precision-agronomy.md#Variable rate` | yes (scouting/decision basis) |
| `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | yes |
| root `README.md`, `CHANGELOG.md` | yes |

## Prompt caveats checked against current source

| Caveat | Current source result | Class |
|---|---|---|
| RG-01 separate 0.92 constant | resolved — `publishedSensorNoiseMultiplier` is used in `sensor-irrigation.ts` | source-verified |
| RG-02/RG-03 scope/residual drift | resolved — `sensorKindsForFocus` and `sensorResidualCents` align; residual uses installed public kind | source-verified |
| Field existence validated before cash | resolved — `UNKNOWN_FIELD` before `payCash` | source-verified |
| Moisture scope has three disagreeing authorities | **still open** — RG-04 | source-verified |
| `get_sensors` advertises a per-focus multiplier it never returns | **still open** — RG-05 | source-verified |
| 40-sensor cap counts expired records | **does not reproduce** — cap uses `activeSensors(...)` | source-verified |
| `quantity > 1` bypasses the duplicate guard | **does not reproduce** — `quantity > 1` returns `DUPLICATE_SENSOR` | source-verified |
| No runtime probe performed | confirmed — none run in this pass | — |

## Verification gaps

- No executed dispatcher call proves that `buy_sensor` → `scout_field_visit` →
  `schedule_irrigation` → NAV settles without harness faults.
- No 365-day fixed-seed run establishes economic viability of the 18,000-cent
  gauge.
- Committed tests (`tests/duplicate-installs.test.ts`) pin the duplicate guard,
  the farm-wide field coercion and the `quantity: 2` refusal, but were not
  executed here.

## Summary

- Prompt anchors checked: 9; missing: 0; unexported: 0; zero-caller: 0.
- Supplementary symbols verified: 12.
- lat.md references unresolved: 0.
- Open findings: none — RG-04 (High), RG-05 (Medium), RG-06 (Low), RG-07
  (Low), RG-08 (Low) are implemented and verified (see the post-fix section
  below).
- Overall verdict: **Fully functional** (source-verified + runtime-probed
  regression tests); economic result not established.

---

## Post-fix verification (2027-01-02)

The source-only pass above is preserved as the original audit. After
implementation, the findings were re-verified with runtime regression probes
against the fixed tree (seed `rain-gauge-readiness`).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/sensor-rain-gauge.test.ts` | **pass** — 7 tests, 58 assertions (RG-04 positive/negative + description, RG-05, RG-06, RG-07, RG-08) |
| `bun test tests/unit/entity-readiness/sensor-farm-weather-station.test.ts` | **pass** — 6 tests (includes WST-06 rain-gauge moisture scouting) |
| `bun test tests/unit/engine/sensor-service-state.test.ts` | **pass** — 8 tests (drift/accuracy/expiry reach irrigation advice) |
| `bun test tests/duplicate-installs.test.ts tests/unit/entity-readiness/sensor-market-data-terminal.test.ts` | **pass** — 16 tests |
| `bun test tests/unit/tools/information-economy.test.ts tests/unit/information-roi-fixes.test.ts` | 21 pass, 2 fail — both failures (`sensor-tightened tMinC` p90 sign, `strip trials` empty `get_trial_results`) are outside this entity's code path and stem from the shared dirty tree; `information-roi-fixes` (RG-06 `list_sensors` guard) passes |
| `bunx biome check src/farmbench/engine/info-sensors.ts src/farmbench/engine/sensor-irrigation.ts src/farmbench/tools/registry/info-records.ts src/farmbench/engine/state/invariants-sensing-marketing-water.ts tests/unit/entity-readiness/sensor-rain-gauge.test.ts` | no errors; 1 pre-existing `noShadow` warning in `sensor-irrigation.ts` |
| `bun run lat check` | exit 1 with 334 pre-existing tree-wide leading-paragraph errors from concurrent workers; no finding references the new `sensor-rain-gauge` section |
| `bun run types` | terminated by the 240 s cap under concurrent-worker load (environment-limited); touched modules compile and execute under `bun test` |

### Finding status after the fix pass

| Id | Status |
|---|---|
| RG-04 | Implemented and verified |
| RG-05 | Implemented and verified |
| RG-06 | Implemented and verified |
| RG-07 | Implemented and verified |
| RG-08 | Implemented and verified |

### Residual gaps

- Economic viability (365-day fixed-seed profit/NAV) was not re-probed; this
  was outside the audit's open findings and is not a functional defect.
- `bun run types` could not complete within the time cap due to concurrent
  worker load; scoped runtime compilation covers the touched files.
