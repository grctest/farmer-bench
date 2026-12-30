# Alerts

## Scope

`waterOpsAlerts`, `thermalReserveForHerd`, and whether warnings precede
losses.

## Relevant design and code

- `lat.md/nutrient-herd-detail.md` — `reserveQualityReport` alerts; `thermalReserveForHerd` updates the herd's water quality in the nightly tick.
- `src/farmbench/engine/water-operations.ts#waterOpsAlerts` (line 1138), `waterSystemStatus` (274).
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (217), `herdHasTickReserves` (398, emits `STOCK_WATER_FROZEN` / `WATER_SYSTEM_FAILED` / `STOCK_WATER_PUMP_FAILED`).
- `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd` (`WATER_AVAILABILITY_LOW`).
- `src/farmbench/engine/observe-alerts.ts#herdHealthAlerts` (`water:freeze`, line 2075), `domainObservationAlerts` (`reserveAlerts(state)` at 3424), `herdDecisionProjection` (4979).
- `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` (792).

## Runtime evidence (`runtime-probed`, seed `1`)

Day 279, −7.3 °C, 20 beef cow-calf, 1000 L reserve:

| Time | Observation alerts (`water`-related) |
|---|---|
| 09:00 (before Night tick) | **none** — `alerts` has no freeze entry; `waterOpsAlerts` is `[]` |
| after `manage_water_ops action=trough` | `waterops:trough:TROUGH-0-279-H-002`, message "Stock water freezing on H-002", `enablingTool: manage_water_ops action:trough` |
| after the Night tick | `water:freeze:H-002` — "H-002 stock water is 75 % frozen; heat the drinker or haul water", severity `high`, `enablingTool: manage_water_ops` |
| after `manage_water_ops action=heater` | the stale `waterops:trough` alert **still present** (the record is not re-evaluated); `water:freeze` from the previous night also remains until the next tick |
| notices after the Night | `STOCK_WATER_FROZEN` ("... use heat_trough or thaw", **no** `enablingTool`), `WATER_AVAILABILITY_LOW`, `HERD_HUNGER_THIRST` |

## What works

- `thermalReserveForHerd` writes `waterQuality.frozenFraction` from
  `waterFreezeFraction(tMinC, troughHeated)`, and the tick's
  `waterAvailabilityForHerd` raises `WATER_AVAILABILITY_LOW` on the Night
  when the drinkable share is under 100 %.
- `herdHasTickReserves` detects the frozen-supply shortfall and pushes a
  `STOCK_WATER_FROZEN` notice.
- `herdHealthAlerts` raises a high-severity `water:freeze:<herd>` alert when
  the persisted frozen fraction is ≥ 0.5, with `enablingTool: manage_water_ops`.
- `waterOpsAlerts` is included in `buildObservation` via `observe-views` and
  covers pending frost arms and unresolved trough checks.

## What is broken or missing for an AI agent

1. **Warnings do not precede the first loss** (F-07). `water:freeze` reads
   the persisted `waterQuality.frozenFraction` from the **previous** Night;
   `reserveAlerts(state)` is called with no options so its `tMinC` is
   `DEFAULT_ALERT_T_MIN_C = 10` and its `water frozen` branch never fires from
   the current weather. `waterOpsAlerts` only fires after a manual
   `checkStockWater` record. A herder who relies on alerts sees nothing before
   the first freezing Night and only learns the next morning.
2. **The `STOCK_WATER_FROZEN` notice points at a tool that does not exist**
   (F-08): "use `heat_trough` or `thaw`". There is no `heat_trough` tool
   (the real path is `manage_water_ops action=heater`), and the notice has no
   `enablingTool` field (only the pump-failure branch sets one). The
   `WATER_AVAILABILITY_LOW` notice also lacks `enablingTool`.
3. **`waterOpsAlerts` is a historical record, not live state** (F-10). It
   iterates `ops.troughChecks`, so an installed heater does not clear the
   warning, the `enablingTool` points at `action:trough` (a 600 c charge that
   does not thaw), and a trough check from a previous warm day lives in the
   24-record bounded history. Runtime: alert persisted after the heater.
4. **The freeze alert is only raised once the share is ≥ 50 %**
   (`frozenFraction >= 0.5`). A −2 °C night (waterFreezeFraction 0.45) is a
   real 45 % cut with no alert.
5. `waterOpsAlerts` does not surface `waterSystemStatus.freezeFraction` or
   the remaining `supplyL` vs need, so there is no numeric "you will run out
   of drinkable water" warning.

## Fixes

- In `domainObservationAlerts`, derive `tMinC` from `weatherForStateRead` and
  call `reserveAlerts(state, { tMinC })`.
- Add a forecast-driven pre-night alert in `herdHealthAlerts`:
  `waterFreezeFraction(forecast.tMinC, stockWaterHeated(...)) > 0` →
  `{ id: 'herd:water_freeze_forecast:<id>', severity: 'high', enablingTool: 'manage_water_ops' }`
  with the forecast day in the message.
- Replace "use heat_trough or thaw" with
  "use manage_water_ops action:heater" and attach `enablingTool` to
  `STOCK_WATER_FROZEN` / `WATER_AVAILABILITY_LOW`.
- Recompute `waterOpsAlerts` from the live `waterSystemStatus ... freezeFraction`
  and drop the stale `troughChecks` dependence (or attach the check day and
  expire it the next day).
- Lower the alert threshold to any `frozenWaterFraction > 0` (or use
  `waterAvailability < 1`).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed `1`, day 279 observation before/after Night, trough
  check, heater, `waterOpsAlerts`
- Outcome: **warning exists only after the loss; one notice is a dead end**

