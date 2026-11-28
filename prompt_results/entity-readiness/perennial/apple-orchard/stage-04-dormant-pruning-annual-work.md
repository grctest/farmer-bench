# Stage 4 — Dormant pruning and annual work — Apple orchard block

Verdict: **Partially functional**. Entity: `apple`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Window | `pruneBlock` (`engine/perennial-blocks.ts:296-335`) enforces `inWindow(day, 350–70 (wrap))` using the wrap-around helper (`:210-213`). | source-verified |
| Once per year | `lastPruneYearIndex === clock.yearIndex` returns `PRECONDITION_FAILED` (`:312-314`). | source-verified |
| Cost | `acres × pruneCostCentsPerAcre` rounded to ≥1, posted through `applyBlockWork` as `labor`/`cash`. | source-verified |
| Effect | An unpruned block multiplies `perennialBlockFactor` by 0.85 at settlement (`:724`), not merely a notice. | source-verified |
| Alerts | `perennialBlockAlerts` emits `perennial:prune:{fieldId}` with the expected window, `late > 30` severity and `prune_perennial_block` next tool (`:848-862`). | source-verified |
| Capacity gate | 2 owner hours charged only with the `wellbeing` seam (P-04). | source-verified |

## Findings touching this stage

- **P-04 (Medium, open)** — Owner-hour gate is a no-op without the `wellbeing` seam. Fix: Use a default owner-hour budget from `OWNER_OPERATOR_BANDS` when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`apple`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
