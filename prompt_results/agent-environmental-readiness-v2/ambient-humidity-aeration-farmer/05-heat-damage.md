# Heat damage

## Scope

`heatDamageShare`; does over-drying dock grade at settlement?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-drying-fuel.seed1.ts`, `probes/probe-settlement.seed1.ts`)

## What works (in the engine)

- `heatDamageShare` (`src/farmbench/engine/drying.ts:2083`) returns 0 at or below
  `MAX_DRYING_AIR_TEMP_C = 60` (`src/farmbench/engine/drying.ts:1976`) and grows above it:
  75 °C → 0.135, 90 °C → 0.27 for 22 % grain over 6 h.
- `cropHeatDamageShare` (`src/farmbench/engine/drying.ts:2104`) uses the crop ceiling:
  dry beans use `DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` (45 °C at 22 % over 6 h → 0.09).
- `planDryerBatch` (`src/farmbench/engine/drying.ts:1182`) prices a planned heat share, and
  `dryBatch` (`src/farmbench/tools/registry/storage.ts:1335-1355`) applies it
  idempotently via `dryingHeatDamageApplies`; a damaged lot is stamped
  `heatDamageApplied` and graded `heat_damaged`
  (`src/farmbench/engine/drying.ts:2089-2101`).
- Settlement honours a heat-damaged grade: the probe sold a 1,000-bu `heat_damaged` corn
  lot at 15 % for **321,195 c** against **435,907 c** for the same lot at `grade_2`
  — a 114,712 c (26.3 %) dock (see [06-settlement.md](06-settlement.md)).

## What is broken: heat damage is unreachable through the public tool surface

This is the single dead mechanic in the lens (finding 1, **High**).

1. `effectiveDryingAirTempC` (`src/farmbench/engine/drying.ts:2003`) returns the crop's
   ceiling whenever the persisted dryer has no numeric `airTemperatureC`. Probe on a fresh
   state: `effectiveDryingAirTempC(undefined, 'corn') === 60`, `dry_bean === 35`.
2. The only writer, `setDryingAirTempC` (`src/farmbench/engine/drying.ts:2034`), clamps the
   request to `maxDryingAirTempCForCrop(cropId)` — `Math.min(maxDryingAirTempC, requested)`.
   Probe: `manage_storage action=set_drying_temp temperatureC=90` for corn returns
   `airTemperatureC: 60, capped: true`, and persists 60.
3. `manage_storage action=dry` ignores any caller `dryingTempC` (echoed in `ignoredArgs`) and reads only
   the persisted/default value.
4. Therefore a real play-through never produces `dryingTempC > ceiling`, so
   `heatDamageShare` is always 0 (probe: corn 90 °C request → `heatDamageShare: 0`;
   dry bean 90 °C request → applied 35 °C, `heatDamageShare: 0`, grade stays `grade_2`).

Net: the over-drying / heat-dock trade-off cannot occur for an agent, even though the
number, the grade mutation and the settlement dock are all live in the engine. The
"current implementation notes" caveat that "nothing writes `dryer.airTemperatureC`" is
slightly stale in wording: `setDryingAirTempC` does write it, but it clamps at the ceiling,
so the outcome is the same.

## What is also mis-described

- The `heatDamageShare` ceiling is the *generic* 60 °C ceiling, whereas `dryBatch` uses
  `cropHeatDamageShare` for the 35 °C dry-bean ceiling. A persisted setpoint can never
  exceed either, so this discrepancy is not reachable today, but it means a future
  over-ceiling setpoint would be measured against two different numbers.

## How to fix

- **Make over-ceiling drying reachable.** In `src/farmbench/engine/drying.ts#setDryingAirTempC`,
  accept an explicit opt-in (e.g. `overCeiling: true` argument on
  `manage_storage action=set_drying_temp`) that persists a setpoint up to 120 °C and marks
  the record; leave `capped` false and return the predicted `heatDamageShare` for wet grain.
  `effectiveDryingAirTempC` already honours a persisted value above the ceiling.
- Alternatively expose a "high-heat / speed-dry" toggle on `manage_storage action=dry`
  that raises the persisted setpoint through the same authority, so the agent can choose
  speed vs dockage.
- Keep `heatDamageShare` and `cropHeatDamageShare` on one ceiling decision: route
  `heatDamageShare` callers with a crop id through `cropHeatDamageShare`.
- The `dry` response already reports `heatDamageShare`; add a `predictedHeatDamageShare`
  to the pre-dry plan so the agent can see the dock before paying.
