# Stage 2: Establishment and block creation — `cherry`

Verdict: **Fully functional (source-verified)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Claim | Exact source symbol | Evidence | Result |
|---|---|---|---|
| empty-field/cash/product guards | `perennial-blocks.ts#establishBlock:216-246` | source-verified | PASS |
| block fields stamped | `perennial-blocks.ts:250-257` | source-verified | PASS |
| single equipment/cash posting | `perennial-blocks.ts:259-271`, `ledger.ts#postLedgerEntry` | source-verified | PASS |
| structure at condition 100 | `perennial-blocks.ts:272-279` | source-verified | PASS |
| rollback on guard failure | `perennial-blocks.ts:223-246` (return before write) | source-verified | PASS |

**Trace:** same nine-tool surface as stage 1; establishment calls `establishBlock` from the registry handler with owner-hour gate (`tools/registry/perennial-blocks.ts:42-87`, absence disclosed via `ownerHourGateDisclosure:89-107`). Failure paths return before any field/ledger/structure/cash write. Night wear writes structure condition (`finance/household-night.ts:25-33`) and `computeNav` (`scoring.ts:757`) consumes it. No runtime probe; no CH finding specific to this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **establishment block creation**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (CH-01 (Five-year bearing gate makes in-year cherry income impossible) CH-06 (NAV carries full basis while removal credits depreciated resale)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
