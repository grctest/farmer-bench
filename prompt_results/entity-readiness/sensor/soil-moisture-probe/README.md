# Soil-moisture probe (`soil_moisture_probe`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog purchase, field binding, NAV residual and a live irrigation decision/settlement chain exist; the published noise band is altered in transit and two smaller fidelity/doc gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with at least one field and cash; buy one probe on a field, horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/info-sensors.ts# SENSOR_CATALOG:34-95` (`soil_moisture_probe`: 24,000¢, `soil_probe`, 60 acres, 1,460d, `noiseMultiplier 0.62`), `#sensorDefinition:102`, `#sensorAppliesToField:111`, `#createInstalledSensor:119`, `#sensorNoiseMultiplier:161`, `#sensorResidualCents:224` (maps `soil_probe` → catalog cost 24,000¢; `scoring.ts:236` counts it). Tools `tools/registry/info-economy.ts#buy_sensor:255-377`, `#get_sensors:378-403`; `tools/registry/info-records.ts#toSensorState:28-47`; `engine/sensor-irrigation.ts#sensorIrrigationAdvice:65-95` registered as `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts:285-320`); `engine/variable-irrigation.ts#settleVariableIrrigation:99-126` called from `engine/water-rights.ts:1200`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| SM-01 | Medium | Published 0.62 noise multiplier becomes 0.82 in the irrigation advice path |
| SM-02 | Low | `sensorAppliesToField` does not verify field existence (handler does) |
| SM-03 | Low | Catalog is a TS constant, not loader-backed with provenance |

## Now-fixed

Buy/read tools provider-visible with complete schemas; no caller-forged id/price (catalog-derived); NAV residual priced at/below cost; advice reaches a real once-only settlement.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-acquisition.md](stage-01-catalog-acquisition.md) | PASS with SM-03 |
| 2 | [stage-02-install-binding.md](stage-02-install-binding.md) | PARTIAL (SM-02) |
| 3 | [stage-03-error-band.md](stage-03-error-band.md) | PARTIAL (SM-01) |
| 4 | [stage-04-decision-reach.md](stage-04-decision-reach.md) | PASS |
| 5 | [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
