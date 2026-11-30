# Verification — rain gauge

## Frame

Seed **7**, ruleset `standard`, one field-bound gauge, horizon 365 days / 1460 ticks. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only as probe candidates |

## Source symbols read

`info-sensors.ts` (`SENSOR_CATALOG`, `sensorDefinition`, `sensorAppliesToField`, `createInstalledSensor`, `sensorNoiseMultiplier`, `sensorKindsForFocus`, `sensorResidualCents`), `tools/registry/info-economy.ts#buy_sensor/#get_sensors`, `tools/registry/info-records.ts#toSensorState:28-50`, `sensor-irrigation.ts#moistureNoiseMultiplier:32-62`, `tools/registry/field-work.ts:555`, `engine/scoring.ts:232-238`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Catalog identity | live row, catalog price/scope | **resolved** |
| Install/binding | field validated, unique id | **resolved** |
| Honest error band | 0.72 → 0.92; scope mismatch | **open RG-01/RG-02/RG-03** |
| Decision reach | scouting + irrigation live | **resolved** (scope wider) |
| Settlement/recurrence | one cash, NAV via public kind | **resolved** (RG-03 alias) |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 1 resolved finding group(s), 1 still open (MD-01/YM-02).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
