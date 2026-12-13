# Stage 5 - Heat carry

Do warm degree-hours reach crop quality on heat nights, and are forged mode or humidity
arguments ignored?

## Public surface

- Settlement: `src/farmbench/engine/agronomy.ts` (pest quality product) ->
  `src/farmbench/engine/greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`.
- State: `manage_greenhouse action=climate` (`setGreenhouseClimate`), status reads.

## What the design docs promise

`lat.md/crops.md#Greenhouse climate and IPM`: `greenhouseSettlementDiseaseFactor` carries
accumulated warm degree-hours into crop quality on heat nights, so a cold heating night is not
merely an observation; `lat.md/crops.md#Crop development`: warm degree-hours and crop quality
are linked.

## Source trace

- `greenhouseSettlementDiseaseFactor` = `max(1, humidityFactor + min(1, heatingLoad) ×
  degreePressure × 0.25)`, where `heatingLoad = mode === 'heat' ? max(0, setpoint - outside) /
  10 : 0` and `degreePressure = min(1, max(0, degreeHours) / 600)`.
- Agronomy multiplies it into the field's pest quality only when `field.greenhouseClimate !==
  undefined`, so unprotected fields are unchanged.
- Caller authority: `manage_greenhouse action=climate` accepts `mode`, `setpointC` and
  `targetHumidityPct` only; `humidityPct`, `stickyCount`, `degreeHours` and
  `beneficialReleases` are engine-written fields. `assertGreenhouseState` validates bounds and
  would reject a tool that wrote forged values.

## What works

- Warm degree-hours do reach quality: the settlement factor is folded into the same pest
  quality product that prices harvest, and the heat term is bounded (max +0.25).
- No public argument can set measured humidity, sticky count, degree-hours or release count;
  a caller can only change the controller's mode and setpoints, which is legitimate.
- The cold-night term only applies in heat mode, so a vented seam never pays it.

## What is broken or missing for an AI agent

1. **Degree-hours saturate and never reset (High).** `degreeHours` accumulates for the whole
   run, so `degreePressure` reaches 1 after ~600 degree-hours and stays there. From then on
   every heat-mode night with outside below the setpoint pays the full `0.25` term - the
   "carry" is no longer about the current night's warmth. The same accumulator drives sticky
   cards. There is no per-night or decayed metric, so an agent cannot reason about when heat
   carry will bite.
2. **No counterfactual lens (Medium).** `COUNTERFACTUAL_LENSES` in
   `src/farmbench/runner/lifecycle-drivers-environmental.ts` has no greenhouse climate/IPM
   lens, so the careful-vs-neglect delta for this seam is not priced in the validity evidence
   (the prompt's notes say no paired climate/IPM lens exists).
3. **Heat carry ignores the protected area (Medium).** `protectedYieldFactor` and the
   settlement disease factor apply to the whole field while the structure covers one acre
   (`PROTECTED_STRUCTURES.greenhouse.coveredAcres = 1`); `protectedCoverAcres` is display-only.

## How to fix

- Reset/decay `degreeHours` per night (stage 3 fix) so the heat term reflects the current
  heating demand.
- Add a greenhouse climate/IPM counterfactual lens (careful: enable + vent + scout vs control:
  leave closed) to `COUNTERFACTUAL_LENSES`.
- Scale protected effects by `protectedCoverAcres(field) / field.acres` (or restrict them to
  the covered zones) so one acre of structure cannot lift a 40-acre field.
