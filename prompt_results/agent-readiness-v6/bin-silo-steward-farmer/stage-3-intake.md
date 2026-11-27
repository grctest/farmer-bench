# Stage 3: Intake — bin/silo steward farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`store_grain` and `manage_storage action=move`; handling class, bushel/root units, capacity, transfer semantics, moisture-spread rejection, overflow recovery and duplicate moves.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `store_grain`, `manage_storage action=move` (`tools/registry/storage.ts`) | source-verified |
| Provider schema / fallback | `lotId`, `structureId`, `quantity`, `unit`, `action` keys registered | source-verified |
| Dispatcher validation | `rootQuantityCwt` converts root units; `storageCapacityAvailable` gates destination capacity | source-verified |
| Handler | `storage-logistics.ts#transferGrainLot` (515) called by the registry; `#binMixingDecision` (743) gates moisture spread | source-verified |
| Engine mutation | Lot quantity/structure assignment changes once per move; overflow returns a specific rejection | source-verified |
| Scheduler / Night caller | Night shrink reads the resulting structure assignment | source-verified |
| Persisted state / invariants | `assertBinEntryState` validates lot/structure ids and integer quantities | source-verified |
| Observation / alert | `get_storage_status` reports occupancy and capacity | source-verified |
| Ledger / NAV / scoring | Transfers do not post cash; grade/settlement later | source-verified |

## Positive path

A compatible lot moves into a structure with room and acceptable moisture spread; an overflow or wet-load mismatch is rejected without losing the lot.

## Negative / guard path

A moisture spread above the published decision threshold returns a specific code; re-issuing the same move is idempotent at the lot level.

## Exact source citations

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`
- `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#transferGrainLot`, `#binMixingDecision`, `#rootQuantityCwt`
- `src/farmbench/engine/bin-entry.ts#assertBinEntryState`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
