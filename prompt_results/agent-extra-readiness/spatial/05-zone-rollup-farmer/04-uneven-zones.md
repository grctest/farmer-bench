# 04 — Uneven zones

## Scope

Give zones very different acreage; does `rollupZoneScalars` weight by acreage,
or let a small zone dominate?

## What works

- `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (254) weights every optional zone scalar (`weedSeedbank`, `sprayDamage`, `pestLevel`, `diseaseLevel`) and per-operation `progress` by `zone.acres`, skipping undefined/non-finite values. It returns `null` when no zone carries a value.
- Probe 2: 90 ac at pest 0.2 plus 10 ac at pest 1.0 returns `pestLevel: 0.28`, matching acreage weighting (plain mean would be 0.60).
- The `define_management_zones` tool can commit an uneven plan (`buildFieldZonesFromPlan` / `buildFieldZonesFromSamples`), so the agent can create uneven zones from the opening 20/20 default.

## What is broken or missing

- **`rollupZoneScalars` output is never surfaced.** Its only non-test caller is `field-zones.ts#describeFieldZones` (555). `createFieldZones` calls `describeFieldZones` for a self-check and discards `scalars`; `define_management_zones` reads only `.zones`; the agent-facing `get_management_zones` tool uses a different seam (`describeManagementZoneSeam`) that has no `scalars` field. So the weighted rollup is computed and dropped.
- **The opening seed-1 scenario is an equal 20/20 ac split**, so uneven weighting is only exercised after the agent defines a new zone plan (probe 1: both zones 20 ac).

## Evidence

- `probes/probe-02-rollup-weighted.seed1.out` — `pestLevel: 0.28`, `weighted: true`.
- `probes/probe-01-orientation.seed1.out` — opening zones 20/20.
- Source: `field-zones.ts#rollupZoneScalars` (254), `describeFieldZones` (528/555), `advanced-systems.ts:2860` (drops `scalars`).

## Fix

Expose the scalars rollup in the agent-facing zone reader: add `scalars: describeFieldZones(state, fieldId).fields[0].scalars` to `get_management_zones` (or adopt `describeFieldZones` in `advanced-systems.ts`). Add a test that a 90/10 ac zone plan yields the acreage-weighted scalar rather than the arithmetic mean.

