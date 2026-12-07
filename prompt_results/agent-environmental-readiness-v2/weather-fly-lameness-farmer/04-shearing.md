# Stage 4 — Shearing

`shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, and whether shearing delivers heat
and fly relief.

## What works

- Shearing stamps `care.lastShearYearIndex/lastShearDay` ([[src/farmbench/engine/care.ts]]), and `shearReliefActive` ([[src/farmbench/engine/livestock-husbandry.ts#shearReliefActive]]) returns true for sheep within [[src/farmbench/engine/livestock-husbandry.ts#SHEAR_RELIEF_DAYS]] (120).
- The relief is consumed by the heat factor (`heatFactorForHerd({..., shorn})`) in both `herdDiscipline` and the tick's thermal path ([[src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd]]), and by the fly-strike penalty.
- Shearing yields wool through `shearingYield` and is once-per-year gated.

## What is broken or missing

- `SHEAR_HEAT_RECOVERY_SHARE` (0.5) is declared but never read anywhere in `src/`. The actual recovery is whatever `heatFactorForHerd` does with `shorn`, so the published 50% recovery share governs nothing and an agent tuning shearing timing cannot rely on it.
- `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]` is only used to report a `heatRelief` boolean in the shear tool result ([[src/farmbench/tools/registry/animal-care.ts]]); the live relief window is the flat 120 days regardless of month. Shearing in month 1 still gives 120 days of relief yet reports `heatRelief: false`.

## How to fix

Apply `SHEAR_HEAT_RECOVERY_SHARE` in the shorn heat-factor path (or delete it and document the real factor), and gate the relief window on `SHEAR_HEAT_RELIEF_MONTHS` if that is the intent. See F-H2 and F-M2.
