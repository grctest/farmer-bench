# Stage 2 — Establishment and block creation — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `establish_perennial_block` (`tools/registry/perennial-blocks.ts:137-237`), field_work / M-A-E, closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`. | source-verified |
| Guards | `establishBlock` (`engine/perennial-blocks.ts:216-294`): `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `FIELD_OCCUPIED` (`:233-242`), `INSUFFICIENT_FUNDS`. | source-verified |
| Mutation | `perennialBlock` with `establishedYearIndex`, `establishedDay`, `cropLoadPct = 70`, empty history; structure `PERENNIAL-<fieldId>` condition 100, resale `perennialBlockValueCents` (`:250-279`). | source-verified |
| Ledger | One `equipment` debit / `cash` credit (`:259-271`); failures return before posting. | source-verified |
| Capacity gate | 4 owner hours only with `wellbeing` seam; absence disclosed (P-04 fixed). | source-verified |
| Alias | `crop_id` consumed at `tools/registry/perennial-blocks.ts:203` (P-03 fixed). | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`; `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **establishment block creation**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (P-07 (Multi-year bearing gate forbids an in-year grape sale) CH-06/P-08 (NAV carries a stand-basis value while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
