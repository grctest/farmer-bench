# Stage 3 — Per-field intensity

**Verdict: Functional multiplication model with a deliberate background floor — not the uniform `Math.max` behavior of the prior audit.** Field placement now matters when an event is active.

## Design intent

`lat.md/weather#Field weather` states `hailDamageForField` multiplies regional intensity by swath intensity and a per-field risk multiplier; the persona expects field-specific exposure.

## Traced caller chain

`agronomy.ts:1217-1231` → `hailFieldIntensity = swathIntensity01 > 0 ? hailDamageForField({regionalIntensity: HAIL_EVENT_INTENSITY[severity], swathIntensity, hailRiskMultiplier: microclimate.hailRiskMultiplier}) : hailActive ? min(1, regional × HAIL_BACKGROUND_INTENSITY_SHARE) : 0`.

## What works (source-verified)

- `hailDamageForField` clamps each input to [0,1] and returns `regional × swath × multiplier` (`weather.ts:1323-1327`) — there is no `Math.max(..., regional)` floor in current source.
- A field inside the swath gets the full product; a field outside gets only `0.3 × regional` background (`agronomy.ts#HAIL_BACKGROUND_INTENSITY_SHARE:173,1226-1231`), so an exposure differential of up to ~3.3× exists in principle.
- `hailRiskMultiplier` is settable through `set_field_microclimate` (bounded 0–3, `quotes.ts:988-996`).

## What is broken / missing for an AI agent (source-verified / runtime)

- `[runtime-probed]` With no hail event on seed `"1"`, both branches return 0; the 0.3 background also never applies, so no field differs in the example year.
- The background share means an "unhit" field is not truly clean (up to 0.3 × high-severity 1 = 0.3 intensity); at stage `emergence` that is still a 0.85 × 0.3 = 0.255 quality haircut (`yield.ts#hailDamageFactor:424-435`), not zero.
- `activeEventSeverity` defaults to 1 when no severity is present (`agronomy.ts:1213-1216`), so a malformed/legacy hail event would apply maximum regional intensity to the background branch.

## How to fix

Gate the background branch on an explicit `severity !== undefined` and make it smaller or zero outside the swath if "unhit" should mean unhurt; add a seeded two-field counterfactual asserting different `hailDamagePct` and different harvested bushels when an event is armed.
