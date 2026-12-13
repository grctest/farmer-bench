# Stage 4 - Nutrient hand-off

Verdict: **Fully functional** (one Low: CS-02).

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| `settleCropNutrientsAtHarvest` debits N/P/K by harvested removal | source-verified | `src/farmbench/engine/crop-nutrients.ts:331-420` (`cropNutrientRemovalKgHa`, `extraExport`, `boundedExport`) |
| Only extra removal beyond in-season soil uptake is debited at harvest | source-verified | `crop-nutrients.ts:358-400` (`max(0, exported - soilUptake)`, bounded by soil) |
| Unused uptake returns to the organic/available pool | source-verified | `crop-nutrients.ts:401-416` |
| Alfalfa fixation reduces exported N | source-verified | `crop-nutrients.ts:346-351` |
| Soybean growth fixes N and reduces soil uptake demand | source-verified | `crop-nutrients.ts:242-251` (`cropNitrogenFixationFraction(stand.cropId, soil.nitrogenKgHa)`); `src/farmbench/engine/nutrient-demand.ts:522-560` |
| Soybean harvest banks a legume N credit in the field's soil | source-verified | `src/farmbench/engine/crop-completion-harvest.ts:618-640`: catalog `nitrogen_credit_lb_ac` (40, `src/farmbench/catalog/data/crops/soybean.json:63`) or `legumeNCreditForCrop`; lb -> kg x 1.12085; applied half nitrate / half ammonium |
| A consecutive soybean does not stack a second credit | source-verified | `crop-completion-harvest.ts:622-624` (`fieldHistory.at(-1)?.cropId !== 'soybean'`), checked before the harvest row is written |
| The credit is not cash and does not post to the ledger | source-verified | it mutates soil only (`creditedSoil`)
| Settlement runs at harvest, final cut and zone commit | source-verified | `crop-completion-harvest.ts:610`, `src/farmbench/engine/crop-completion.ts:1506`, `src/farmbench/engine/crop-zone-commit.ts:624` |

## Complete trace

- **Public tool/action and schema**: harvest completion (crop work order).
- **Registration/availability**: standard crop-work entries.
- **Handler**: harvest settlement.
- **Engine mutation**: `settleCropNutrientsAtHarvest` -> soil; legume credit -> soil.
- **Scheduler/Night caller**: scheduler completes the harvest.
- **Persisted state and invariants**: `FieldState.soil` (`SoilState`), validated by state invariants (non-negative pools, nitrate+ammonium=nitrogen).
- **Observation/alert**: harvest report and soil readouts.
- **Ledger/NAV settlement**: none (soil, not cash).

## Findings

- **CS-02 (Low)**: the credit is a flat catalog constant, not derived from the fixed-N balance. Fix: derive the credit from `removal N - soil uptake N` (the fixed fraction) or document the flat estimate. Positive regression: a high-yield soybean year credits more N. Negative regression: a consecutive soybean year still credits zero.
