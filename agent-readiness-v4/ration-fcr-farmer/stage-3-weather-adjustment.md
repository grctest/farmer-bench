# Stage 3 — Weather adjustment (v4)

## Intended behavior

`prompts/49` §3.3 requires thermal bands, heat intake factors, water sizing and freeze effects on reserves to be live and expressible.

## Current state

**Works — RF-7 mostly FIXED.** `thermalBandsForDay`/`heatIntakeFactor`/`mitigateThermalLoad` are live in tick and husbandry (`src/farmbench/engine/livestock-ration.ts:723-813`, `livestock-tick.ts:153-158`, `livestock-husbandry.ts:327-348`). `manage_water` now calls `sizeWater(herd.speciesId, herd.head, troughSpaces, flowLpm)` and caps undersized quality at 0.7 (`src/farmbench/tools/livestock/registry-livestock.ts:1150-1164`), and the tick computes `waterAvailability` from reserve × quality (`livestock-tick.ts:926-932,1044`). `waterFreezeFraction` is shared (`src/farmbench/engine/livestock-reserves.ts:88-98`).

**Broken/missing.** RF-7 residual: parts of `livestock-husbandry.ts` still apply flat water/bunk penalties rather than the full published curves; freeze warning and `waterAvailability` are quoted from different seams. RF-5: no freeze/cover warning in `buildObservation`. Source-verified, runtime heat probe not re-probed in v4.

## Fix

Consume the full `sizeWater` result in `herdDiscipline`, align freeze notices with `waterAvailability`, and add cover/freeze fields to observation.

## Verdict

Heat and water sizing are now real and reachable; grading and observability are the residuals.
