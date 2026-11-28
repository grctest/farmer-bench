# Stage 3 — Training system and crop load — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Systems | `TRAINING_SYSTEMS` = open_center/vertical_shoot/pergola/spur_pruned; `TRAINING_SYSTEM_FACTORS` = 1/1, 1.08/1.05, 1.15/1.18, 0.96/0.92 yield/cost (`engine/perennial-blocks.ts:139-157`). | source-verified |
| Both effects | Cost factor feeds `perennialBlockValueCents` (`:184-197`); yield factor feeds `harvestBlock` (`:490-492`). | source-verified |
| Thin gate | `thinFruit` (`:337-381`) requires finite 0–100 `cropLoadPct`, the 110–170 window and `lastThinYearIndex !== yearIndex`; over-target load is rounded and still receives the overload penalty (`:725-728`), so a caller cannot bypass it. | source-verified |
| Schema alias | `crop_id` in the establish schema is ignored by the handler (P-03). | source-verified |
| Settlement | Paid thinning posts one `labor` debit via `applyBlockWork` (`:383-417`). | source-verified |

## Findings touching this stage

- **P-03 (Medium, open)** — Declared `establish_perennial_block` schema admits `crop_id` but the handler ignores it. Fix: Add `'crop_id'` to the `stringArgAny` list at `tools/registry/perennial-blocks.ts:183`, or remove it from the declared schema at `:135,161-163`.
- **P-04 (Medium, open)** — Owner-hour gate is a no-op without the `wellbeing` seam. Fix: Use a default owner-hour budget from `OWNER_OPERATOR_BANDS` when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
