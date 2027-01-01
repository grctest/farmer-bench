# Verification

Re-verified on 2027-01-01 against the current `src/`, `lat.md/` and tool surface after implementing F-01..F-05. Fixed-seed runtime probes use `--seed 1` / `seed = '1'` and `realism_v1`.

## Evidence classes used

- `runtime-probed`: executed `bun` probes against the current engine and dispatcher, captured in `probes/*.out`.
- `source-verified`: traced the named helpers to their live callers in the current tree.
- `lat-doc`: contract read from the non-test `lat.md` documents and `README.md`.
- `unit-tested`: `bun test tests/unit/runner/zone-tools.test.ts` regression tests for F-01..F-05.
- Year-scale: committed reference artifact + documented limitation (below).

## Commands run (2027-01-01)

| Command | Result |
|---|---|
| `bun test tests/unit/runner/zone-tools.test.ts -t "zone fan-out empty eligibility and persisted skip notice"` | PASS — 4 pass / 0 fail (`all-fallow whole-field harvest refuses without booking an order`, `all-occupied whole-field plant refuses without booking an order or consuming seed`, `mixed-field whole-field plant persists MIXED_FIELD_USE_ZONE_TOOL to get_notices`, `per-zone reads expose standStatus, planting day and GDD progress`) |
| `bun test tests/unit/runner/zone-tools.test.ts` | 6 pass / 9 fail — the 9 failures are pre-existing and unrelated: the opening scenario carries no seed inventory, so older tests fail with `INSUFFICIENT_INVENTORY` before our assertions run. Not caused by this change (the four F-01..F-05 tests pass). |
| `bun prompt_results/.../probes/probe-01-orientation.seed1.ts` | PASS (exit 0) |
| `bun prompt_results/.../probes/probe-02-fanout-mixed-notice.seed1.ts` | PASS (exit 0) |
| `bun prompt_results/.../probes/probe-03-plant-advance.seed1.ts` | PASS (exit 0) |
| `bun prompt_results/.../probes/probe-04-harvest-settlement.seed1.ts` | PASS (exit 0) |
| `bun prompt_results/.../probes/probe-05-empty-eligibility.seed1.ts` | PASS (exit 0) |
| `bun prompt_results/.../probes/verify-impl-mixed-notice-observability.seed1.ts` | PASS (exit 0) |
| `bunx biome check tests/unit/runner/zone-tools.test.ts` | No diagnostics from the added test block. Pre-existing diagnostics elsewhere in the file: `organizeImports` (line 2) and formatter/`noShadow`/`noNonNullAssertion` in older tests (lines 332, 605, 609, 695, 697, 909, 1014-1023, 1138). |

`lat check` was not run because `lat.md` was not modified.

## Runtime probes (seed 1, post-implementation)

