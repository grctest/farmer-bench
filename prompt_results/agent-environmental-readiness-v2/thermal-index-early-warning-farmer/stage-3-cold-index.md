# Stage 3 — Cold index (thermal early warning)

## Intent

`lat.md/livestock-systems.md` and `lat.md/weather.md` intend wind-chill danger to drive nightly loss before the agent can respond.

## Verified implementation

- `coldStressIndex(tempC, windMps)` and `stressIsDangerous(index,'cold')` (`livestock-depth.ts:289,299-304`) use `COLD_DANGER_WINDCHILL_C = -12` (`:257`). `source-verified`.
- **Live tick caller:** `livestock-tick.ts:205-218` computes `windChillC` and `coldDanger`, and applies a health reduction when `windChillC < tMinC` (`:207-218`) plus a night warning notice (`:268-278`). `source-verified`.
- Published in observation (`observe-views.ts:2154-2165`, `foundation.ts:436-447`). `source-verified`.

## Verdict

**Works.** Cold stress is genuinely consequential in the nightly health pass, not a cosmetic index.
