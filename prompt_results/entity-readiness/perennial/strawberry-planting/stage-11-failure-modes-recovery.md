# Stage 11: Failure modes and recovery — `strawberry`

Verdict: **Fully functional (source-verified rejection paths)**. Persona: seed 1001, `standard`, canonical opening, 365-day horizon + source-arithmetic second year; **runtime not re-probed**.

| Mode | Exact source symbol | Evidence | Result |
|---|---|---|---|
| non-empty field / cash | `perennial-blocks.ts:233-246` | source-verified | specific codes |
| out-of-window / repeated care | `perennial-blocks.ts:309-314`, `:354-359` | source-verified | `PRECONDITION_FAILED` |
| duplicate lot and grade | `perennial-blocks.ts:476-509` | source-verified | `NOT_BEARING`/`ALREADY_HARVESTED`/grade |
| lien-blocked sale | `perennial-blocks.ts:586-589` | source-verified | `SALE_REQUIRES_LIEN_RELEASE` |
| no mint on failure | guard-before-write pattern | source-verified | PASS |

**Trace/analysis:** every rejection returns before mutation; a low grade is a priced outcome rather than a rejection. An in-year strawberry run can exercise every guard inside 365 days, but no runtime probe was authorized — all results are source-derived. One recovery-code exception: ST-03 remaps `DUPLICATE_LOT` at the tool boundary. No failed action mints cash or a lot.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure modes recovery**, the current source is fully functional at the source-wiring level: `engine/perennial-blocks.ts#createBlock/#harvestBlock/#removeBlock/#perennialBlockView`, `engine/crop-valuation.ts#perennialStandValueCents` -> `engine/scoring.ts#computeNav`, `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS/#stageForStandGdd`, `engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `engine/water-operations.ts#frostHarvestGateForField`, `tools/registry/perennial-blocks.ts#get_perennial_profiles/#get_perennial_status`. The entity-level caveat (ST-01 (Provisional yield/price is a marker with no settlement haircut) CH-06 family (NAV stand basis does not match `removeBlock` salvage)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
