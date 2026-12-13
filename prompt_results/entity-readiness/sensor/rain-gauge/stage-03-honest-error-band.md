# Stage 3 — Honest error band

The published band is honest (catalog 0.72, never the hidden draw), but the gauge's scope is wider
and less consistent than the entity contract describes: it covers moisture in two different
authorities, and `get_sensors` advertises a per-focus multiplier it never computes.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Published multiplier | `publishedSensorNoiseMultiplier` `info-sensors.ts:101-105` reads `SENSOR_CATALOG` | source-verified |
| Combined band | `sensorNoiseMultiplier` `info-sensors.ts:185-202`: multiplies active matching kinds, dedupes by sensorId+field, clamps to `[0.15, 1]` | source-verified |
| Focus map | `sensorKindsForFocus` `info-sensors.ts:205-216`: `pest|weed|stand → ['field_sensor']`; `moisture → ['weather_station','soil_probe','field_sensor']`; `nutrient → ['soil_probe']`; weather only via `weatherSensorMultiplier` (`234-239`) | source-verified |
| Scouting path A | `scout_field_visit` uses an inline ternary: nutrient `['soil_probe']`, moisture `['weather_station','soil_probe']`, else `['field_sensor']` (`info-economy.ts:646-655`) | source-verified |
| Scouting path B | `field-work` pest advice calls `scoutingSensorMultiplier(..., 'pest', ...)` which uses `sensorKindsForFocus` (`src/farmbench/tools/registry/field-work.ts:841-855`) | source-verified |
| Moisture kind alias | `toSensorState` maps `rain_gauge → kind 'soil_moisture'` (`info-records.ts:29-38`) | source-verified |
| Irrigation advice | `moistureNoiseMultiplier` accepts `soil_probe | soil_moisture | weather_station` and prefers `publishedSensorNoiseMultiplier` (`src/farmbench/engine/sensor-irrigation.ts:160-198`) | source-verified |
| Weather truth | `weatherSensorMultiplier` filters `['weather_station']` (`info-sensors.ts:234-239`), so the gauge does not reduce weather noise | source-verified |
| Honest band arithmetic | `scoutingObservation` derives `errorBand = standardDeviation * 1.2816` from the published multiplier, not the realized draw (`src/farmbench/engine/scouting.ts:189-248`, esp. `221-240`) | source-verified |
| Advertised output | `get_sensors` description promises "the current observation-noise multiplier by focus" (`info-economy.ts:418-419`); the handler returns only sensors/expired/catalogue/authority/residual (`425-445`) | source-verified |

## Trace

- Public action: `scout_field_visit {fieldId, focus}`, pest advice in `field-work`, `get_sensors`,
  irrigation advice (`sensorIrrigationAdvice`).
- Handler: `info-economy.ts:601-753`; `field-work.ts:826-855`.
- Engine mutation: read-only for the band; the scouting record persists the band and observation.
- Scheduler/Night: recalibration and drift are keyed on `SensorState.kind`
  (`RECALIBRABLE_SENSOR_KINDS` = `soil_probe|soil_moisture|weather_station`,
  `sensor-irrigation.ts:229-233`). Because the gauge is mirrored as `soil_moisture`, it is exposed to
  the drift/recalibration machinery under that alias, while its scouting band reads the immutable
  catalog multiplier.
- Persisted state/invariants: `precision` and `errorBand` on the scouting record.
- Observation: precision `max(0.05, 1 - 0.55*multiplier)` (`scouting.ts:245`).
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

- **RG-01 (Medium):** three authorities disagree on whether the gauge improves moisture. The focus
  map includes `field_sensor` for moisture (`info-sensors.ts:209-211`), `scout_field_visit` excludes
  it (`info-economy.ts:648-652`), and irrigation advice counts the gauge through the
  `soil_moisture` alias (`info-records.ts:36-38` + `sensor-irrigation.ts:171-176`). The entity
  contract says the gauge covers pest/weed/stand but not moisture. Yes/no depends on which tool an
  agent calls.
- **RG-02 (Medium):** `get_sensors` advertises "the current observation-noise multiplier by focus"
  but computes no per-focus multiplier; an agent cannot see the band it is paying for without
  buying a scouting visit.
- **RG-07 (Low):** `list_sensors` advertises "coverage, accuracy and outage state"
  (`info-value.ts:53-54`) but is `get_sensors` re-named and returns neither accuracy nor outage
  fields per installed record.

## Verdict

**Partially functional.** Honest published band: pass. Scope consistency and observability:
fail (RG-01, RG-02).