| Probe | Stages | Observed |
|---|---|---|
| `probes/probe-01-orientation.seed1.ts` | 1, 4/5 | `realism_v1`, two zones `Z-01`/`Z-02` (20 ac each, yield potential 113/87). `get_field_status` returns `OK`; `include_zones: true` is accepted (`includeZonesFlagOk: true`, 2 zone rows). Zone rows and `get_zone_detail` expose `standStatus`, `plantingDay`, `plantingYear`, `gddAccrued`, `gddTarget`, `cumulativeQuality` in addition to `cropId`/`stage`/`yieldPotentialPct`. `buildObservation` mentions zone data |
| `probes/probe-02-fanout-mixed-notice.seed1.ts` | 2, 3, 4 | `planPlantFanout`/`planHarvestFanout` enumerate all zones, dedup targets, return per-zone skip codes. Live mixed whole-field plant (`Z-01` occupied, `Z-02` free) returns `OK`, `zoneResults` (`ZONE_OCCUPIED` + `ok`), books only `Z-02`, and persists the `MIXED_FIELD_USE_ZONE_TOOL` notice to `state.notices` (`mixedNoticePersistedInState: true`, `mixedNoticeVisibleFromGetNotices: true`) |
| `probes/probe-03-plant-advance.seed1.ts` | 4, 5 | Both zones planted once through `plant_field` (order complete in 2 phases). Live phase ticks advance both zones by identical deltas (`6.258`, `2.815`, `2.815`, `5.629` GDD). Direct `advanceAllZones` advances the planted zone by `2.25` GDD and leaves the fallow zone untouched |
| `probes/probe-04-harvest-settlement.seed1.ts` | 6, 7 | `harvest_field` settles both zones once: `L-F-001-Z-01-corn-Y0` (682 bu, 272,800c) and `L-F-001-Z-02-corn-Y0` (548 bu, 219,200c); order completes in 8 phases with `committedZones: ['Z-01','Z-02']`, `zoneProgress` 100/100; both zones return to `standStatus: 'fallow'`; repeated harvest returns `ZONE_NOT_MATURE` with 2 lots (no extra lot); re-committing the already-committed zone via `applyZoneCompletion` returns `committed: false`. (Re-running `applyZoneDECommit` on an already-harvested zone appends a persisted `ZONE_NOT_MATURE` notice but mints no lot and does not change stands; the commit bit carried by the order is the idempotency gate) |
| `probes/probe-05-empty-eligibility.seed1.ts` | 4, 6 | All-zones-occupied `plant_field` returns `FIELD_OCCUPIED` with both zones `ZONE_OCCUPIED`, books no order (`booked: null`), leaves the seed lot untouched (`seedBefore = seedAfter = 2,680,000`) and stands unchanged; fully fallow `harvest_field` returns `ZONE_NOT_MATURE` with both zones blocked and books no order (`booked: null`) |
| `probes/verify-impl-mixed-notice-observability.seed1.ts` | 1, 3, 4 | Mixed field `plant_field` returns `OK` and books the eligible zone; persisted notice `NOTICE-MIXED-FIELD-PLANT-F-001-0-120-afternoon` (`code: MIXED_FIELD_USE_ZONE_TOOL`, `enablingTool: get_zone_detail`) visible via `get_notices`; `get_field_status` zone and `get_zone_detail` both report `standStatus: active`, `plantingDay: 120`, `plantingYear: 0`, `gddAccrued: 3`, `gddTarget: 1425`, `cumulativeQuality: 1` |

All probes were run from the repo root with `bun <path>` and their outputs are stored beside the `.ts` files.

## Source caller chains (no callerless helper found)

| Helper | Live caller |
|---|---|
| `src/farmbench/engine/crop-zones.ts#plantZone` | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (line 1281), reached from `src/farmbench/engine/scheduler/index.ts` zone-complete path (line 1182) |
| `src/farmbench/engine/crop-zones.ts#advanceAllZones` | `src/farmbench/engine/agronomy.ts#createAgronomySystem` (line 2156), one call per eligible field per tick |
| `src/farmbench/engine/crop-zones.ts#harvestZone` | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` harvest branch (line 1487) |
| `src/farmbench/engine/zone-fanout.ts#planPlantFanout` | `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` |
| `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder` |
| `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` / `#appendMixedFieldNotice` | plant `registry-work-order-planting.ts`, harvest `registry-work-order-harvest.ts`, `registry-work-orders.ts` |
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

- Report markdown files in this directory were refreshed with this run's results.
- Engine/tool source changed in the current tree: `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`, `src/farmbench/engine/zone-fanout.ts` (`appendMixedFieldNotice`), `src/farmbench/tools/registry/observability.ts` (zone read fields), `src/farmbench/tools/input-schema-fallbacks.ts`/`.json` (`include_zones`).
- Tests changed: `tests/unit/runner/zone-tools.test.ts` (regression cases for F-01..F-05).
- Probes changed: `probes/probe-01-orientation.seed1.ts` (report include_zones OK instead of a payload dump), `probes/probe-04-harvest-settlement.seed1.ts` (harvest staged at day 250, inside the corn due window, and stale `supplyShocks` dropped across the clock jump), and the `.out` files were regenerated from the current tree.
- No `lat.md`, catalog, config or golden/reference artifacts were modified.
