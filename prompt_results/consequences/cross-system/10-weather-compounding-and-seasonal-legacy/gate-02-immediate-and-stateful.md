# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- Persisted effects: field soil water/nutrients (`src/farmbench/engine/soil.ts#updateSoilWithFlux`), compaction and runoff (`src/farmbench/engine/state/field-state.ts#FieldState`), crop stand quality/GDD (`src/farmbench/engine/phenology.ts#dailyQualityProduct`), pest pressure (`src/farmbench/engine/pests.ts#advancePestPressure`), herd condition/reserves, structure condition (`src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`), tile/pipe repair records (`src/farmbench/engine/tile-drainage.ts#applyTileBlowout`, `src/farmbench/engine/water-rights.ts#BurstRepairRecord`), and event records (`startTick`/`expiresAtTick`).
- The first effect is a persisted state mutation, not a forecast text.
