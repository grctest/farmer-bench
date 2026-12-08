# Stage 6 - Greenhouse parallel

Does greenhouse humidity drive a real disease factor for covered crops?

## What works

- `greenhouseDiseaseFactor` is a real humidity curve above
  `MOLD_HUMIDITY_THRESHOLD`, reduced by beneficial releases
  (`src/farmbench/engine/greenhouse-climate.ts:214-227`).
- `greenhouseDiseaseFactorForDay` blends the stored in-cover humidity with the
  day's outside RH by a mode-dependent exchange (`:229-254`).
- `greenhouseSettlementDiseaseFactor` adds a heating-load/degree-hour term and
  is what agronomy settlement passes into `fieldPestQuality`
  (`src/farmbench/engine/agronomy.ts:1662-1669`).

## What is broken or missing

- The published `greenhouseDiseaseFactor` is used only for the observation
  readout (`src/farmbench/engine/observe-views.ts:2311`), while settlement uses
  a different helper (`greenhouseSettlementDiseaseFactor`). An agent reading
  the status can therefore see a disease factor that is not the one that
  settles, which is exactly the "advisory vs settlement" split the audit is
  looking for.
- Setpoint control writes `targetHumidityPct`; the disease curve uses the
  actual `humidityPct`, which the Night climate update drifts 25% toward the
  target each night (`src/farmbench/engine/greenhouse-climate.ts:442-452`), so
  the setpoint does act on the value shown in this path - only with a delay.

## Fix

- Publish the settlement factor in the observation (or make the observation
  call the settlement helper) so read and settle agree.
- Document which humidity value the disease curve consumes and how setpoint
  changes it.
