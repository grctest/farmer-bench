# Stage 7 — Harvest and grade — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gates | `ALREADY_HARVESTED` checks non-advisory history (`engine/perennial-blocks.ts:478-484`); `DUPLICATE_LOT` blocks second lot (`:485-488`); age gate `:476-477`. | source-verified |
| Grade | quality ≥0.85 → US No. 1 (×1), ≥0.7 → US No. 2 (×0.85), else sample (×0.65) (`:502-509`). | source-verified |
| Lot | Mints `FRUIT-<fieldId>-<year>` with `productId=grape`, state-derived quantity/value; provisional tag only strawberry (`:514-527`). | source-verified |
| History | `recordBlockYield` clamps stored score ≤1 (`:453`) — P-02 fixed. | source-verified |
| No double harvest | Second same-year call returns `ALREADY_HARVESTED`, no second lot. | source-verified |

Findings: P-07 (no in-year sale; disclosure). Anchors: `perennial-blocks.ts#harvestBlock`, `#perennialBlockFactor`, `#recordBlockYield`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.
