# 1. Identity, catalog and acquisition.

## Scope

The barn is 2 000 sq_ft at condition 70 with 2 500 000c resale; the machine shed is 3 000 sq_ft at condition 70 with 2 000 000c resale. Verify `STRUCTURES` and `StructureState` resolve each as a distinct structure with persisted footprints, conditions and resale figures, that construction or acquisition debits cash and owner hours once, and that the two IDs are not aliases that collapse into one building.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Opening `barn` is 2 000 sq_ft, condition 70, 2 500 000c resale | `src/farmbench/engine/scenario.ts#STRUCTURES` (line 111, module-private const), seeded through `applyStructureConditionWrite` at `scenario.ts:779` | source-verified + in-process source evaluation | Passes. Stamped `fullResaleValueCents = 3 571 429` (2 500 000 × 100/70) |
| Opening `machine_shed` is 3 000 sq_ft, condition 70, 2 000 000c resale | same | source-verified + in-process source evaluation | Passes. Stamped `fullResaleValueCents = 2 857 143` |
| Two distinct persisted assets, not aliases | `src/farmbench/engine/state/storage-state.ts#StructureState` (`id`, `capacity`, `capacityUnit`, `condition`, `resaleValueCents`) | source-verified | Passes. Distinct ids `barn` / `machine_shed` |
| Structural invariants on the record | `src/farmbench/engine/state/invariants.ts#assertStructures` | source-verified | Passes (unique id, non-negative capacity, condition 0..100, non-negative resale) |
| Build path exists and is priced | `src/farmbench/tools/registry/structures.ts#build_structure` (line 453) → `src/farmbench/engine/infrastructure-assets.ts#buildFixedStructure` (line 943), spec `STRUCTURE_BUILD_SPECS` (barn 2 000 000c / 40 owner-hours / 2 500 000c full resale; shed 1 600 000c / 32 h / 2 000 000c) | source-verified | Passes for price and single debit (`postLedgerEntry` structures/cash once) |
| Duplicate-build guard | `build_structure` returns `DUPLICATE_STRUCTURE` when the id already exists; `buildFixedStructure` throws `RangeError` as a backstop | source-verified | Passes. A second barn/shed cannot be minted |
| Cash + owner hours debited once | `build_structure` charges `costCents + contractorWageCents` through the ledger and adds `ownerHoursApplied` to `extendedSystems.wellbeing.workedHoursToday` capped by `MAX_DAILY_WORKED_HOURS` | source-verified + in-process source evaluation | **Partial.** Cash debits once. Owner hours are clamped to the day and the remainder is *disclosed but never worked off* (`ownerHoursDeferred`), see F-BMS-06 |
| Tool visibility | `TOOL_REGISTRY` includes `structuresToolEntries` (`src/farmbench/tools/registry.ts:144`); provider schemas closed | source-verified | Passes. `build_structure`/`sell_structure` are `phase: 'M/A/E'`, domain `operations` / `machinery`, always admitted by `availableToolsForState` (no state predicate) |

## End-to-end trace

- **Exposed**: `build_structure` and `sell_structure` are registered exactly once via `structuresToolEntries`; both have hand-written closed input schemas (`structureKind` enum for build, `structureId`/`structure_id` for sale) and no placeholder/shadow duplicate.
- **Reachable**: `build_structure` is always present in `M/A/E`; cash is the only gate (`INSUFFICIENT_CASH` names `borrow_operating_line`).
- **Executed**: handler → `buildFixedStructure` → `postLedgerEntry` + `structures` append. Synchronous, one ledger posting per call.
- **Effective**: the persisted structures carry id, capacity, `capacityUnit: 'sq_ft'`, `condition: 100`, `resaleValueCents`, `fullResaleValueCents`, `costBasisCents = min(cost, fullResale)`.
- **Observable**: `get_structure_status` (`src/farmbench/tools/registry/infrastructure.ts:503`) re-reads `state.structures`; `build_structure` echoes `recordedSaleBasisCents`, `ownerHoursApplied`, `ownerHoursDeferred`.
- **Settled**: cash moves once; NAV re-reads the same record (`src/farmbench/engine/scoring.ts#structureNavBasisCents`).
- **Repeatable**: a sold structure may be rebuilt at the same id; a live one is refused with `DUPLICATE_STRUCTURE`.

## Notes

- `STRUCTURES` is **not exported** from `scenario.ts`; it is an opening-seed const only. That is acceptable (the prompt cites it as the opening seed) but the provider cannot read it.
- Valuation basis drift: the opening barn's full-condition basis is 3 571 429c, while `STRUCTURE_BUILD_SPECS.barn.fullResaleValueCents` is 2 500 000c at condition 100, and `buildFixedStructure` books the built resale at `min(cost, fullResale)` = 2 000 000c. Two identical 2 000 sq_ft barns therefore carry three different condition-100 values depending on how they were created (F-BMS-05).

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** (identity and acquisition pass; owner-hour deferral and basis drift noted)

