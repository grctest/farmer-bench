# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, full check chain, or model provider was run.

## Method

- Traced the live registry from `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night caller → observation → ledger/NAV/invariants.
- Checked every prompt-named symbol for presence, export, and call sites (`rg` over `src/` and `tests/`).
- Checked every prompt-named `lat.md/` path and `#Heading` anchor against the current documentation tree.
- No `lat locate` semantic search was available/needed; direct reads were used.
- Evidence classes: `source-verified` for all code claims; `committed-artifact` only for checked-in tests cited as prior exercise; `runtime-probed` none.

## Hit/call-site check for the prompt's named symbols

| Anchor | File present | Symbol present | Exported | Call sites (beyond declaration) |
|---|---|---|---|---|
| `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` | yes | yes | yes | `info-economy.ts`, `info-value.ts`, `observe.ts`, `scoring.ts` |
| `src/farmbench/engine/info-sensors.ts#marketSensorMultiplier` | yes | yes | yes | `tools/registry/info-advice.ts:581`, `engine/observe.ts:5682` |
| `src/farmbench/engine/info-sensors.ts#sensorResidualCents` | yes | yes | yes | `scoring.ts:397` (fallback path) |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | `sensor-irrigation.ts:241,379` |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes | yes | `info-economy.ts:340` |
| `src/farmbench/engine/info-sensors.ts#createInstalledSensor` | yes | yes | yes | `info-economy.ts:386` |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | registry assembly |
| `src/farmbench/providers/prompt.ts#buildDayPrompt` | yes | yes | yes | runner session loop |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | registry assembly |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | `tools/registry/operations.ts:849` (`sell_automation`, unrelated to sensors) |

## No-orphan call-chain checks

| Chain | Result | Evidence |
|---|---|---|
| `buy_sensor` → `createInstalledSensor` → `infoNetwork.sensors` + `state.sensors` | live | `info-economy.ts:386-415` |
| `get_advice` → `marketSensorMultiplier` → `fidelityMultiplier` → `adviceObservation` | live | `info-advice.ts:577-601` |
| staged request → `advanceAdviceNight` → `deliveredSignals`/`lastPriceSignal` | live | `finance-system.ts:183`; `market-advice.ts:394-520` |
| delivered signal → `sell_spot` price multiplier (capped) | live | `markets-tool-sell-spot.ts:149-195,697-716` |
| `observation.info.sensorCoverage.marketNoiseMultiplier` → prompt | live | `observe.ts:5649-5705`; `prompt.ts:511` |
| `sensorCapitalCents` → NAV holding/forced liquidation | live | `scoring.ts:916,1178,1210` |

## `lat.md` reference resolution

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/information-programs.md#Sensors and subscriptions` | yes |
| `lat.md/catalog-domains.md#Water, sensors, and contracts` | yes |
| `lat.md/events-markets.md#Market report rhythm` | yes |

## Committed artifacts consulted (prior exercise, not proof of today's runtime)

| Test | What it exercises | Date evidence class |
|---|---|---|
| `tests/duplicate-installs.test.ts:60-128` | farm-wide duplicate refusal, `quantity: 2` refusal, farm-wide field-id coercion | committed-artifact |
| `tests/unit/tools/information-economy.test.ts:63-87` | `buy_sensor` never mints NAV for all five catalog ids, including `market_terminal` | committed-artifact |
| `tests/unit/engine/enh-slice-28.test.ts:236-280` | sensor NAV residual follows catalog lifetime; inactive sensor contributes 0 | committed-artifact |
| `tests/unit/engine/sensor-service-state.test.ts:106-150` | expiry makes moisture advice equal the no-sensor advice | committed-artifact |

## What is NOT verified

- No dispatcher probe was executed, so no `runtime-probed` claim is made for: purchase cash/ledger posting, advice error-band tightening, Night delivery timing, `sell_spot` price application, NAV after purchase, or year-boundary persistence.
- Economic viability was not measured; only source arithmetic is reported (12,000c cost, 100 bps max per-signal sale delta).
- The prompt says seed 1 profitability or generic reference profitability cannot prove the entity works; no profitability claim is made.

## Summary

- Anchors checked: 10; missing: 0; unexported: 0; zero-caller: 0.
- Live chains verified in source: 6.
- Findings: 2 Medium (F1, F6), 5 Low (F2, F3, F4, F5, F7); 0 Critical/High.
- Runtime-probed: none.

