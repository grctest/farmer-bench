# Audit: The livestock-heat-load farmer

## Verdict

**Partially ready.** Heat bands, intake factors, shelter relief and fertility factors are all real and wired into the nightly herd tick and breeding tools. The prompt's suspected dead path (`tMaxC` never reaching conception) is **false** — it is passed on all three live paths. Remaining gaps are read-surface divergence (regime-blind `get_herd_status`), heat affecting gain/milk only through discipline multipliers while the tick's own `heatIntakeFactor` call only scales thermal health, and no live "cooling" asset beyond shelter/airflow seams.

- **Lens:** rising tMax and heat load cutting intake, gains, milk and fertility, mitigated by shade/cooling/shelter.
- **Method:** source-first. Root `README.md`, non-test `lat.md/` docs, then every cited symbol. **Runtime-probed: none** (`bun` unavailable); claims **source-verified**.
- **Scope:** heat mitigation only; cold-winter, newborn, breeding programmes and marketing excluded.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (divergent reads) |
| 2. Thermal band detection | [stage-2-thermal-band-detection.md](stage-2-thermal-band-detection.md) | Works |
| 3. Intake and ration response | [stage-3-intake-and-ration-response.md](stage-3-intake-and-ration-response.md) | Works (dual path) |
| 4. Shelter mitigation | [stage-4-shelter-mitigation.md](stage-4-shelter-mitigation.md) | Partial |
| 5. Fertility | [stage-5-fertility.md](stage-5-fertility.md) | Works |
| 6. Hazards | [stage-6-hazards.md](stage-6-hazards.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/livestock-systems#Nutrition and growth` and `#Welfare and husbandry`, `lat.md/nutrient-herd-detail#Body condition and hazards`, `lat.md/weather#Daily weather`, `lat.md/environmental-systems#Worker safety`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (:905), `#heatIntakeFactor` (:795-845), `#shelterThermalRelief` (:963), `#mitigateThermalLoad` (:861), `#heatFertilityFactor` (:768), `#conceptionProbability` (:467); `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (:182); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (:156); `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (:214).
- Tools: `manage_livestock` shelter/microclimate actions (`src/farmbench/tools/livestock/livestock.ts:85-90`), `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:112`).

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
