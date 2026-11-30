# Tipping-bucket rain gauge (`rain_gauge`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog purchase, field binding, scouting reach and a NAV-safe residual are live; the published accuracy is degraded in the moisture path and the gauge's public scope contradicts the focus map. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: default farm with a field and cash; buy one gauge, scout pest/weed/stand, read moisture advice, settle through the year boundary. Horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/information-programs.md`, `lat.md/catalog-domains.md`, `lat.md/precision-agronomy.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or provider. Runtime **not re-probed**.

## Live authority (source-verified)

`engine/info-sensors.ts#SENSOR_CATALOG:34-46` (`rain_gauge`: 18,000¢, `field_sensor`, 80 acres, 1,825 d, 0.72), `#createInstalledSensor:119`, `#sensorNoiseMultiplier:161`, `#sensorKindsForFocus:177`, `#sensorResidualCents:224`; `tools/registry/info-records.ts#toSensorState:28-50` (maps `rain_gauge` → `soil_moisture`); `engine/sensor-irrigation.ts#moistureNoiseMultiplier:32`; tools `tools/registry/info-economy.ts#buy_sensor:255-377`/`#get_sensors:378-403`; `tools/registry/field-work.ts#scoutingSensorMultiplier:555`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| RG-01 | Medium | Published 0.72 noise multiplier becomes 0.92 in irrigation advice |
| RG-02 | Medium | Public `soil_moisture` kind feeds moisture advice although the focus map says the gauge covers no moisture truth |
| RG-03 | Low | `sensorResidualCents('field_sensor')` returns 0; NAV only prices the device via its aliased public kind |

## Now-fixed items

Catalog row exposed via `get_sensors`/`buy_sensor`, field binding validated by the handler, catalog-derived id/price with caller values ignored, NAV residual at/below cost through `state.sensors`, and scouting decision reach through `field_sensor` all reproduce as implemented.

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-catalog-acquisition.md](stage-01-catalog-acquisition.md) | PASS |
| 2 | [stage-02-install-binding.md](stage-02-install-binding.md) | PASS |
| 3 | [stage-03-error-band.md](stage-03-error-band.md) | PARTIAL — RG-01/RG-02 |
| 4 | [stage-04-decision-reach.md](stage-04-decision-reach.md) | PASS with RG-02 |
| 5 | [stage-05-settlement-recurrence.md](stage-05-settlement-recurrence.md) | PASS with RG-03 |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Duplicate-install gap (MD-01/YM-02) remains open; economics not runtime-probed.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): MD-01/YM-02.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
