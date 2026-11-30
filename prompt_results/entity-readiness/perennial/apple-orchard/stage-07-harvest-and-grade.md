# Stage 7 — Harvest and grade — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gates | `ALREADY_HARVESTED` checks non-advisory history (`engine/perennial-blocks.ts:478-484`); `DUPLICATE_LOT` blocks a second `FRUIT-<fieldId>-<year>` (`:485-488`); age gate at `:476-477`. | source-verified |
| Grade | quality ≥0.85 → US No. 1 (×1), ≥0.7 → US No. 2 (×0.85), else sample (×0.65) (`:502-509`). | source-verified |
| Lot | Mints `FRUIT-<fieldId>-<year>` with `productId=apple`, state-derived quantity/value; provisional tag only for strawberry (`:514-527`). | source-verified |
| History | `recordBlockYield` clamps stored score to ≤1 (`:453`) — P-02 fixed; no invariant breach at later ages. | source-verified |
| No double harvest | Second same-year call returns `ALREADY_HARVESTED` with no second lot. | source-verified |

Findings: P-07 (no in-year sale; disclosure). Anchors: `perennial-blocks.ts#harvestBlock`, `#perennialBlockFactor`, `#recordBlockYield`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **harvest and grade**, the current source is partially functional: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The open item on this stage is P-07 (Multi-year bearing gate forbids an in-year apple sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale). No runtime provider or full test suite was run.
