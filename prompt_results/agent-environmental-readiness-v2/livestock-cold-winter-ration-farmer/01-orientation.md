# 01 — Orientation

## Scope

Cold forecast, wind-chill, herd status, feed and bedding reserves, housing
capacity: can an agent see winter pressure versus supply before losses?

## What the design says

- `lat.md/weather.md#Daily weather` and `#Forecasts`: seeded daily weather
  (tMaxC, tMinC, windMs, humidity) with skill-limited p10/p50/p90 forecasts.
- `lat.md/livestock-systems.md#Housing and grazing` and
  `lat.md/community-welfare.md#Housing and pasture`: housing capacity
  (`checkHousingCapacity`, `HOUSING_FULL`) and the free-range vs confinement
  trade-offs.
- `lat.md/nutrient-herd-detail.md#Reserves and mortality`: reserves and cover
  days, and cold/heat warnings aligned with the tick bands.
- `lat.md/tool-domains.md#Registry groups` / `lat.md/tool-catalog.md`:
  observation tools return state-derived reads, not hidden oracles.

## What works

- `get_observation` publishes `weather` (tMinC, tMaxC, windMs, precipMm,
  humidity, work windows), a p10/p50/p90 forecast band, and per-herd
  `windChillC`, `coldDanger`, `thi`, `heatDanger` via
  `src/farmbench/engine/observe-views.ts#herdClimateProjection` and
  `src/farmbench/engine/observe.ts#buildObservation`.
- `get_herd_status` publishes `thermal` with `windChillC`, `coldDanger`,
  `coldThreshold` (−12), `shelterKind`; `water` with `frozenFraction`,
  `heaterEffective`; `reserves` with feed/water cover days; and housing
  capacity (`src/farmbench/tools/registry/foundation.ts`).
- `get_winter_ration` (`src/farmbench/tools/registry/field-work.ts:1995`) is a
  read-only per-herd winter readout: hay/silage/bedding per head, frozen-water
  fraction, ice-breaking hours, and the enabling tools
  (`manage_livestock`, `manage_water_ops`, `move_herd`).
- `get_weather_forecast` and `get_climate` expose the seeded outlook; housing
  capacity is in `herds[].capacityHead` and `create_housing`/`move_herd` are
  available.
- Determinism and read-consistency: the same weather resolver drives the tick
  and the read paths (no caller-supplied `tMinC` is trusted).

## What is broken or missing for an agent

- **No cold-warning alert.** On seed-1 day 276 (`windChillC: −16`,
  `coldDanger: true`), `get_observation.alerts` has no entry for the herd;
  `observe-alerts.ts` has heat-window alerts for layer/feedlot and cold-wet
  newborn alerts, but no cold-danger or forecast-freeze alert. The only cold
  signal is a per-herd field plus a Night notice (`COLD_STRESS_DANGER`).
- **Cover days are climate- and species-blind.** `observe-alerts.ts#RESERVE_REPORT_INPUT`
  hard-codes `tMinC: 10`, `dailyFeedKg: 5`, `dailyWaterL: 30`;
  `reserveAlerts(state)` uses the same defaults. At day 276 with 560 kg feed
  and 10 beef head, `get_observation.herds[].nutrition.feedDaysRemaining` is
  **9.6 days** while the winter ration (22.4 kg/head/day) gives **2.5 days**.
  `get_herd_status` uses the 12 kg baseline and reports **4 days**.
- **`frozenFraction` is only visible after a tick, and not at all for opening
  herds.** `thermalReserveForHerd` writes `frozenFraction` only when
  `herd.waterQuality` already exists; a Herd with no waterQuality shows
  `frozenFraction: 0` even at a 75% frozen day. The `water:freeze` alert
  (`>= 0.5`) therefore never fires; only `STOCK_WATER_FROZEN` notices do.
- **No bedding orientation.** `get_observation` contains no straw-bedding
  stock, bedding age, or bedding need; the only signal is a
  `WINTER_BEDDING_SHORT` notice after a night shortfall.
- **No housing list in the default observation.** `get_observation` has no
  housing entries and the flattened herd block does not carry `housingId` or
  `shelterKind` unless the herd already has one. The agent can read
  `capacityHead` but not which building holds it.
- **Wind-chill forecast is not derived.** The forecast gives tMinC and windMs
  but no `windChillC`/danger band, so the agent must reimplement the NWS
  formula to plan shelter ahead of a dangerous night.

## How to fix

- Add a cold forecast alert in `src/farmbench/engine/observe-alerts.ts`
  (mirror the 1–5 day feedlot heat window): compute
  `coldStressIndex(tMinC, windMs)`, emit
  `herd:cold_window:<id>:<day>` with `enablingTool: 'manage_livestock'`
  (shelter) and `manage_water_ops` for a freeze.
- Replace the `RESERVE_REPORT_INPUT`/`reserveAlerts` defaults with the resolved
  day `tMinC` and the winter-ration daily need (see [02-cold-uplift.md](02-cold-uplift.md)).
- Publish `frozenFraction` from the current day's `waterFreezeFraction` in the
  read projection (not only the persisted value), and publish a
  `beddingDaysRemaining`/`beddingNeedKg` from straw-bedding inventory.
- Publish `shelterKind` (and `housingId`) unconditionally on each herd block,
  and add `windChillC` to the forecast band.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **orientation is partially live** — the pressure (wind chill,
  cold band) is visible per herd, the supply side (winter cover, bedding,
  water freeze) is not; no actionable cold alert fires. F-02, F-03, F-05, F-07.
