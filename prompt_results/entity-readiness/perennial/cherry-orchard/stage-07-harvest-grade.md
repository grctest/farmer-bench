# Stage 7: Harvest and grade — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| grade thresholds/factors | `perennial-blocks.ts#harvestBlock:502-512` | source-verified | PASS |
| lot id `FRUIT-<fieldId>-<year>` | `perennial-blocks.ts:485` | source-verified | PASS |
| age + already-harvested + duplicate-lot guards | `perennial-blocks.ts:476-488` | source-verified | PASS |
| history bounded to 4 | `perennial-blocks.ts#recordBlockYield:449-456`, `#MAX_BLOCK_YIELD_HISTORY:166` | source-verified | PASS |
| advisory score validated 0–1 | `tools/registry/perennial-blocks.ts:407-418`; engine clamp `:453` | source-verified | PASS — resolved |

**Trace/analysis:** grades ≥0.85 US No. 1 (×1), ≥0.7 US No. 2 (×0.85), else sample (×0.65); value from quality-adjusted quantity × 90¢/lb. Advisory records distinguished from real by `advisory === true` (`:435-443`), so they cannot consume the year's harvest. **CH-03** is a tool-boundary code-specificity issue, not a harvest defect.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **harvest grade**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
