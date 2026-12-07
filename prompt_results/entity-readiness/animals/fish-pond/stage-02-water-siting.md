# Stage 2 - Pond siting and water

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Water demand | `POND_WATER_L_PER_ACRE_DAY = 2_000`, published in the pond readout (`waterLPerAcreToday`, `waterLToday = acres * rate`) | source-verified |
| Water shortfall | candidate water availability feeds pond health/mortality in the aquaculture Night pass | source-verified (field exists; exact mortality term not line-verified) |
| Siting visibility | `aquacultureForField` in `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField` returns a pre-build siting preview with water demand | source-verified |
| No caller bypass | demand is computed, never read from a caller argument | source-verified |

## Findings

- FP-F02 (Low): the exact survival/mortality response to a water shortfall was not line-verified this session; the demand and preview are.
