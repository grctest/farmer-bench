# Stage 5 — Rainfed-only isolation

**Verdict: No irrigation rescue is required by the persona, and none silently applies — but the drought effect lacks an arming lever, and the `irrigated` flag is inert.** The rainfed edge stands on its own because no water tool is invoked, not because the engine isolates it.

## Design intent

Scope guardrail: irrigation is deliberately excluded so the drought effect stays isolated; `lat.md/land-water#Irrigation hazards and frost` describes the excluded water tools.

## Traced caller chain

`agronomy.ts#createAgronomySystem.run` reads `state.water?.irrigationEvents` (`:1438-1442`) and passes `irrigated` to `etWaterQualityFactor` (`:142-168`); drought status comes from `isEventActive(state.events, 'drought', tick)` (`:792-796`) and the climate regime from `state.climate` (`weatherForRunDay`).

## What works (source-verified)

- The persona can simply never call `irrigate_field`; no automatic irrigation compensates the deficit. `irrigate_field` is gated by water rights (`lat.md/land-water#Water rights`), so exclusion is a genuine choice.
- `etWaterQualityFactor` takes the rainfed state into account through ETa from the soil flux and ETm from ET0; drought multiplies ETm and zeroes rain.
- Drought can also arise from a persisted `drought` regime (`weather.ts#applyClimateRegimeState`, solar ×1.15, precip ×0.35, temperature +Δ), which is independent of an armed event.

## What is broken / missing for an AI agent (source-verified / probed)

- `etWaterQualityFactor`'s `irrigated` parameter is unused (`agronomy.ts:143-168`): the engine cannot distinguish a rainfed deficit from an irrigated one in the Ky overlay, so "isolation" is not an enforced property.
- `[runtime-probed]` Seed `"1"` has no `drought` event and, with no persisted regime in the opening state, `weatherForRunDay` resolves `climateRegimeForYear`; the calibrated severe-drought band (`calibrated-weather.ts:306-311`) has no public arming tool. The persona therefore cannot choose a drought year.
- There is no tool or run-config switch to set an extreme pack for a single run; `enabledExtremePack` is persisted state (`weather.ts:123-128`).

## How to fix

Consume `irrigated` (e.g. zero the Ky deficit for an irrigated field that actually received water, or remove the parameter), expose a `get_drought_outlook`/`arm_drought_scenario` tool with the calibrated probability, and add a paired rainfed-vs-irrigated counterfactual that proves the drought effect is the difference.
