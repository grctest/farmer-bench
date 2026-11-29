# Findings and fixes — Yield monitor (`yield_monitor`) — current-source re-audit

Seed **7**, ruleset `standard`, opening: default farm with irrigable fields and cash, horizon **365 days / 1,460 ticks**. Evidence labels: **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/**`, `README.md`, `CHANGELOG.md`; **runtime-probed** = none (no dispatcher probe authorized); **historical** = prior audit folders. No `bun test`, check chain or model provider was run. Runtime **not re-probed**; economic viability is therefore **Not verifiable**.

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 0 | 1 | 2 | 1 |

## YM-01 — Medium: Advertised per-pass yield fidelity is absent from `get_advice topic='yield'`

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `SENSOR_CATALOG` describes the monitor as "Per-pass yield and stand observations; makes strip-trial results more precise" (`engine/info-sensors.ts:60-70`), but `tools/registry/info-advice.ts:462-467` applies a sensor multiplier only for weather topics and `topic === 'price'`; `topic === 'yield'` gets `sensorMultiplier = 1`. The monitor does tighten `scout_field_visit` focus=stand (`info-economy.ts:598-607`) and strip-trial noise (`:832-843`), so the capability is partial, not dead.
- **Exact fix:** In `info-advice.ts`, apply `sensorNoiseMultiplier(info.sensors, ['field_sensor'], null, current)` for `topic === 'yield'` as well, or narrow the catalog description to strip-trial/stand scouting.
- **Positive regression:** A field-bound monitor tightens the published error band on a `topic='yield'` advice read.
- **Negative regression:** With no monitor installed, the `topic='yield'` band is unchanged and no hidden yield truth is published.

## YM-02 — Low: Duplicate field installs are not refused

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `buy_sensor` (`tools/registry/info-economy.ts:260-377`) validates field existence (`:301-312`), the sensor cap (`:314`) and cash (`:322`) but never checks for an already-active sensor with the same `sensorId`+`fieldId`; quantity up to 10 is allowed (`:282-289`). Stage 2 expects duplicate installs to fail non-destructively.
- **Exact fix:** Reject a second active `sensorId`+`fieldId` pair with `DUPLICATE_INSTALL` and `existingSensorId` in `buy_sensor` before charging cash.
- **Positive regression:** A second monitor purchase for the same field returns `DUPLICATE_INSTALL` with no cash debit.
- **Negative regression:** A monitor on a different field, or after the first expires, is accepted and charged once.

## YM-03 — Low: NAV residual depends on a public-kind alias

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** `createInstalledSensor` stores `kind: sensor.kind = 'field_sensor'` (`info-sensors.ts:119-142`); `tools/registry/info-records.ts#toSensorState:28-50` remaps `field_sensor` → public kind `yield_monitor` (`:36-38`) and `scoring.ts#sensorCapitalCents:233-239` prices `sensorResidualCents(sensor.kind)` (`:236`, map at `info-sensors.ts:224-235`). The chain yields 42,000¢ today, but any future field sensor would inherit the yield-monitor residual.
- **Exact fix:** Key `sensorResidualCents` by `sensor.sensorId` (or pass the catalog id through `SensorState`) instead of the coarse public kind.
- **Positive regression:** A yield monitor bought for 42,000¢ contributes exactly 42,000¢ to NAV while active.
- **Negative regression:** A different field sensor with a different catalog price contributes its own catalog cost, not 42,000¢.

## YM-04 — Verdict-level: Economic viability is not verifiable without an authorized probe

- **Status:** OPEN — reproduced against current source. **Evidence class:** source-verified.
- **Evidence:** No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the 42,000¢ debit and 42,000¢ residual cap, not a season-level return on the monitor.
- **Exact fix:** With authorization, run seed-7 365-day dispatcher seasons with and without the monitor, comparing strip-trial confidence and net NAV.
- **Positive regression:** A reproducible season shows balanced postings and a measurable monitor-attributable fidelity gain.
- **Negative regression:** An identical seed produces a different NAV, or buying the monitor mints net value.

## Resolved / now-fixed (removed from open findings)

- **RESOLVED-S1 — Catalog identity and price are authoritative.** `sensorDefinition:102-108` throws for an unknown id; `buy_sensor` returns `UNKNOWN_ID` with the available catalog (`info-economy.ts:270-281`), derives price from `sensor.costCents` (`:321`) and ignores caller price overrides. *(source-verified)*
- **RESOLVED-S2 — Hidden yield truth is not published.** `strip-trials.ts#trialYearResult:371-440` derives plot yields from published variety factors and a seeded weather term, then adds noise `0.08 × noiseMultiplier`; `stripTrialEstimate:151` publishes noisy means, standard error and a confidence band, not the engine's hidden yield draw. *(source-verified)*
- **RESOLVED-S3 — Residual cannot mint NAV.** `sensorResidualCents:224-235` maps kinds to catalog cost and is used only for active sensors (`scoring.ts:236`); purchase price equals residual, so buying is NAV-neutral. *(source-verified)*

## Verdict-level limitation

No fixed-seed dispatcher run, `bun test`, check chain or model provider was authorized. Source arithmetic proves the 42,000¢ debit and 42,000¢ residual cap, not a season-level return on the monitor.
