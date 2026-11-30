# Stage 3: Training system and crop load — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| training systems and factors | `perennial-blocks.ts:139-157` | source-verified | PASS |
| factors reach cost and yield | `perennial-blocks.ts:184-197`, `:490-492` | source-verified | PASS |
| load finite 0–100, window 90–150, once/year | `perennial-blocks.ts#thinFruit:351-359` | source-verified | PASS |
| overload penalty live | `perennial-blocks.ts:725-728` | source-verified | PASS |

**Trace:** the same honest care mechanics apply to the provisional band — cost factor enters establishment price, yield factor enters harvest quantity; `thinFruit` rejects non-finite/out-of-range loads, enforces `lastThinYearIndex`, and `applyBlockWork:383-417` posts one labor/cash entry. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **training system crop load**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
