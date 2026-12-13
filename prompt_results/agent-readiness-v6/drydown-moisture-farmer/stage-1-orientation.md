# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | What it exposes |
|---|---|---|---|
| `get_field_status` | `*` | `src/farmbench/tools/registry/observability.ts:500` | field/zone summary, predicted harvest moisture, work windows, field history (`observability.ts:1095-1125`) |
| `get_storage_status` | `*` | `observability.ts:239` | per-lot moisture, wet-holding clock, mycotoxin index, silo heating, next-day spoilage, sample-grade suspicion, aeration equilibrium (`observability.ts:245-350`) |
| `get_inventory` | `*` | `src/farmbench/tools/registry/observe.ts:417` | lots with quantity/unit/value/grade/moisture/storage |
| `get_weather_forecast` | `*` | `observe.ts:496` | forecast weather from the run seed |

All four are read-only and phase-free. Availability is filtered by
`availableToolsForState` (`src/farmbench/tools/registry.ts:955-982`); none has
a prerequisite.

## Distinguishable before harvest

- **Field moisture prediction vs lot moisture:** field rows are projections
  (`predicted` harvest moisture in `get_field_status`), lot rows are persisted
  `lot.moisturePct` (`get_storage_status`).
- **Humidity/equilibrium:** `get_storage_status` computes
  `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)`
  (`observability.ts:269`), with the grain temperature tagged
  `lot_reading` or `provisional_assumption` (`observability.ts:280-300`).
- **Wet-holding clocks:** `wetHoldingHours`/`wetHoldingLimitHours` are
  published per grain lot via `preSaleStorageRiskView` (`observability.ts:303-315`).
- **Safe-storage thresholds:** the catalog `safe_storage_moisture_pct` drives
  the handling profile in the storage tools and the risk view.

## Verified drift

- **D31-R3 (Low):** `get_storage_status` resolves weather with
  `dailyWeather(seed, day)` (`observability.ts:261-263`), which ignores the run
  climate and year index (`src/farmbench/engine/weather.ts:374-395`), while the
  aeration tool uses `weatherForRunDay` with climate and year
  (`storage.ts:401-426`, `storage-logistics.ts:286-322`). The equilibrium the
  agent reads before aerating can differ from the air the fan will actually use
  in a non-normal climate or after year 1.

## Stage verdict

**Fully functional for orientation (source-verified)** with one weather-source
drift in the aeration equilibrium readout.
