# Stage 2 — Weather-driven mineralization

**Verdict: FUNCTIONAL — warm, wet days release N into the plant-available pool.**

- `src/farmbench/engine/soil.ts#dailyNitrogenMineralizationKgHa` (`:793-841`) returns `active × rate(0.005) × temperatureFactor(2^((T−20)/10), capped 2.5) × waterFactor`. Water factor is 0 below wilting point, linear to field capacity, then tapers to 0.5 at saturation; zero below 0 °C.
- It is called on the live daily path at `soil.ts:563-570` inside `updateSoilWithFlux`, and its result is applied to `activeOrganicNitrogenKgHa` (decrease), `ammoniumNitrogenKgHa` and `nitrogenKgHa` (increase) at `:594-601`. This is a real pool mutation, not advice.
- Observation publishes the instantaneous value as `nitrogenProcessFlux.mineralizationKgHa` (`observe-views.ts:1866-1876`), using the same helper with live soil temperature and water.
- **Caveat:** a second, independent mineralization credit exists in `src/farmbench/engine/crop-nutrients.ts:245-250` (`max(0, OM% − 3) × 0.125 kg/ha/day`) credited to demand but not to the pool; the two paths are not reconciled in one displayed budget.

Design intent: `lat.md/crops.md#Soil`; `lat.md/nutrient-herd-detail.md#Uptake shapes`.
