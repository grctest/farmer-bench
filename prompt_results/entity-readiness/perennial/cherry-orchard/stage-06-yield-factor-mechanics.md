# Stage 6: Yield factor mechanics — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| base + age term | `perennial-blocks.ts#perennialBlockFactor:722-723` | source-verified | PASS |
| unpruned ×0.85 / overload cap 0.25 | `perennial-blocks.ts:724-728` | source-verified | PASS |
| biennial ×(1−0.1) on non-advisory history | `perennial-blocks.ts:729-735` | source-verified | PASS |
| noise + clamp [0.6,1.2] + round 1e-3 | `perennial-blocks.ts:736-744` | source-verified | PASS |
| bounded persisted score | `perennial-blocks.ts#recordBlockYield:453` | source-verified | PASS — resolved |

**Trace/analysis:** every term is consumed in the function `harvestBlock:489` calls; advisory observations filtered by `entry.advisory !== true` (`:729`). `perennialQualityFactorForField:799-806` exposes the same factor to field status. Seed noise uses `uniform(seed,'agronomy.yield_noise',clock.day,phase,0)`. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **yield factor mechanics**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
