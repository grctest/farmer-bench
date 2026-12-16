# Stage 5 - Termination

Verdict: **Partially functional**.

Goal: terminating the cover (or a `till` pass) returns N credit and residue, with minimum age, water/erosion/compaction effects and a useful no-till refusal.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Terminate | `terminate_intercrop` -> `terminateIntercrop` (`src/farmbench/engine/intercropping.ts`, credit sites at `:450-462`) | source-verified |
| Min age | `INTERCROP_MIN_TERMINATION_AGE_DAYS` 30 | source-verified |
| N credit | published per-species catalog credit banked through `coverCropNitrogenCredit` (`src/farmbench/engine/soil.ts`) and `applyNutrients` (`:applyNutrients`) | source-verified |
| Residue | `residueKgHa` from current biomass (`field.forageKgHa * 0.6`) (`:462`) | source-verified |
| Grazing removal | `grazeCoverCrop` consumes standing forage into herd feed/manure and enforces `MIN_COVER_FORAGE_KG_HA` 800 residual; the later termination credit is still the flat catalog value, not scaled to remaining biomass | source-verified |
| No-till refusal | `tillageConflictReason` / `TILLAGE_FORBIDDEN_OPERATIONS` refuses a `till` pass on a no-till field | source-verified |
| Till termination | `applyFieldOperationCompletion` terminates covers through biomass N and residue return when till is allowed | source-verified |

## Gate Results

- Exposed/reachable/executed: pass.
- Effective: **partial** - graze-then-terminate banks the full N credit after the biomass was removed (F22-B).
- Observable: pass - status readout and refusal reasons.
- Settled/durable: pass - soil N and residue persist.
- Repeatable: pass - once per cover record.

Finding: F22-B (Medium).
