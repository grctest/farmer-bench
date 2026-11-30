# Stage 3 — Per-field intensity

## What the agent needs

Each field must receive its own intensity from swath position and its exposure multiplier.

## What works

- `hailDamageForField` (`weather.ts:1332-1341`) multiplies `regional × swath × hailRiskMultiplier` clamped to [0,1] — no `Math.max(..., regional)` floor remains (stale gap resolved). [source-verified]
- Agronomy passes `microclimate.hailRiskMultiplier` and `microclimate.locationM` when computing `swathIntensity01` (`agronomy.ts:1190-1207`). [source-verified]
- Docs: `lat.md/spatial-realism.md#Spatial realism#Field zones`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **H-02 (High):** `agronomy.ts:1208-1212` applies a background floor `min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE = 0.3)` (`agronomy.ts:172`) to fields the swath misses entirely. An "unhit" field is not clean, muting the NAV spread between inside and outside the swath. [source-verified]

## How to fix

Gate the background branch on real severity, reduce/zero it, and add a clean-field band test.

## Renewal (current source)

Stage is functional but mutes clean fields: `hailDamageForField` (`weather.ts:1332-1341`) has no regional floor (resolving the stale gap), but `agronomy.ts:1208-1212` still applies a 0.3 background intensity share to out-of-swath fields (F1).
