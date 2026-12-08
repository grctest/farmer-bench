# Stage 3 — Physics

Does `effectiveDrainageCoefficientMmPerDay` and `tileDrainageForSoilWater`
change the daily water balance on the very next tick?

## Evidence matrix

| Link | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Effective coefficient composes condition/blowout/outlet/control | Yes | `src/farmbench/engine/tile-drainage.ts:185-203` | source-verified |
| Tile drainage consumed in field weather tick | Yes | `src/farmbench/engine/agronomy-field-weather.ts:308-327` | source-verified |
| Retention factor passed to soil flux | Yes | `agronomy-field-weather.ts:308-326` | source-verified |
| Spatial grid consumes coefficient | Yes | `src/farmbench/engine/spatial/grid-tick.ts:644` | source-verified |
| Night drainage seam | Yes | `tile-drainage.ts:229-245` | source-verified |

## Per-stage trace

- **Tool/schema:** tile install/repair/outlet tools.
- **Registration/availability:** infrastructure and water-operations registries.
- **Handler:** `effectiveDrainageCoefficientMmPerDay`
  (`tile-drainage.ts:185`), `tileDrainageForSoilWater` (`:229`).
- **Engine mutation:** soil water via `updateSoilWithFlux`
  (`agronomy-field-weather.ts:321-328`).
- **Scheduler/Night caller:** agronomy tick (4×/day).
- **Persisted state/invariants:** soil water non-negative; drainage validated.
- **Observation/alert:** coefficient + retention in views.
- **Ledger/NAV:** none directly.
- **Source symbol:** `tileDrainageForSoilWater` (`tile-drainage.ts:229`).
- **Evidence class:** source-verified.

## Assessment

Fully functional. Management (condition, blowout, blocked, controlled) changes
the coefficient, which changes drainage mm, which changes soil water on the
same tick. The retention factor is genuinely consumed.

Enhancement note: the coefficient composes the controlled-outlet factor without a
current day (`outletControlFactor(field)` in `tile-drainage.ts:8-18`), so retention
there is always the day-0 35%, not the growing 35-60% the field weather tick applies
(`agronomy-field-weather.ts:308-311`). Physics still changes the water balance; the
age-dependent part of management does not reach this consumer. See NEW-01.
