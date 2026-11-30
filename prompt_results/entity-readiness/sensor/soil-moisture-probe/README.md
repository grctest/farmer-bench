# Soil-moisture probe (`soil_moisture_probe`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog purchase, field binding, NAV residual and a live, once-only irrigation settlement exist; the published noise band is degraded in transit and two smaller fidelity/authority gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with at least one field and cash; buy one probe, read advice on a field, settle an irrigation work order. Horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, `lat.md/remediation-state.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports (finding IDs preserved, status re-derived). No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/info-sensors.ts#SENSOR_CATALOG:34-95` (`soil_moisture_probe`: 24,000¢, `soil_probe`, 60 acres, 1,460 d, `noiseMultiplier 0.62`), `#sensorDefinition:102`, `#sensorAppliesToField:111`, `#createInstalledSensor:119`, `#sensorNoiseMultiplier:161`, `#sensorResidualCents:224`. Tools `tools/registry/info-economy.ts#buy_sensor:255-377`, `#get_sensors:378-403`; `tools/registry/info-records.ts#toSensorState:28-50`; `engine/sensor-irrigation.ts#moistureNoiseMultiplier:32`, `#sensorIrrigationAdvice:66`, registered as `schedule_irrigation` (`tools/registry/crop-animal-expansion.ts:285-329`); `engine/variable-irrigation.ts#settleVariableIrrigation:99` called from `engine/water-rights.ts:1200`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| SM-01 | Medium | Published 0.62 noise multiplier becomes 0.82 in the irrigation advice path |
| SM-02 | Low | `sensorAppliesToField` does not verify field existence (the handler does) |
| SM-03 | Low | Catalog is a TS constant, not the loader-backed sensor catalog with provenance |

## Now-fixed items

Buy/read tools provider-visible with complete schemas; catalog-derived id/price with caller values ignored; NAV residual priced at cost; advice reaches a gated irrigation work order and a once-only per-zone settlement. These no longer reproduce as gaps.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-acquisition.md](stage-01-catalog-acquisition.md) | PASS with SM-03 |
| 2 | [stage-02-install-binding.md](stage-02-install-binding.md) | PARTIAL — SM-02 |
| 3 | [stage-03-error-band.md](stage-03-error-band.md) | PARTIAL — SM-01 |
| 4 | [stage-04-decision-reach.md](stage-04-decision-reach.md) | PASS |
| 5 | [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | PASS |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Duplicate-install gap (MD-01/YM-02) remains open; economics not runtime-probed.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): MD-01/YM-02.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
