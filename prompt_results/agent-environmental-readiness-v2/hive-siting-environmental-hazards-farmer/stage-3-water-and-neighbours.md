# Stage 3 — Water and neighbours

Does proximity to water points or sensitive neighbours change site risk?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `SITING_WATER_HAZARD`; `waterSetbackGate` tool |
| Reachable | Yes | `assessHiveSiting` water branch (`apiary-quality.ts:768`); `waterSetbackGate` at `src/farmbench/tools/registry/community.ts:1863` |
| Executed | Yes | Daily system consumes it (`bees.ts:1260-1289`) |
| Effective | Yes | Water hazard reduces health 1.5/day and herd 0.6/day |
| Observable | Yes | Notice + `sitingHazardFactor` |
| Settled | Yes | Persisted in colony state |
| Repeatable | Yes | Deterministic |

## Per-stage trace

- Water hazard is represented: `HIVE_SITE_CONSTRAINTS` includes `water_point`
  (`apiary-quality.ts:655-661`) and the assessment returns
  `SITING_WATER_HAZARD` (`apiary-quality.ts:768`).
- Water setback authority: `WATER_SETBACK_MIN_DISTANCE_M = 30`
  (`src/farmbench/engine/community.ts:702`), `waterSetbackGate`
  (`community.ts:704-735`), surfaced by `get_water_status`-family tool
  (`registry/community.ts:1863`).
- Sensitive neighbours: `nearestSensitiveNeighbour` filters beekeeper, water
  body, sensitive crop and town within drift distance (`community.ts:899-917`)
  and feeds `assessHiveSiting` in the daily system (`bees.ts:1101-1109`).
- Field setbacks: `MAX_FIELD_SETBACK_M = 1000` and
  `fieldSetbackDistancesFromFeatures` (`src/farmbench/engine/water-rights.ts:1401-1410`)
  are exposed via `registry/water.ts:538`.

## What works

Both water-point hazard and neighbour-proximity scaling are live in the daily
system and in the siting tool's hazard math.

## What is broken/missing

The standalone `assess_hive_siting` tool does not use the community nearest
sensitive neighbour or its distance (it uses the nearest field and a default of
5 km, `quotes.ts:1150-1171`). The daily system does it correctly, so the
*advisory* shown before placement understates risk. See finding M1.
