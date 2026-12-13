# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` (`:218-241`): mud ×2.5, frozen ×1.6, forced ×1.5; terrain fuel 15%/5%/10%. |
| Cold-season wear | `machinery-system.ts:453-456`: `freezing ? 4 : 0.5`. |
| Grounding / rate | `#machineGrounded` (`:758-760`), `#machineWorkRateFactor` (`:427-434`). |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`:464-474`); order-time gate `registry-work-orders.ts:655-669`; frozen pause `machinery-system.ts:282-322`. |
| Cutting weather | Moisture at cut from humidity (`forage.ts:530-536`), nightly curing from temperature/humidity/rain (`forage.ts#advanceCuring`, `:569-598`), rain quality −6 per hit. |
| Forecast | `src/farmbench/engine/weather.ts#forecastWeather` and `#forecastWeatherWithConfidence`; observation publishes the band. |
| Stand/stage readout | `get_field_status` stand stage, GDD and forage fields. |
| Persisted state | `field.soil`, `field.cropStand`, forage windrow `moisturePct/qualityPct/rainHits`. |
| Ledger / NAV | Wear lowers condition/resale; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best is a trafficable, dry stand cut at day 0 of the window with a dry forecast: the bale earns the 1.08 premium and the windrow cures without a rain hit. Worst is saturated/frozen ground (double/×1.6 wear, possible pause), a wet stand (higher moisture, slower curing), and rain on the windrow (quality −6 per hit, moisture +9, and a 0.85 price haircut at baling). Trafficability, stand stage and the forecast band are all reachable before commitment.

## Gaps

The brief's cold-season `wearFactor 2` differs from the source value 4
(**COLD-WEAR-VALUE**, stage 7).
