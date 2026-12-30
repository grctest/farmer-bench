# Heated troughs

## Scope

`checkStockWater`, `installTroughHeater`, and whether heater actions mutate
water state.

## Relevant design and code

- `lat.md/land-water.md` — "Water operations": "`checkStockWater` records
  freeze exposure with a 3,500-cent trough heater available".
- `src/farmbench/engine/water-operations.ts#installTroughHeater` (line 560),
  `checkStockWater` (line 595), `stockWaterHeated` (line 171),
  `waterSystemStatus` (line 274), `TROUGH_HEATER_COST_CENTS = 3500`,
  `STOCK_WATER_ICE_BREAKING_CENTS = 600`.
- `src/farmbench/tools/registry/water-operations.ts` (`manage_water_ops`
  actions `heater`, `trough`, `status`).
- `src/farmbench/tools/livestock/registry-livestock.ts` (`manage_water`
  actions `fill`, `thaw`, `test`, `treat`, `repair`).
- `src/farmbench/engine/livestock-husbandry.ts#effectiveWaterHeated` (line 721);
  `src/farmbench/engine/livestock-tick-helpers.ts#drinkableWaterShare`.

## Runtime evidence (`runtime-probed`, seed `1`, day 279)

| Action | Result |
|---|---|
| `manage_water_ops action=status` | `OK`, `heatedTroughs: []`, `troughChecks: []` |
| `manage_water_ops action=trough herd_id=H-002` | `OK`, `{ clear: false, frozenFraction: 0.75, costCents: 600 }`; cash −600; adds a `troughChecks` record |
| `manage_water_ops action=heater herd_id=H-002` | `OK`, data `{herdId, heated: true, frozenFraction: 0}`; cash −3,500; herd `waterQuality.heated = true`; `ops.heatedTroughs = ['H-002']` |
| `waterSystemStatus` after heater | `freezeFraction: 0`, `heaterEffective: true`, `supplyL: 300` (was 75 with 300 L) |
| `manage_water_ops action=heater` again | `ALREADY_CONTAINED` |
| `manage_water waterAction=thaw` | `OK`, 1,800 c; sets `waterQuality.heated = true` **permanently** |
| `heat_paddock_water paddock_id=P-COLD` | `OK`, 2,500 c; clears the rotation gate (`tMinC −6.8`) |

## What works

- `installTroughHeater` is a real state mutation: it charges `repairs`/cash,
  appends the herd to `ops.heatedTroughs`, and the tool also writes
  `herd.waterQuality.heated = true`, `frozenFraction = 0`.
- `waterSystemStatus` immediately reports the heater effective and restores
  the full supply; the Night tick recognises `heatedTroughs` and writes
  `frozenFraction: 0`.
- Guards are published: `UNKNOWN_HERD`, `ALREADY_CONTAINED`,
  `RECORD_CAP_EXCEEDED` at 16 troughs, `INSUFFICIENT_FUNDS`.
- `checkStockWater` discloses both the frozen share and the 600 c ice-break
  charge, and it never silently returns OK for a frozen trough.

## What is broken or missing for an AI agent

1. **Three heating authorities disagree (F-04).**
   - The live tick (`livestock-tick.ts:846`, `waterAvailabilityForHerd`)
     uses `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)`.
   - `waterSystemStatus` / `stockWaterHeated` (`water-operations.ts:171`)
     returns true when **any** paddock is `waterHeated`, when the herd is in
     `ops.heatedTroughs`, or on a same-day clear stamp.
   - `effectiveWaterHeated` (`livestock-husbandry.ts:721`) is documented as the
     single authority but is only used by `field-work.ts` and
     `livestock-husbandry.ts`; the tick and `waterAvailabilityForHerd` do not
     call it.
   Consequences, probed: installing a herd trough heater works in the tick,
   but `heat_paddock_water` (2,500 c) does **not** change the tick's water
   sufficiency, and heating one paddock makes `stockWaterHeated` report every
   herd on the farm as heated.
2. **`manage_water waterAction=thaw` is a permanent heater for 1,800 c**
   (F-05). It sets `waterQuality.heated = true`, so after one cheap thaw the
   trough never freezes again — cheaper than the 3,500 c trough heater and
   contradicting the "heater" economy. A herd with `waterQuality.heated` can
   still be charged for `installTroughHeater` because the guard only checks
   `ops.heatedTroughs`.
3. **`checkStockWater` charges 600 c but does not improve anything at sub-zero
   temperatures.** It records `frozenFraction` and, when `clear` is false,
   charges ice-breaking; `clear` is `frozen < 0.25`, which only happens above
   0 °C. It does not reduce the freeze share or set `stockWaterClearDay` at
   freezing, so repeating the action just burns cash. The `waterOpsAlerts`
   enabling tool even points back to `action:trough` (F-10).
4. **`manage_water_ops action=trough` records `clear: false` forever**: after
   installing a heater, the stale `troughChecks` record still yields the
   `waterops:trough` alert (F-10). Runtime: alert remained after the heater.
5. **The tool response omits the price** (F-11): `installTroughHeater`
   returns `data: { id, costCents: 3500 }`, but the tool branch returns
   `{ herdId, heated: true, frozenFraction: 0 }` without `costCents`.
6. `installTroughHeater` does not verify the `water_system` structure exists
   (the heater is created even if the well/system failed); upstream `fill`
   still gates on the structure.

## Fixes

- Make `effectiveWaterHeated` the one call site for the tick,
  `waterAvailabilityForHerd`, `waterSystemStatus` and the observation; resolve
  paddock heat against the herd's own `paddockId`/housing rather than "any
  paddock".
- Change `thaw` to set a same-day thaw marker (or the shared
  `stockWaterClearDay`) instead of `heated: true`; keep `heated` exclusive to
  installed heaters, and add a guard in `installTroughHeater` for an already
  heated herd.
- `checkStockWater`: either thaw (reduce `frozenFraction` for the day) for the
  600 c charge, or remove the charge and call it a pure read; point its
  notice and `waterOpsAlerts` enablingTool at `manage_water_ops action:heater`.
- Echo `costCents` in the heater tool result.
- Recompute `waterOpsAlerts` from the live `waterSystemStatus` rather than a
  historical trough check.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed `1`, day 279 — `manage_water_ops` actions
  `status`/`trough`/`heater`, `manage_water` `thaw`, `heat_paddock_water`,
  `waterSystemStatus`
- Outcome: **heater mutation is real; the heating model is duplicated and
  the cheap thaw bypasses it**

