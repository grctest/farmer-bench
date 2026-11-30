# Stage 3 — Frost and elevation

**Verdict: Stand-risk frost path live; harvest gate helper dead-end resolved.**

## Design intent

`lat.md/weather.md#Field weather` expects frost-pocket offsets and relative elevation to change night temperature and stand risk.

## What works

- [source-verified] `frostPocketOffsetForProfile` and `agronomy-field-weather.ts:104` apply the offset to field night temperature; `weather.ts:770` uses it for field weather. The stale M4 ("`frostHarvestGate` has no caller") is **resolved**: callers now exist at `tools/registry-work-orders.ts:449-465` and `tools/registry-work-order-harvest.ts:442-473`, returning `FROST_RISK` with an enabling tool.

## What is broken or missing for the agent

- [source-verified] Residual (not a new finding): both `frostHarvestGate` callers feed a regional/paid-advice `forecastMinC`, not the field's own `frostPocketOffsetC` (`weather.ts:1217+` accepts `protectedBufferC`). The offset still affects stand risk via the paths above.

## How to fix

- Pass `frostPocketOffsetForProfile(profile)` as `protectedBufferC` in both harvest-gate callers so the gate agrees with the stand-risk floor.

## Renewal (current source)

Stage is fully functional: both harvest callers now pass `protectedBufferC: frostBufferC(field)` and return `FROST_RISK` with an enabling tool (`registry-work-orders.ts:483`, `registry-work-order-harvest.ts:461`), resolving M4. `frostPocketOffsetForProfile` still drives stand risk (`agronomy-field-weather.ts:104`).
