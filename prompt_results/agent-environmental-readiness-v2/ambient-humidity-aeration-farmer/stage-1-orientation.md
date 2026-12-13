# Stage 1 - Orientation: moisture, ambient temperature, humidity, aeration state

## What works (source-verified)

- `get_bin_safety_status` publishes today's air temperature and relative humidity, and per lot the
  moisture, grain temperature/humidity, wet-holding hours/limit, grade, dust-fire risk and entry
  verdict (`src/farmbench/tools/registry/infrastructure.ts`).
- The observation exposes daily weather including relative humidity and a per-field
  `weatherOutlook` with settled and forecast values
  (`src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/weather.ts#relativeHumidityForDay`).
- Aeration results are visible in the lot: after `manage_storage action=aerate` the moisture,
  quantity, value and grade reflect the fan run, and the aeration metadata is stamped on the lot
  (`src/farmbench/tools/registry/storage.ts` aeration handler,
  `src/farmbench/engine/storage-logistics.ts#withAerationMetadata`).

## What is broken or missing

- Aeration air is the **regional daily mean** temperature and daily humidity
  (`storageAirForDay`: `(tMinC + tMaxC) / 2`, `relativeHumidityPct` from `weatherForRunDay`), not
  field-local or bin-level air, and there is no hourly window - the agent cannot time aeration to
  the coolest/driest part of the day.
- There is no observation hint telling the agent whether today's air is drying or wetting for a
  given lot's moisture (the equilibrium comparison is only visible after computing it).
- `get_bin_safety_status` reports the region's weather, not the field's.

## How to fix

1. Resolve field-local weather and expose hourly min/max RH so aeration timing is a real choice.
2. Publish `equilibriumMoisturePct` and `wetting`/`drying` per lot for today's air in the status
   readout.
3. Use one weather authority across storage and field reads.
