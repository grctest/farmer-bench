# Verification — soil-moisture probe

## Frame

Seed **7**, ruleset `standard`, default opening (a field and cash to buy a probe), horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, `lat.md/remediation-state.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — IDs preserved, status re-derived from source |

## Source symbols read

`info-sensors.ts` (`SENSOR_CATALOG`, `sensorDefinition`, `sensorAppliesToField`, `createInstalledSensor`, `activeSensors`, `sensorNoiseMultiplier`, `sensorResidualCents`), `tools/registry/info-economy.ts#buy_sensor/#get_sensors`, `tools/registry/info-records.ts#toSensorState:28-50`, `sensor-irrigation.ts` (`moistureNoiseMultiplier`, `sensorIrrigationAdvice`), `tools/registry/crop-animal-expansion.ts#schedule_irrigation:285-329`, `variable-irrigation.ts#settleVariableIrrigation`, `engine/water-rights.ts:1200`, `engine/scoring.ts:232-238`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Catalog identity/acquisition | live, catalog-derived price/id | **open SM-03** (doc/provenance) |
| Install/binding | field validated by handler, not helper | **open SM-02** |
| Honest error band | published 0.62 → applied 0.82 | **open SM-01** |
| Decision reach | gated work order + once settlement | **resolved** |
| Settlement/recurrence | per-zone once-only settlement + NAV residual | **resolved** |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 1 still open (MD-01/YM-02).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
