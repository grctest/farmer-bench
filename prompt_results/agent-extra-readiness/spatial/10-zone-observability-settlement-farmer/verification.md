# Verification

Re-verified on 2026-12-29 against the current `src/`, `lat.md/` and tool surface. Fixed-seed runtime probes use `--seed 1` / `seed = '1'` and `realism_v1`.

## Evidence classes used

- `runtime-probed`: executed `bun` probes against the current engine and dispatcher, captured in `probes/*.out`.
- `source-verified`: traced the named helpers to their live callers in the current tree.
- `lat-doc`: contract read from the non-test `lat.md` documents and `README.md`.
- Year-scale: committed reference artifact + documented limitation (below).

## Runtime probes (seed 1)

| Probe | Stages | Observed |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | 1, 4/5 | `realism_v1`, two zones `Z-01`/`Z-02`; `get_field_status` zones expose `acres/cropId/stage/yieldPotentialPct/zoneId` only; `include_zones: true` rejected as `VALIDATION_ERROR`; no per-zone GDD/standStatus |
| `probes/probe-02-fanout-mixed-notice.seed1.ts` | 2, 3, 4 | `planPlantFanout`/`planHarvestFanout` enumerate all zones, dedup targets, return per-zone skip codes; live mixed whole-field plant returns `MIXED_FIELD_USE_ZONE_TOOL` + `zoneResults` and books only eligible `Z-02`; notice is not persisted to `state.notices` or `get_notices` |
| `probes/probe-03-plant-advance.seed1.ts` | 4, 5 | both zones planted once through `plant_field`; live phase ticks advance both zones identically per tick (6.625, 3, 3, 6 GDD); direct `advanceAllZones` advances planted zone by 2.25 GDD and leaves fallow zone unchanged |
| `probes/probe-04-harvest-settlement.seed1.ts` | 6, 7 | `harvest_field` settles both zones once: `L-F-001-Z-01-corn-Y0` (687 bu, 296,784c) and `L-F-001-Z-02-corn-Y0` (612 bu, 264,384c); `committedZones: ['Z-01','Z-02']`; re-commit and DE re-commit are no-ops; repeated harvest returns `ZONE_NOT_MATURE` and mints no extra lot |
| `probes/probe-05-empty-eligibility.seed1.ts` | 4, 6 | all-zones-occupied `plant_field` returns `OK` and books both zones, consuming 1,340,000 seeds (2,680,000 → 1,340,000) with no stand change after completion; fully fallow `harvest_field` returns `OK` and books an active order for both zones |

All probes were run from the repo root with `bun <path>` and their outputs are stored beside the `.ts` files.

## Source caller chains (no callerless helper found)

| Helper | Live caller |
|---|---|
| `src/farmbench/engine/crop-zones.ts#plantZone` | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (line 1281), reached from `src/farmbench/engine/scheduler/index.ts` zone-complete path (line 1182) |
| `src/farmbench/engine/crop-zones.ts#advanceAllZones` | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (line 2156), one call per eligible field per tick |
| `src/farmbench/engine/crop-zones.ts#harvestZone` | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest branch (line 1487) |
| `src/farmbench/engine/zone-fanout.ts#planPlantFanout` | `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (line 2007) |
| `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (line 585) |
| `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` | plant line 2297, harvest line 815, `registry-work-orders.ts` lines 347/1984/2487 |
| `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` | `src/farmbench/engine/scheduler/index.ts` (line 1162), per newly completed zone |

## lat.md references verified

- `lat.md/spatial-realism.md#Field zones`
- `lat.md/engine-support.md#Zone commits and spatial health`
- `lat.md/crops.md#Crop development`
- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/tools.md` / README.md for the public tool surface (get_field_status, get_zone_detail, plant_field, harvest_field, get_notices, get_work_orders).

## Year-scale limitation

A full 365-day (1,460-tick) live dispatcher year was not re-run in this audit. The committed seed-1 benchmark (`realism/bench/bench.json`, mode `full-year`, seed `1`, ticks `1460`, `cellM: 1`, zones and grid enabled) records 2,407,857.72 ms (~40 minutes) for one year, with final state hash `a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`. In line with the run instructions, year-scale evidence relies on: (a) this committed seed-1 reference artifact for the full-year run shape, (b) the short seed-1 probes above for the zonal lifecycle and settlement, and (c) current source caller verification.

## Tree hygiene

- Report markdown files in this directory were replaced with this run's results.
- No `src/`, tests, catalogs, config or `lat.md/` files were modified.
- No `prior/` directory was present in this report folder; `probes/` was created for the fixed-seed probe scripts and outputs and contains only new files.

