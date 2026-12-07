# Stage 2 — Weather factor

Does `transplantWeatherFactor` derive establishment from the seeded night cold,
not a caller bonus?

## Evidence matrix

| Property | Holds? | Source | Evidence class |
| --- | --- | --- | --- |
| Derived from seeded weather | Yes | `src/farmbench/engine/transplants.ts:342-351` via `weatherForRunDay` | source-verified |
| Not caller-supplied at hand-off | Yes | `useTransplantBatch` computes it (`:390-394`) | source-verified |
| Continuous chill response | No — 3 bands (1 / 0.95 / 0.9) | `transplants.ts:348-350` | source-verified |
| Climate-regime aware | No — `weatherForRunDay({seed, day, yearIndex})` omits regime | `transplants.ts:347` vs `agronomy.ts:1220-1225` | source-verified |

## Per-stage trace

- **Tool/schema:** none; engine helper.
- **Registration/availability:** internal to hand-off.
- **Handler:** `transplantWeatherFactor` (`transplants.ts:342`).
- **Engine mutation:** none (pure).
- **Scheduler/Night caller:** called inside `useTransplantBatch`.
- **Persisted state/invariants:** result folded into `transplantHealthPct`
  (`:410-412`).
- **Observation/alert:** not exposed.
- **Ledger/NAV:** reaches yield via population.
- **Source symbol:** `transplantWeatherFactor` (`transplants.ts:342`).
- **Evidence class:** source-verified.

## Assessment

Partially functional. It is state/seeded-weather-derived, but coarse and
regime-blind: a hard freeze only costs 10%, and a non-default climate regime is
ignored because the regime argument is not passed (FB-TC-01).
