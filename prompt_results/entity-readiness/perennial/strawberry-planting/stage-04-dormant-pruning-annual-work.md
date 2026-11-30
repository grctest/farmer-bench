# Stage 4: Dormant pruning and annual work — `strawberry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| dormancy window 340–60 | `perennial-blocks.ts#pruneBlock:309`, `#inWindow:211` | source-verified | PASS |
| once-per-year guard | `perennial-blocks.ts:312-314` | source-verified | PASS |
| paid via applyBlockWork | `perennial-blocks.ts:315-334`, `:383-417` | source-verified | PASS |
| unpruned penalty reaches harvest | `perennial-blocks.ts:724`, `:489` | source-verified | PASS |

**Trace:** `pruneBlock` charges `round(acres × 12,000¢)` through `applyBlockWork` with one labor/cash posting; the 0.85 multiplier is consumed by `harvestBlock:489`. `perennialBlockAlerts:848-862` emits the prune alert. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **dormant pruning annual work**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
