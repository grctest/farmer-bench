# Findings and fixes

Ranked Critical / High / Medium / Low. Every finding cites a file/symbol pair with its live-caller chain. No dispatcher probe is authorized; evidence is source-verified.

## F1 — Low — `get_subscriptions.noiseMultiplier` is the combined catalog figure, not the per-source fidelity advice uses

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:568-572` publishing `subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:158-169`); per-source values at `info-economy.ts:573-583` from `adviceSubscriptionMultiplier` (`info-subscriptions.ts:252-287`).
- Why: An agent reading the headline `noiseMultiplier` may assume every source gets that much fidelity. In reality a source is only helped when its id is covered, and the per-source map is the authority. The field is labelled "combined catalog multiplier (not per-source)" but sits next to the active-subscription list.
- Exact fix: rename the field to `combinedCatalogNoiseMultiplier` (or drop it) and promote `sourceNoiseMultipliers` as the primary readout, adding `coveredSourceIds` per entry.
- Positive regression scenario: subscribing to `weather_premium` leaves `market_analyst` at 1 in `sourceNoiseMultipliers` while only `paid_weather_service` drops.
- Negative regression scenario: with no subscription every per-source multiplier is 1.
- Re-verified: `noiseMultiplier` is still the all-active-subscription product (`info-economy.ts:568-572`, `info-subscriptions.ts:158-169`) beside the per-source map (`info-economy.ts:573-583`, `info-subscriptions.ts:252-287`) (source-verified).

## F2 — Low — `weather_premium` changes forecast detail, not forecast noise, in the free weather tool

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts:543-598` (`hasActiveSubscription` → `bandDetail`/coarsening); the subscription's `noiseMultiplier` reaches advice through `adviceSubscriptionMultiplier` (`info-advice.ts:549-554`) and scouting through `scoutingSubscriptionMultiplier` (`info-subscriptions.ts:207-222`), but not the weather forecast.
- Why: The paid weather feed is advertised as reducing observation noise, but in `get_weather_forecast` it only changes how the same interval is displayed (premium vs coarsened). An agent could pay and see no change to the underlying forecast uncertainty in that tool.
- Exact fix: apply the subscription noise factor to the forecast intervals in `get_weather_forecast` as well (reuse `adviceSubscriptionMultiplier`/`subscriptionNoiseMultiplier` with the weather kind), or state in the tool response that the premium buys display detail here and noise reduction only in `get_advice`.
- Positive regression scenario: with `weather_premium` active, the returned interval widths are strictly narrower than without it at the same seed/day.
- Negative regression scenario: without the subscription the forecast is unchanged and still returned with a coarse band.
- **Corrected:** the original said the subscription `noiseMultiplier` "only reaches `get_advice`"; it also reaches `scout_field_visit` noise through `scoutingSubscriptionMultiplier` (`info-subscriptions.ts:207-222`). The weather-forecast gap itself is unchanged.
- Re-verified: `get_weather_forecast` still applies only `weatherSensorMultiplier` to the intervals (`observe.ts:536-568`) and uses `weather_premium` solely to choose `bandDetail: 'premium' | 'coarse'` (`:543-547, :580, :587-598`) (source-verified).
- Fix note: if the first option is taken, stack the subscription factor after `weatherSensorMultiplier` and clamp the product once (the sensor helper already tightens intervals); otherwise the same interval is tightened twice.

## F3 — Low — `buildObservation` lists subscriptions but does not name `subscribe` as the enabling tool

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe.ts:3043-3049` (`availableSubscriptions`) and `:3073` (`enablingTool: 'get_advice'`).
- Why: The status view advertises offers without pointing at the tool that buys them; only `get_info_value` (`src/farmbench/tools/registry/info-value.ts:164-170`) and the renewal branch of `get_advice` name `subscribe`.
- Exact fix: include `enablingTool: 'subscribe'` beside `availableSubscriptions` (or per offer), mirroring the sensor pricing readout.
- Positive regression scenario: `get_observation` includes a `subscribe` pointer whenever an unowned offer is listed.
- Negative regression scenario: when every offer is active the pointer is omitted.
- Re-verified: `availableSubscriptions` is still listed without an enabling tool (`engine/observe.ts:3043-3049`) and the only `enablingTool` in that block is `'get_advice'` (`:3073`); `get_info_value` still prices each offer with `enablingTool: 'subscribe'` (`info-value.ts:164-170`) (source-verified).

## Enhancement pass summary

| ID | Severity | Disposition |
|---|---|---|
| F1 | Low | Confirmed |
| F2 | Low | Corrected (scope of where the multiplier reaches); fix note added |
| F3 | Low | Confirmed |

Counts: confirmed 2, corrected 1, invalidated 0, new 0. All source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | Low | BY-DESIGN `src/farmbench/tools/registry/info-economy.ts:568-583` | The combined `noiseMultiplier` is published beside the per-source map with an explicit `noiseMultiplierNote: 'combined catalog multiplier (not per-source)'` (`info-economy.ts:568-583`); the combined product itself is `subscriptionNoiseMultiplier` (`src/farmbench/engine/info-subscriptions.ts:158-169`). |
| F2 | Low | OPEN | `get_weather_forecast` still applies only `weatherSensorMultiplier` to the intervals (`src/farmbench/tools/registry/observe.ts:536-568`) and uses `weather_premium` only for `bandDetail` (`:543-547, :580, :587-598`), despite the catalog's 0.6 noise multiplier for that subscription (`src/farmbench/engine/info-subscriptions.ts:47-58`). |
| F3 | Low | OPEN | `availableSubscriptions` is still listed without an enabling tool (`src/farmbench/engine/observe.ts:3043-3049`); the block's only `enablingTool` is `'get_advice'` (`:3073`), while `get_info_value` already prices offers with `enablingTool: 'subscribe'` (`src/farmbench/tools/registry/info-value.ts:164-170`). |
<!-- closure-pass:end -->
