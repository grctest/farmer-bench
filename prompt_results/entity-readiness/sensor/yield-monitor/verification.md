# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState`
  (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- Recorded for a future authorized probe; no claim here depends on a runtime result.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on; the previous run in this folder was replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked |

## Prompt caveat re-check

The prompt says `duplicateActiveSensor` has no live caller. Current source disagrees: `buy_sensor`
calls it (`src/farmbench/tools/registry/info-economy.ts:330-343`). Re-derived: `stripTrialEstimate`
publishes noisy means/bands, not the local `trueYieldA/trueYieldB` (`strip-trials.ts:172-233`,
`440-500`); `publishedSensorNoiseMultiplier` is consumed by `moistureNoiseMultiplier`
(`sensor-irrigation.ts:187`); residual equals purchase cost, so buying is book-NAV-neutral
(`scoring.ts:385-407`) though the forced basis applies a 0.5 haircut.

## Documents read

- `lat.md/information-programs.md` (Sensors and subscriptions), `lat.md/catalog-domains.md` (Water,
  sensors, and contracts), `lat.md/crops.md` (yield/harvest context), `README.md`/`CHANGELOG.md`
  sensor entries.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`
  (not among the 58 files under `lat.md/`). The prompt's "Land and water entities" contract could
  not be read locally; recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/info-sensors.ts`, `info-state.ts`, `strip-trials.ts`, `scouting.ts`, `pests.ts`,
`sensor-irrigation.ts`, `harvest.ts`, `harvest-summary.ts`, `crop-completion-harvest.ts`,
`scoring.ts`, `state/invariants-sensing-marketing-water.ts`, `state/types.ts`,
`state/sensing-state.ts`, `tools/registry/info-economy.ts`, `info-value.ts`, `info-common.ts`,
`info-records.ts`, `field-work.ts`, `tools/registry.ts`, `tools/registry-types.ts`,
`tools/input-schema-fallbacks.ts(.json)`, `runner/dispatcher.ts`, `runner/tool-validation.ts`,
`providers/prompt.ts`, `catalog/sensors.ts`, `catalog/data/sensors/sensors.json`,
`public/catalog.ts`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

Source-derived arithmetic proves the NAV and noise relationships but not runtime success. Economic
viability is reported separately and is not demonstrated.
