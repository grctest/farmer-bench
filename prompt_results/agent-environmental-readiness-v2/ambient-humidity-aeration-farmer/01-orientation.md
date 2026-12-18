# Stage 1 — Orientation

Question: does the agent see grain moisture, ambient temperature, relative humidity and aeration state?

## What works

- **source-verified** `get_observation` publishes the regime-aware weather slice through
  `observe-views.ts#buildObservationContext` → `weatherForStateRead` (`observe-views.ts:4494-4507`),
  including `tMinC`/`tMaxC`/`precipMm`/`relativeHumidityPct` (`observe-views.ts:2280-2289`).
- **source-verified** `get_storage_status` (`observability.ts:234-399`) publishes per-lot moisture,
  wet-holding hours/limit, mycotoxin index, silo-heating flag, next-day spoilage, sample-grade
  suspicion and a status, plus one day-air `equilibriumMoisturePct` (`:277-302`).
- **source-verified** the storage observation slice lists structures with capacity/condition and
  assigned lots with moisture/grade/risk summary (`observe-views-slices.ts#grainStorageView`,
  `:99-165`, lot rows `:174-279`).
- **source-verified** `manage_storage` dispatches `aerate`, `dry_batch`/`dry`, `refuel_dryer`,
  `prep_bin`, `enter_bin`, `hold_flowers`, `move`, `bait`, `bin_prep_status`, `protect_clamp` and
  `assign_bin_observer` (`storage.ts:2356-2403`), and the storage domain accepts `dry_run`
  (`registry.ts:235-247`), so an aeration preview mutates only the clone (`dry-run.ts:27-57`).
- **source-verified** `withAerationMetadata` persists `lastAeratedDay`, `lastAeratedYearIndex`,
  `aerationEquilibriumTargetPct`, `grainTemperatureC` and `grainHumidityPct` after a successful run
  (`storage-logistics.ts:90-111`).

## Gaps

- **source-verified (High, AHA-08)** `withAerationMetadata` writes ambient air into the fields named
  `grainTemperatureC`/`grainHumidityPct` (`storage-logistics.ts:105-106`), overwriting any prior
  reading. `food-safety.ts#lotBinTemperatureC` (`:330-333`) feeds those fields into the mycotoxin
  index, and `drying.ts#effectiveGradeForLot` (`:1382-1472`) uses that index as the sale-grade gate.
  `get_storage_status` then reports the value as `grainTemperatureSource: 'lot_reading'`
  (`observability.ts:277-302`) while its own basis string says grain temperature is "never air
  temperature" (`:383-384`). A cool-day aeration can therefore zero the warmth term of the risk
  index; a humid-day aeration can raise dust-fire risk. See `findings-and-fixes.md#AHA-08`.
- **source-verified (Medium, AHA-09)** `get_storage_status` computes EMC from raw
  `dailyWeather(seed, day)` (`observability.ts:254-270`), not the regime-aware resolver used by
  aeration (`storage.ts:408-434`) and the observation (`observe-views.ts:4494-4507`). Even with no
  persisted regime, `weatherForStateRead` resolves the year's regime while `dailyWeather` defaults
  to `normal`, so the displayed equilibrium can differ from the applied one.
- **source-verified (Low, AHA-14)** per-lot rows do not publish `lastAeratedDay`,
  `aerationEquilibriumTargetPct` or `grainHumidityPct`; `lastAeratedDay`/`lastAeratedYearIndex` are
  written but read nowhere in `src/` (grep). The target is consumed only inside the risk index
  (`drying.ts:1272-1292`, `:1561-1575`).
- **source-verified (Medium, AHA-10)** `aerate` runs on any lot with a numeric moisture: no
  storage-structure, fan or grain-handling gate (`drying.ts:2149-2156`), and 24 fan-hours are
  applied without advancing the clock (`drying.ts:2173-2196`).
- **source-verified (Low, AHA-16)** the `manage_storage` description (`storage.ts:2352-2353`) names
  only estimation, crop profiles and the bin observer; aeration/drying/refuelling are discoverable
  only from the handler or an invalid-action reply, and that reply's `allowed` list
  (`storage.ts:2107-2121`) itself omits `refuel_dryer`, `hold_flowers`, `protect_clamp`, `bait`,
  `bin_prep_status` and `assign_bin_observer`.
- **source-verified (Low, AHA-06)** aeration air is one daily mean temperature and one daily-mean RH
  (`storage-logistics.ts:282-316`); `DailyWeather` carries no hourly or evening window
  (`weather.ts:104-120`), so "aerate tonight" cannot be distinguished from "aerate at noon".

## Fix

- Store aeration air in its own record (for example `lastAerationAir: {temperatureC, humidityPct, day}`)
  and never write `grainTemperatureC`/`grainHumidityPct` from aeration; give grain temperature its own
  sensor/provisional source.
- Resolve EMC through `weatherForStateRead({seed, climate, yearIndex, day, events, tick})` in
  `getStorageStatus`, with the neutral fallback labelled.
- Publish per-lot aeration state (`lastAeratedDay`, equilibrium target, air used, fan cost per hour)
  and a moisture-direction warning (`equilibriumMoisturePct` vs `moisturePct`).
- Name the aeration/drying/refuel actions in the `manage_storage` description and in the
  invalid-action reply.
