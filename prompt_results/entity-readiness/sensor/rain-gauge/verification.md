# Verification

Audit type: source-only, unattended. No app run, dispatcher probe, test suite, full check chain or
live model provider was executed. Runtime behaviour is **not re-probed**.

## Fixed evidence setup

- Seed: 42. Ruleset: current/standard. Opening scenario: default `buildOpeningState`
  (`src/farmbench/engine/scenario.ts`). Horizon: 365 days.
- Recorded for a future authorized probe; no claim in this folder depends on a runtime result.

## Evidence classes used

| Class | Use here |
|---|---|
| source-verified | every finding, trace and line reference |
| committed-artifact | none relied on: the previous run in this folder was treated only as a format template and fully replaced |
| runtime-probed | none |
| historical | the prompt's "resolved" list, re-checked against source |

## Prompt caveat re-check

The prompt says `duplicateActiveSensor` is exported without a live caller. Current source disagrees:
`buy_sensor` calls it at `src/farmbench/tools/registry/info-economy.ts:330-343`. That caveat is
resolved in current source (though RG-04 shows the guard is quantity-bypassable). The prompt's other
resolved items were also re-derived: `publishedSensorNoiseMultiplier` is used by
`moistureNoiseMultiplier` (`sensor-irrigation.ts:187`), field existence is checked before cash
(`info-economy.ts:315-326`), and install ids are unique (`369-376`).

## Documents read

- `lat.md/information-programs.md` (Sensors and subscriptions, Information dating),
  `lat.md/catalog-domains.md` (Water, sensors, and contracts), `lat.md/precision-agronomy.md`
  (Variable rate), `README.md`/`CHANGELOG.md` sensor entries.
- Prompt-referenced docs that do not exist in this checkout: `lat.md/plan-prompts.md`,
  `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`,
  `lat.md/navigation.md`. They are absent from the 58 files under `lat.md/`; the prompt's
  "Land and water entities" contract section could therefore not be read locally. This is a
  documentation-availability limitation, not a source finding.

## Source files read

`src/farmbench/engine/info-sensors.ts`, `info-state.ts`, `scouting.ts`, `pests.ts`,
`sensor-irrigation.ts`, `imagery.ts`, `scoring.ts`, `automation-assets.ts`,
`state/invariants-sensing-marketing-water.ts`, `state/types.ts`,
`tools/registry/info-economy.ts`, `info-value.ts`, `info-common.ts`, `info-records.ts`,
`field-work.ts`, `info-advice.ts`, `tools/registry.ts`, `tools/registry-types.ts`,
`tools/input-schema-fallbacks.ts(.json)`, `runner/dispatcher.ts`, `runner/tool-validation.ts`,
`catalog/sensors.ts`, `catalog/data/sensors/sensors.json`, `public/catalog.ts`.

## Environment limitations

- `lat locate` / `lat search` returned no sections in this checkout; direct reads were used, as the
  prompt permits.
- No EIO was encountered; no path was skipped.
- The bundled `catalog/data/sensors/sensors.json` is not consumed by the engine; it is only loaded
  for the public catalog export (RG-06).

## Method limits

Source-derived arithmetic proves the NAV and noise relationships above but cannot prove a
dispatcher path succeeds at runtime. Economic viability is reported separately from technical
support and is not demonstrated.
