# Stage 1 — Orientation

**Question:** does the agent see rain/cold, young-stock counts, bedding status and brooder/creep inventory?

## Source-verified reads

- `get_observation` publishes `weather.tMinC/precipMm` (regime-aware via `weatherForRunDay`) and per-herd `newbornHead`, `beddingDry`, `beddingStale`, `coldWetRisk`, `coldDanger` and `heaterEffective` (`src/farmbench/engine/observe-views.ts:2149-2182`, `observe.ts:905-908`).
- `get_herd_status` publishes a `newborn` block (`head`, `daysSinceBirth`, `beddingDry`, `coldWetRisk`) computed with `assessColdWetNewborn` (`src/farmbench/tools/registry/foundation.ts:441-464`).
- `manage_livestock action=microclimate` accepts `brooderTempC`, `creepZoneWarmed`, `predatorProofed` and `airflowHours` (`src/farmbench/tools/livestock/livestock.ts:90`); `perform_animal_care action=bedding` stamps fresh bedding (`animal-care.ts:308`).
- `get_field_status` / `get_weather_forecast` provide the regional rain/temperature signal behind the newborn risk.

## Gaps / broken

- **Bedding-dry mismatch:** `get_herd_status` uses `<= 2` days since bedding (`foundation.ts:444-447,455-460`), while the engine and `get_observation` use `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`; `observe-views.ts:2154-2157`). The same herd can be shown as dry by one tool and stale by another.
- Neither read surface publishes the cold-wet `exposure` value or `newbornLossShare`; the agent sees only a boolean `coldWetRisk`.

**Verdict:** works with a material read inconsistency. **Runtime-probed: none.**
