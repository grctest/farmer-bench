# Efficacy decay and outage coupling

## Scope

1. `vaccineEfficacy` must fall by the documented amount per excursion and reach zero, not merely warn.
2. Generator power state must reach the fridge calculation through `advanceHerdWorkNight`.

## Source trace

- `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (lines 6–9) reads `state.extendedSystems?.herdWork?.fridgeExcursions` and returns `Math.max(0, 1 - excursions * 0.1)`. This matches [[lat.md/livestock-systems.md#Herd-work days]] ("max(0, 1 - excursions * 0.1)") and is not a constant.
- `src/farmbench/engine/herd-work.ts#VACCINE_FRIDGE_TARGET_C` = 4 and `#VACCINE_FRIDGE_EXCURSION_C` = 9 (lines 58–59).
- `src/farmbench/engine/herd-work.ts#checkVaccineFridge` (lines 816–838) reads `powerAvailable(state)`: powered nights sit at `4 + round(noise * 2)`; unpowered nights climb `+4` °C toward a 20 °C cap. An excursion is counted when `temp >= 9`.
- `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` (lines 840–852) creates the seam on first outage risk; a powered farm with no seam is untouched.
- `src/farmbench/engine/power-system.ts#powerAvailable` (lines 268–277) returns true for `gridUp`, otherwise requires `generatorUsable(state)` and generator capacity ≥ installed automation load.
- Night call site: `src/farmbench/engine/labor-system.ts:579`.

## Observed state changes (seed 1)

Efficacy is exactly `max(0, 1 - 0.1 × excursions)` and reaches zero at ten excursions.

| Excursions | 0 | 1 | 5 | 9 | 10 | 11 | 20 |
|---|---|---|---|---|---|---|---|
| `vaccineEfficacy` | 1 | 0.9 | 0.5 | 0.1 | 0 | 0 | 0 |

Outage without a usable generator (grid down, 0 kW, no fuel):

| Night | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Fridge °C | 8 | 12 | 16 | 20 | 20 | 20 | 20 | 20 | 20 | 20 | 20 | 20 |
| Excursions | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| Efficacy | 1 | 0.9 | 0.8 | 0.7 | 0.6 | 0.5 | 0.4 | 0.3 | 0.2 | 0.1 | 0 | 0 |

Outage with a usable 100 kW generator and fuel (`powerAvailable === true`): fridge stays 4–6 °C every night for 12 nights, 0 excursions, efficacy 1.

## Verdict

**Pass.**

- Efficacy decays by the documented 0.1 per excursion and collapses to 0 at 10 excursions; further excursions stay clamped at 0.
- The generator power state reaches the fridge calculation: an unusable generator warms the fridge and produces excursions, while a usable generator holds the target band.
- Edge case observed: on the first unpowered night the fridge reaches 8 °C, which is still below the 9 °C threshold, so the first excursion lands on night 2. This is consistent with the documented `+4` °C climb from 4 °C and the 9 °C threshold.
