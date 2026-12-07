# Stage 3 - Intake

`store_grain` and `manage_storage action=move` into capacity, with unit and
duplicate-move semantics.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `store_grain` (`src/farmbench/tools/registry/storage.ts:1869`), `manage_storage` move action. |
| Reachable | pass | Needs a harvest lot and a structure with capacity. |
| Executed | pass | `transferGrainLot` (`src/farmbench/engine/storage-logistics.ts:912`) moves the lot. |
| Effective | pass | Capacity is checked in root cwt at the tool layer (`storage.ts:458-459`, `:2409`). |
| Observable/recoverable | pass | `CAPACITY_EXCEEDED` style refusal with enabling tool (`storage.ts:829`, `:942`). |
| Settled/durable | pass | `storageStructureId` persists; stale co-storage stamps dropped (`storage-logistics.ts:940-957`). |
| Repeatable/economical | pass | Idempotent when already in the target (`:922-924`). |

## Trace

- Public tool/action and schema: `store_grain {lotId, structureId}`; `manage_storage {action: 'move', lotId, toStructureId}`.
- Registration/availability: provider-visible.
- Handler: storage intakes in `src/farmbench/tools/registry/storage.ts`.
- Engine mutation: lot `storageStructureId`.
- Scheduler/Night caller: Night shrink and wet-holding read the new location.
- Persisted state/invariants: capacity, lot identity.
- Observation/alert: storage status.
- Ledger/NAV: move is free; store may post handling.
- Source symbol: `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (`:754`), `#binMixingDecision` (`:1158`), `#rootQuantityCwt` (`:142`).
- Evidence class: source-verified.

## Notes

The engine `transferGrainLot` compares raw quantities across units
(`:925-934`), but the public tool pre-checks capacity in cwt
(`storage.ts:458-459`), so the mixed-unit comparison is not reachable through
the audited surface (F-42-3, Low).
