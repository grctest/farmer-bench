# Stage 4 — Vernalization

**Verdict: Wired and observable for one crop, but a continuous proxy multiplier, not a discrete stem-extension gate.** Cumulative chilling hours are now persisted and credited at Night, an improvement over the prior elapsed-days-only proxy.

## Design intent

`lat.md/crops.md#Crop development` says thermal advance is gated by vernalization; `lat.md/crops.md#Yield and harvest` expects catalog requirements to reach settlement; root `README.md` warns crop quality/yield factors remain partial.

## Traced caller chain

`agronomy.ts:1494-1501` credits `vernalizationHoursDelta = 24 × (soil.temperatureC < 7 ? 1 : 0.15)` each Night for `vernalizationIncluded` stands → `phenology.ts#advanceCropStandTick:605-611` (persists `stand.vernalizationHours`) → `agronomy.ts#quarterlyCropGdd:706-724` supplies `chillingHours: stand.vernalizationHours ?? chillingHoursSincePlanting(...)` to `effectiveGddForDay` (`phenology.ts:988-1015`) → `vernalizationProgress:912-925`. Observation: `tools/registry/observability.ts:890-928` publishes `vernalizationProgress`/`vernalizationSatisfied`.

## What works (source-verified)

- Chill is irreversible: the Night delta is added only at `phase === 'night'` (`phenology.ts:605-611`), and a warm spring night cannot de-gate the stand.
- `quarterlyCropGdd` prefers the persisted cumulative counter and uses `chillingHoursSincePlanting` (`agronomy.ts:658-680`) only as a fallback for older callers.
- `get_field_status` publishes progress and a satisfied boolean plus a diagnosis string (`observability.ts:912-927`), so an agent can see a stalled stand.
- The catalog `vernalization_included` flag reaches stand creation (source-confirmed in `crop-completion.ts#applyPlantCompletion` and `crop-zones.ts:503`).

## What is broken / missing for an AI agent (source-verified)

- `effectiveGddForDay` multiplies thermal GDD by `vernalizationProgress` continuously (`:996-1014`): a stand with 300/600 chill hours accrues half thermal time. `stageForGdd` (`:433-447`) has no `vernalized` flag, so there is no discrete stem-extension gate.
- `WINTER_WHEAT_CHILLING_HOURS = 600` is hardcoded (`agronomy.ts:179`) and `get_field_status` scores *every* vernalizing crop against that same constant (`observability.ts:893-917`), even if a catalog requirement differs.
- `chillingHoursSincePlanting` is still `elapsedDays × 24 × (soilTemp < 7 ? 1 : 0.15)` (`agronomy.ts:677-679`): a whole-day approximation from the *current* soil temperature, not an integrated nightly history.
- `vernalizationSatisfied` (`phenology.ts:934-941`) is published but never consulted by the GDD gate (source scan: only `observability.ts:893`).

## How to fix

Add `requiredChillingHours` to the crop catalog and `CropStand`; drive the gate from that field rather than the winter-wheat constant. Gate `vegetative → flowering` on a persisted `vernalized: boolean` in `advanceCropStandTick`, while keeping the bounded continuous multiplier for ungated crops. Publish `vernalizationFraction`/`vernalized` into `FieldObservation` (`observe.ts:702-824`) so `get_field_status` is not the only reader. Remove the elapsed-days fallback once all callers persist `vernalizationHours`.
