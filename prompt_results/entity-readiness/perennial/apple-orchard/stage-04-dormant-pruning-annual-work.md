# Stage 4 — Dormant pruning and annual work — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Window | `pruneBlock` (`engine/perennial-blocks.ts:297-335`) uses `inWindow(day, 350, 70)` wrap (`:210-213`). | source-verified |
| Once per year | `lastPruneYearIndex === clock.yearIndex` → `PRECONDITION_FAILED` (`:312-314`). | source-verified |
| Cost | `acres × pruneCostCentsPerAcre` (24,000¢) via `applyBlockWork`; one `labor`/`cash` posting. | source-verified |
| Effect | Unpruned block ×0.85 at settlement (`:724`), not just a notice. | source-verified |
| Alerts | `perennial:prune:<fieldId>` with window, `late > 30 → high`, `prune_perennial_block` (`:848-862`). | source-verified |
| Capacity gate | 2 owner hours only with `wellbeing` seam; absence disclosed (P-04 fixed). | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#pruneBlock`, `#inWindow`, `#perennialBlockAlerts`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **dormant pruning annual work**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
