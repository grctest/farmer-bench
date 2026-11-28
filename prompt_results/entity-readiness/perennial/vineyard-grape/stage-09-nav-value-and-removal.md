# Stage 9 — NAV, value and removal — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Value | `perennialBlockValueCents = max(1, round(acres × 2,200,000 × costFactor))` (`engine/perennial-blocks.ts:184-197`). | source-verified |
| NAV | The `PERENNIAL-<fieldId>` structure is added at establishment (`condition: 100`, `resaleValueCents` = value) and contributes to `computeNav` (`scoring.ts:757`). It is **not** exempt from wear: `structuresWearNight` (`finance/household-night.ts:14-27`) decrements condition every 30 days through `applyStructureConditionWrite` (`machinery.ts:433-440`), which recomputes resale from the stamped basis, so NAV and salvage decline. The prompt's 'undepreciated' premise is stale. | source-verified |
| Removal | `removeBlock` (`:648-710`) deletes exactly that structure, credits `salvageValueCents = structure.resaleValueCents` once with `salvageBasis: 'structure-resale'`, and has no age term (P-06). | source-verified |
| Gate | 3 owner hours only when the `wellbeing` seam exists (P-04). | source-verified |

## Findings touching this stage

- **P-06 (Low, open)** — Prompt's 'age-based salvage' premise is stale. Fix: Update the audit prompt to cite the current structure-resale basis; no code change needed.
- **P-04 (Medium, open)** — Owner-hour gate is a no-op without the `wellbeing` seam. Fix: Use a default owner-hour budget from `OWNER_OPERATOR_BANDS` when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.
- **P-08 (Low, open)** — Prompt's 'undepreciated block NAV' premise is stale. Fix: Update the audit prompt and `lat.md/crops.md` to describe the wear-adjusted block NAV; no code change needed.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
