# Stage 6: Yield factor mechanics — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| base/age/prune/overload terms | `perennial-blocks.ts:722-728` | source-verified | PASS |
| biennial ×(1−0.05) on non-advisory history | `perennial-blocks.ts:729-735` | source-verified | PASS |
| noise + clamp [0.6,1.2] + round | `perennial-blocks.ts:736-744` | source-verified | PASS |
| bounded persisted score | `perennial-blocks.ts#recordBlockYield:453` | source-verified | PASS — resolved |

**Trace/analysis:** with `biennialStrength = 0.05`, the biennial term needs at least two non-advisory records (`:729-735`), which a single 365-day run cannot supply; first-year harvest carries only age/care/load/noise terms. The same factor drives the provisional lot value and field-status readout via `perennialQualityFactorForField:799-806`. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **yield factor mechanics**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage). No runtime provider or full test suite was run.
