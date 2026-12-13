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

- `duplicateActiveSensor` **does** have a live caller in `buy_sensor`
  (`src/farmbench/tools/registry/info-economy.ts:330-343`); the prompt's caveat is stale in current
  source (the guard remains quantity-bypassable, MT-03).
- `marketSensorMultiplier` is source-bound to `info.sensors` and applied to price-topic advice
  (`info-sensors.ts:242-247`, `info-advice.ts:543-549`).
- The sale-price effect is capped at `ADVICE_SALE_PRICE_CAP_BPS = 100`
  (`market-advice.ts:68`, `markets-tool-sell-spot.ts:697`).
- `sellAutomationAsset` exposure was not re-audited (outside this entity); noted as unverified here.

## Documents read

- `lat.md/information-programs.md` (Sensors and subscriptions), `lat.md/events-markets.md`
  (Market report rhythm), `lat.md/catalog-domains.md` (Water, sensors, and contracts),
  `README.md`/`CHANGELOG.md` sensor entries.
- Missing in this checkout: `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`
  (not among the 58 files under `lat.md/`). The prompt's "Land and water entities" contract could
  not be read locally; recorded as a documentation-availability limitation, not a source finding.

## Source files read

`engine/info-sensors.ts`, `info-state.ts`, `info-network.ts`, `market-advice.ts`,
`market-rhythm.ts`, `sensor-irrigation.ts`, `scoring.ts`, `state/invariants-sensing-marketing-water.ts`,
`state/types.ts`, `tools/registry/info-economy.ts`, `info-advice.ts`, `info-value.ts`,
`info-common.ts`, `info-records.ts`, `markets-tool-sell-spot.ts`, `registry-work-orders.ts`,
`tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts(.json)`,
`runner/dispatcher.ts`, `runner/tool-validation.ts`, `providers/prompt.ts`, `catalog/sensors.ts`,
`catalog/data/sensors/sensors.json`, `public/catalog.ts`.

## Environment limitations

- `lat locate` / `lat search` returned no sections; direct reads were used.
- No EIO was encountered; no path was skipped.

## Method limits

Source-derived arithmetic proves NAV and fidelity relationships but not runtime success. Economic
viability is reported separately and is not demonstrated.
