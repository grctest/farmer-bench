# Stage 2 — Heat index (thermal early warning)

## Intent

`lat.md/weather.md` intends an NWS-style heat index from tMax and humidity, with a heat danger band.

## Verified implementation

- `heatStressIndex(tempC, rhPct)` and `heatStressDanger(tMaxC, rhPct)` (`engine/livestock-depth.ts:267,280`) are live. `source-verified`.
- Called in observation (`observe-views.ts:2150-2164`) and in `get_herd_status` (`foundation.ts:432-446`). `source-verified`.
- Re-exported from `livestock.ts:715`, `public/engine.ts:557`, `public/engine-livestock.ts:11`. `source-verified`.

## Verdict

**Works.** The helper is not dead; it has observation callers and public re-exports.
