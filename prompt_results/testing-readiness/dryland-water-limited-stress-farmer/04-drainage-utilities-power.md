# 04 — Drainage, utilities and power

Constraint exercised: `install_tile`, `manage_water_ops` outlet actions, failed well/pump blocking,
power/generator availability.

## Docs (docs-verified)

- `lat.md/land-water.md#Drainage` — `installTile`, `dailyTileDrainageMm`,
  `effectiveDrainageCoefficientMmPerDay`, `setOutletBlocked` reached through `manage_water_ops`
  block/unblock; `get_drainage_status` and `repair_tile` registered by
  `infrastructureToolEntries`; `infrastructureBlocksField` blocks only failed access/drainage
  asset kinds; failed barns, bins/silos, pumps and generators gate their own services.
- `lat.md/land-water.md#Farm utilities` — `INFRASTRUCTURE_ASSET_KINDS` includes wells, pumps and
  generators; `powerAvailable` treats grid supply or an automatic-transfer generator with fuel as
  available; `reportGridOutage` / `advancePowerNight` model a bounded outage; failed wells/pumps
  refuse `irrigate_field`.
- `lat.md/land-water.md#Water operations` — `setDrainageOutlet` writes a controlled-drainage
  setting; `controlledDrainageRetention` holds water in dry periods.
- `lat.md/weather.md#Field weather` — tile blowout rolls are resolved in
  `settleFieldWeatherAndSoil`, cooldown once per field per crop year, and queue a `repair_tile`
  work order.

## Source (source-verified)

- `src/farmbench/engine/tile-drainage.ts` — `installTile` (`tileInstalled`, `tile` system,
  `waterwayCondition`); `effectiveDrainageCoefficientMmPerDay` applies condition, blowout (0.15),
  outlet blocked (0.25), controlled-outlet factor and `assetServiceFactor`;
  `dailyTileDrainageMm`; `tileBlowoutProbability`; `setOutletBlocked`.
- `src/farmbench/tools/registry/field-work.ts#install_tile` (order 19, phase `M/A/E`) — refuses
  already-tiled, frozen ground (`temperatureC <= 0`), invalid geometry fractions; default system
  spacing 15 m, depth 1.1 m, 12 mm/day, 95,000 c/acre; charges `structures` / `cash`.
- `src/farmbench/tools/registry/infrastructure.ts` — `get_drainage_status` (1035),
  `repair_tile` (1149), `get_winterisation_status` (624), `repair_burst_pipe` (684),
  `refuel_generator` (788), `register_infrastructure_asset` (144).
- `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` (1438) —
  `asset.failed === true && DRAINAGE_ASSET_KINDS.includes(kind) && (asset.fieldId === fieldId ||
  asset.fieldId === undefined)`.
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — failed `well`/`pump` →
  `IRRIGATION_ASSET_FAILED` with `enablingTool: 'repair_infrastructure_asset'`.
- `src/farmbench/engine/power-system.ts#powerAvailable` (268) — grid up → true; else generator
  usable (`autoTransfer`, `generatorKw > 0`, `generatorFuelL > 0`, generator infrastructure
  factor > 0, transfer switch or healthy generator asset) and capacity ≥ installed automation load.
  `reportGridOutage` in `tools/registry/operations.ts` (order ~, phase `*`); `get_power_status`.

## Runtime (runtime-probed, seed 1)

| Call | Outcome |
|---|---|
| `install_tile {fieldId:'F-001'}` | `OK`; 3,800,000 c; system {spacing 15 m, depth 1.1 m, 12 mm/day}; geom from slope/soil |
| `get_drainage_status {fieldId}` | `OK`; `tileInstalled:true`, effective 12 mm/day, `blowoutProbability:0`, `outletBlocked:false` |
| `manage_water_ops outlet controlled` | `OK`; `outletControl: controlled`, 0 c |
| `manage_water_ops block` / `unblock` | `OK`; 0 c; `outletBlocked` toggles |
| `manage_water_ops outlet` before tile (state test) | `NOT_FOUND`, `enablingTool: 'install_tile'` (source) |
| `repair_tile` before tile | `NOT_FOUND` (source + probe) |
| `get_power_status {}` | `OK`; `power:null`, `available:true`, `lowReserveNights:2`, outage hazard probability 0.25 |
| `report_grid_outage` | registered `*`; model raises grid down, generator fuel burn and `refuel_generator` enabling tool |

## Observations

- `install_tile` is capital-heavy: 3.8 M c for the 40-acre opening field, which is the dominant
  fixed cost in a dryland setup (the water right is 282 k c, winterisation 6 k c, frost arm 18 k c).
- All drainage controls are free and reversible (`outlet`, `block`, `unblock` all 0 c), which is
  consistent with the bounded, low-stakes seam described in `lat.md`.
- Power is a permissive seam by default (`power:null` → `available:true`), so a dryland run without
  generators is never blocked; the engine only charges/hauls when an outage is reported or the
  seeded background draw fires.
- `infrastructureBlocksField` is narrower than `infrastructureFieldGate`: the former only checks
  drainage asset kinds, while the latter names any failed asset for field work. Verified by source.
