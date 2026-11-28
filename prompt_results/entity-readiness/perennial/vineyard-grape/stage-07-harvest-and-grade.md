# Stage 7 — Harvest and grade — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gate | Age gate and once-per-year guard (`ALREADY_HARVESTED` looks only at non-advisory history, `engine/perennial-blocks.ts:478-484`); `DUPLICATE_LOT` prevents a second `FRUIT-<fieldId>-<year>` lot (`:485-488`). | source-verified |
| Grade | quality ≥0.85 → US No. 1 (×1), ≥0.7 → US No. 2 (×0.85), else sample (×0.65) (`:502-509`). | source-verified |
| Lot | Mints `FRUIT-grape-<field>-<year>`-style lot with `productId=grape`, state-derived quantity and value; provisional tag only for strawberry (`:514-527`). | source-verified |
| History | `recordBlockYield` appends the quality factor; candidate P-02 arises when that factor exceeds 1 in later years. | source-verified |
| No double harvest | Two harvest calls in one year return `ALREADY_HARVESTED` with no second lot. | source-verified |

## Findings touching this stage

- **P-02 (High, open)** — Harvest quality factor can exceed the 1.0 invariant bound in later years. Fix: Clamp the persisted annual score to [0, 1] inside `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale in `invariants-extra.ts#assertCropAnimalCareState`.
- **P-07 (Economic / disclosure, open)** — No in-horizon monetization for `grape`. Fix: No code fix needed. Keep the disclosure in both read tools and in `lat.md/crops.md`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
