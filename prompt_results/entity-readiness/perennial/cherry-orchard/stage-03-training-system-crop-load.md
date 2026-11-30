# Stage 3: Training system and crop load — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| four training systems published | `perennial-blocks.ts#TRAINING_SYSTEMS:139-144` | source-verified | PASS |
| yield/cost factors consumed | `perennial-blocks.ts#TRAINING_SYSTEM_FACTORS:147-157`, `#harvestBlock:490-492` | source-verified | PASS |
| finite 0–100 crop load, window 105–165, once/year | `perennial-blocks.ts#thinFruit:351-359` | source-verified | PASS |
| overload cannot bypass penalty | `perennial-blocks.ts#perennialBlockFactor:725-728` | source-verified | PASS |

**Trace:** cost factor enters `perennialBlockValueCents:184-197`, yield factor enters harvest quantity; `thinFruit` rejects non-finite/out-of-range loads and enforces `lastThinYearIndex`; `applyBlockWork:383-417` posts one labor/cash entry. All paid care is synchronous with owner-hour charging; no work order queued. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **training system crop load**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
