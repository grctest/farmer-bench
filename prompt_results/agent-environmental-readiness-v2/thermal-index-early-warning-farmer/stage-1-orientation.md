# Stage 1 — Orientation (thermal early warning)

## Intent

`lat.md/livestock-systems.md`, `lat.md/weather.md` and `lat.md/information-programs.md` intend that the agent sees daily weather, THI, wind-chill and danger thresholds at all.

## Verified implementation

- `buildObservation` declares `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold` (`engine/observe.ts:912-916`). `source-verified`.
- `projectHerdBlocks` computes them from `weatherView` (`observe-views.ts:2147-2170`): `thi = heatStressIndex(tMax, rh)`, `windChillC = coldStressIndex(tMin, wind)`, `heatDanger = heatStressDanger(...)`, `coldDanger = stressIsDangerous(windChillC,'cold')`, `thermalThreshold = heatStressThresholdForHumidity(rh)`. `source-verified`.
- A second projection in `get_herd_status` publishes `thermal: { thi, windChillC, heatDanger, coldDanger, heatThreshold, coldThreshold, shelterKind }` (`foundation.ts:430-454`). `source-verified`.

## Verdict

**Works.** The agent sees the indices. The duplication is tracked as finding F2 (LOW).
