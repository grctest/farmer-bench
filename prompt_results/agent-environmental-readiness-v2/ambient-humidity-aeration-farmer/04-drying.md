# Drying

## Scope

`estimateDrying`, `dryerBatchFuelGallons`; does the agent burn fuel to hit target moisture?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-drying-fuel.seed1.ts`)

## What works

- `estimateDrying` (`src/farmbench/engine/drying.ts:519`) computes dry-matter-preserving
  shrink, moisture points removed, drying hours, drying fee and fuel gallons;
  `dryerBatchFuelGallons` (`src/farmbench/engine/drying.ts:1102`) is the single fuel
  authority using `DRYER_FUEL_GALLONS_PER_BU_PER_POINT = 0.02`
  (`src/farmbench/engine/drying.ts:1102`, alias of the calibrated band).
- `manage_storage action=dry` (`dryBatch`, `src/farmbench/tools/registry/storage.ts:1230`)
  mutates the persisted lot moisture/quantity/grade, records a `DryingBatchState` in
  `dryingBatches`, and posts two real ledger entries: the catalog drying fee
  (`storage`/`cash`) and the metered fuel (`fuel_expense`/`cash`).
- `refuel_dryer` (`src/farmbench/tools/registry/storage.ts:643`) tops up a persisted tank
  at the delivered-fuel price once a dryer exists.
- The estimate faithfully models dry-matter shrink, so drying 1,000 bu at 22 % to 15 %
  yields ~917.6 bu of deliverable grain.

## Runtime numbers (seed 1, 1,000 bu corn at 22 %, target 15 %, fresh farm with no dryer asset)

| Field | Value |
|---|---|
| `estimateDrying(1000, 22, 15, 8)` output moisture | 22 → 15 % |
| Output bushels / shrink | 917.65 / 82.35 |
| Moisture points / hours / fuel | 7 / 2 h / 140 gal |
| `manage_storage action=dry` code | `OK` |
| Lot after | 918 bu @ 15 %, grade_2 |
| Drying fee (`costCents`) | 6,000 c |
| Fuel cost (`fuelCostCents`) | 70,119 c |
| Cash delta | **−76,119 c** |
| Ledger memos | `Dry grain lot LOT-DRY` (6,000), `Dry grain fuel LOT-DRY` (70,119) |
| `dryingBatches[0]` | finished, 2 h, 529.96 L |
| `dryingTempC` / `maxDryingAirTempC` | 60 / 60 |
| `heatDamageShare` | 0 |
| `dryingTempSource` | `persisted_dryer_state` |

An ignored caller `dryingTempC: 90` is echoed in `ignoredArgs` and does not move the
temperature off the persisted/default value.

## What is broken or missing

- **`refuel_dryer` cannot be used on an opening farm (finding 3).** A fresh farm has
  `state.dryer === undefined`; `refuel_dryer` returns
  `PRECONDITION_FAILED: no persisted dryer to refuel` with
  `enablingTool: 'build_structure'`. `build_structure` only builds barns, machine sheds,
  grain-bin hoppers and flower coolers — it cannot create a dryer
  (`src/farmbench/tools/registry/structures.ts:453-475`). The only writer that creates the
  provisional dryer is `manage_storage action=set_drying_temp`
  (`setDryingAirTempC`, `src/farmbench/engine/drying.ts:2034`). Probe:
  `refuel_dryer` before `set_drying_temp` → `PRECONDITION_FAILED`; after
  `set_drying_temp 50` → `OK`, 370 L / 97.74 gal for 49,950 c.
- **`dryingTempSource` misreports the default (finding 4).** With no persisted dryer the
  engine still returns `dryingTempSource: 'persisted_dryer_state'` in
  `src/farmbench/tools/registry/storage.ts:1556,1782` even though
  `effectiveDryingAirTempC(undefined, 'corn')` returned the crop ceiling 60.
- **`set_drying_temp` points at a non-tool (finding 6).** Its success payload returns
  `enablingTool: 'dry_batch'` (`src/farmbench/tools/registry/storage.ts:2569`), but no tool
  named `dry_batch` is registered; the real entry is `manage_storage` (`action=dry`).
- **No metered tank until first refuel.** Once `set_drying_temp` creates the dryer it has
  no `fuelGallonsAvailable`, so `dry` bypasses `NO_DRYER_FUEL` and charges fuel straight to
  cash; only after a `refuel_dryer` call does the tank become a hard limit
  (`withDryerFuelBurned`, `src/farmbench/tools/registry/storage.ts:608-617`). The agent
  cannot tell from `dry` output whether it is on the metered or unmetered branch.

## How to fix

- Make `refuel_dryer` provision the same provisional dryer `setDryingAirTempC` creates (or
  seed a `dryer-on-farm` in the opening scenario), and change its `enablingTool` from
  `build_structure` to `manage_storage action=set_drying_temp`.
- Derive `dryingTempSource` from whether `state.dryer?.airTemperatureC` is actually set:
  return `'crop_ceiling_default'` when undefined.
- Change the `set_drying_temp` success `enablingTool` to `manage_storage` with
  `enablingAction: 'dry'`.
- Surface `fuelMetered: boolean` in the `dry` response so the agent knows whether
  `NO_DRYER_FUEL` is enforced.
