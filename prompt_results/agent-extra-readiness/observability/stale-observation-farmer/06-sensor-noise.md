# Stage 6 - Sensor noise

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (info-sensors.ts:203) multiplies active sensor multipliers and clamps the product to a 0.15 floor, so stacking hardware never drives error to zero
  (`lat.md/information-programs.md#Sensors and subscriptions`).
- It has live callers on the tool path:
  `src/farmbench/tools/registry/info-economy.ts` (info-economy.ts:679, 982) and
  the internal helpers at info-sensors.ts:243-264.
- Installed sensors are validated by `infoNotExpired` (info-sensors.ts:179), so an expired device stops contributing, and `SENSOR_CATALOG` is a closed five-device table with noise 0.5-0.72 and 1,460-3,650-day lifetimes.

## What is broken or missing

- The multiplier is aggregated farm-wide; it is not reported per reading, so confidence is not attached to a specific advice/imagery value at read time.
- Sensors reduce noise, but the observation does not state which multiplier produced a given value (provenance).

## Fix

- Attach the effective multiplier (and contributing sensor ids) to each noisy reading, for example on the info slice's precision label.
