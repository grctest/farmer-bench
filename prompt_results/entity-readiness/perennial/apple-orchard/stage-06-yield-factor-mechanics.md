# Stage 6 — Yield-factor mechanics — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Formula | `perennialBlockFactor` (`engine/perennial-blocks.ts:713-745`): base `0.25 + age/(4×1.5)`, unpruned ×0.85, overload `×(1−min(0.25,(load−65)×0.005))`, biennial ×(1−0.18) only when last > mean of non-advisory history, noise ×(0.97+noise×0.03), clamp [0.6,1.2], round 1e-3. | source-verified |
| Advisory isolation | `yieldHistory.filter(entry.advisory !== true)` (`:729`); duplicate advisory/real pairs distinguished (`:435-443`). | source-verified |
| Consumers | `harvestBlock:489` and `perennialQualityFactorForField` (`:799-806`) for pure blocks. | source-verified |
| Persistence | `recordBlockYield` stores `Math.min(1, round(score*100)/100)` with `slice(-4)` (`:449-456`) — the P-02 clamp is present. | source-verified |

Findings: none open (P-02 fixed). Anchors: `perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`, `#MAX_BLOCK_YIELD_HISTORY`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **yield factor mechanics**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
