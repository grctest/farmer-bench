# Stage 4: Dormant pruning and annual work — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| dormancy window 355–65 enforced | `perennial-blocks.ts#pruneBlock:309`, `#inWindow:211` | source-verified | PASS |
| once-per-year guard | `perennial-blocks.ts:312-314` | source-verified | PASS |
| acres × 26,000¢ via applyBlockWork | `perennial-blocks.ts:315-334`, `#applyBlockWork:384` | source-verified | PASS |
| unpruned penalty reaches harvest | `perennial-blocks.ts#perennialBlockFactor:724`, `#harvestBlock:489` | source-verified | PASS — not notice-only |

**Trace:** `pruneBlock` stamps `lastPruneYearIndex`/`lastPruneDay` and posts one labor/cash entry; the 0.85 multiplier is computed in `perennialBlockFactor` and consumed by `harvestBlock` for quantity and grade, not just an alert. `perennialBlockAlerts:848-862` emits the prune alert. No runtime probe; no stage-specific finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **dormant pruning annual work**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
