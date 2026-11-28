# Stage 2 — Establishment and block creation — Grape vineyard block

Verdict: **Partially functional**. Entity: `grape`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `establish_perennial_block` (`tools/registry/perennial-blocks.ts:117-217`) domain `field_work`, phase `M/A/E`, closed declared schema with fieldId/field_id, cropId/crop/crop_id and trainingSystem/training_system alternatives. | source-verified |
| Guards | `establishBlock` (`engine/perennial-blocks.ts:215-294`) requires a known field, valid crop/training system, no existing block (`PRECONDITION_FAILED`) and an unoccupied field (`FIELD_OCCUPIED` for cropStand/enterpriseUse/energyUse); cash ≥ `perennialBlockValueCents`. | source-verified |
| Mutation | Writes `perennialBlock` with `establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct`, empty `yieldHistory`; adds structure `PERENNIAL-<fieldId>` at condition 100 with resale = `perennialBlockValueCents`. | source-verified |
| Ledger | One `equipment` debit and `cash` credit through `postLedgerEntry` (`:259-271`); failure paths return before posting. | source-verified |
| Capacity gate | `perennialCapacityGate` charges 4 owner hours only when the `wellbeing` seam exists (M-04). | source-verified |
| Verification note | The prior 'non-empty field accepted' premise is resolved: `FIELD_OCCUPIED` was added in `fb42f5d2` (2026-11-27) and is present in current source. | source-verified |

## Findings touching this stage

- **P-03 (Medium, open)** — Declared `establish_perennial_block` schema admits `crop_id` but the handler ignores it. Fix: Add `'crop_id'` to the `stringArgAny` list at `tools/registry/perennial-blocks.ts:183`, or remove it from the declared schema at `:135,161-163`.
- **P-04 (Medium, open)** — Owner-hour gate is a no-op without the `wellbeing` seam. Fix: Use a default owner-hour budget from `OWNER_OPERATOR_BANDS` when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.

## Source anchors

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (`grape`)
- `src/farmbench/engine/perennial-blocks.ts#establishBlock` / `#pruneBlock` / `#thinFruit` / `#harvestBlock` / `#perennialBlockFactor` / `#sellPerennialFruitLot` / `#removeBlock` / `#perennialBlockAlerts`
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`
- `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.
