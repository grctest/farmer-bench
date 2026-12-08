# Verification - `yield_monitor`

## Fixed setup

- Seed: 42
- Ruleset: current (`src/farmbench` as checked out)
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**. No dispatcher probe, `bun test`, full check chain, model provider or
  lat CLI was run (the brief forbids them without authorisation; `rg` and the lat CLI are not
  installed in this environment).

## What was verified (source-verified)

- Catalog identity and price authority: `SENSOR_CATALOG` (info-sensors.ts:34-95),
  `sensorDefinition` (:108-114), `buy_sensor` (info-economy.ts:279-406).
- Install/binding and duplicate guard: `createInstalledSensor` (info-sensors.ts:129-153),
  `sensorAppliesToField` (:117-126), `duplicateActiveSensor` (:171-182), call sites
  info-economy.ts:304-374.
- Noise authority: `sensorNoiseMultiplier` (info-sensors.ts:185-202), `sensorKindsForFocus`
  (:205-216), `scoutingSensorMultiplier` (:219-231); call sites field-work.ts:830,
  info-economy.ts:642-651, :944-955; plot error strip-trials.ts:464.
- Settlement/NAV: `payCash` (info-common.ts:55-81), `toSensorState` (info-records.ts:28-51),
  `sensorResidualCents` (info-sensors.ts:254-266), `sensorCapitalCents` (scoring.ts:231-239).
- Invariants: `assertSensors` (invariants-sensing-marketing-water.ts:71, :84-...).
- Schema surface: `TOOL_ARG_ALIASES` (registry-types.ts:287-356), fallback keys for
  `buy_sensor`/`get_sensors`/`run_strip_trial`/`get_trial_results` (input-schema-fallbacks.json),
  dispatch validation (runner/tool-validation.ts:106-160).

## What could not be verified

- Actual per-pass yield improvement and payback - requires a fixed-seed run (not authorised).
- Dispatcher runtime success of any path - source can prove wiring, not execution.
- Whether an aged sensor is ever removed - no code path exists (finding YM-01/YM-02).

## Queries used

`grep` for: `buy_sensor|get_sensors|subscribe|get_subscriptions`,
`sensorResidualCents|duplicateActiveSensor|createInstalledSensor`,
`state.sensors`, `activeSensors|pruneExpiredSensors`, `publishedSensorNoiseMultiplier`,
`stripTrialEstimate|stripTrialVarietyDecision`, plus `read` of the named files.
(`rg` unavailable; the repository `grep` tool was used instead.)

## Evidence-class summary

| Class | Use |
| --- | --- |
| source-verified | all matrix rows and all findings |
| committed-artifact | none relied on |
| runtime-probed | none |
| historical | prompt "current implementation notes" caveat that `duplicateActiveSensor` has no live caller - contradicted by info-economy.ts:329-342 |

## Enhancement pass

Re-verified against the current tree (source-verified, read-only):

- `engine/info-sensors.ts` whole file: catalog `:34-95`, `activeSensors` `:156-169`,
  `duplicateActiveSensor` `:171-182`, `sensorNoiseMultiplier` `:185-202`,
  `sensorResidualCents` `:254-266`; `catalog/sensors.ts` + `catalog/data/sensors/sensors.json`
  (yield_monitor 220,000¢, soil_moisture_probe 45,000¢, no market_terminal).
- `tools/registry/info-economy.ts:269-447` (buy/get), `:625-651` (scouting kinds),
  `:944-955` (trial noise); `tools/registry/info-records.ts:28-51`;
  `engine/scoring.ts:234-240`, `:609`, `:693`, `:811`;
  `engine/sensor-irrigation.ts:169`; `runner/tool-validation.ts:110`;
  `tools/registry-types.ts:251-262`, `:274-351`.

Could not re-verify: per-pass yield improvement/payback (needs a fixed-seed run; not authorised);
whether `sensor_id` is literally listed in `buy_sensor`'s fallback (minified JSON exceeds the read
tool's line truncation and the grep tool's record limit) - YM-04 is therefore narrowed to the
certain `sensor` gap.

Evidence classes: source-verified for all enhanced claims; committed-artifact none; runtime-probed
none; historical none relied on. Enhancement counts: confirmed/corrected/invalidated/new = 5/1/0/0.
