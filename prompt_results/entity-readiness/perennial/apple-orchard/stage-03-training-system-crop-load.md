# Stage 3 — Training system and crop load — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Systems | `TRAINING_SYSTEMS` open_center/vertical_shoot/pergola/spur_pruned; `TRAINING_SYSTEM_FACTORS` 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 (`engine/perennial-blocks.ts:139-157`). | source-verified |
| Both effects | Cost factor in `perennialBlockValueCents` (`:184-197`); yield factor in `harvestBlock` (`:490-492`). | source-verified |
| Thin gate | `thinFruit` (`:337-381`) requires finite 0–100 `cropLoadPct`, window 100–160, `lastThinYearIndex !== yearIndex`; overload penalty applied at harvest (`:725-728`), so no caller bypass. | source-verified |
| Settlement | One `labor` debit via `applyBlockWork` (`:383-417`). | source-verified |
| Recovery | Out-of-range score/window returns `VALIDATION_ERROR`/`PRECONDITION_FAILED` unchanged. | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#TRAINING_SYSTEM_FACTORS`, `#thinFruit`, `#applyBlockWork`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **training system crop load**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
