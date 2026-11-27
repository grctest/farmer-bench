# Stage 4 — Uneven zones

## Question

Give zones very different acreage: does `rollupZoneScalars` weight by acreage, or let a small zone dominate?

## Intended contract (docs)

`lat.md/spatial-realism.md#Field zones` says `rollupZoneScalars` builds and aggregates zones, with zone acreage and shape constraints deciding correct weighting; `lat.md/engine-support.md#Zones and spatial readers` says spatial readers feed reports.

## What works

- The math is correct. `rollupZoneScalars` (`src/farmbench/engine/field-zones.ts:245-287`) uses a `weighted` helper that accumulates `value * zone.acres` and divides by the acres of zones actually carrying the scalar (lines 249-262), and does the same per-operation for `progress` (lines 267-278). Non-finite and undefined values are skipped.
- `--seed 1` probe with `Z-SMALL@10` (`weedSeedbank:1`, `pestLevel:1`, `progress.plant:100`) and `Z-LARGE@90` (`0`, `0`, `0`) returned `{"weedSeedbank":0.1,"pestLevel":0.1,"progress":{"plant":10}}`. A plain arithmetic mean would have been `0.5` / `50`, so the small zone does **not** dominate.
- The function is defensive: `ZONE_ACRES_TOLERANCE`, `FIELD_ZONES_MAX = 6`, and `assertFieldZones` (`field-zones.ts:23-32,64-...`) keep zone sets bounded and valid.

## What is broken or missing for an AI agent

- **`rollupZoneScalars` has no live production caller.** Its only caller is `describeFieldZones` (`field-zones.ts:450-488`, line 477), and `describeFieldZones` itself has no caller in `src/` (caller census: definition only). The `get_zones` action in `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1518-1584` uses `describeManagementZoneSeam` instead.
- The published `scalars` rollup is therefore unreachable: `get_management_zones` output after the uneven-zone probe contained `fields`, `zones`, `total`, `nextCursor` but **no `scalars` key**; all four read tools had `scalars? false`.
- `rollupZoneScalars` also computes `const total = zoneAcresTotal(zones)` (line 248) and discards it with `void total` (line 279) — a dead calculation that suggests an abandoned weighting design.

## Fix

1. Route `describeFieldZones` into `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool` (call it at line 1584 alongside `describeManagementZoneSeam`) and publish its `scalars` object in the tool response, so the acreage-weighted scalar rollup is what the agent reads.
2. Remove the dead `total`/`void total` lines from `rollupZoneScalars` or use `total` for the per-operation denominator consistently.
3. Add a seed-1 regression assertion that a 4 ac / 36 ac pair reports `progress.plant = 10` (not `50`) through the dispatcher tool, not just a direct function call.

## Evidence citations

`src/farmbench/engine/field-zones.ts#rollupZoneScalars:245-287`, `#describeFieldZones:450-488`; `src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1518-1584`; caller census `rollupZoneScalars` → `describeFieldZones:477` only; `describeFieldZones` → no `src/` caller; `--seed 1` probe `ZSCALARS uneven` and `ZSCALARS plain-arithmetic`; `TOOL get_management_zones dataKeys` and `scalars? false`.
