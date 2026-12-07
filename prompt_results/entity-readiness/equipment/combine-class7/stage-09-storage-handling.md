# Stage 9 - Interaction with storage/handling

## Stage question

Does `unload_grain` move bushels to a truck or bin, does `storageCapacityAvailable` gate a full bin, do `safeStorageMoisture` and wet-holding clocks start at harvest, and is `hire_contractor` a genuine custom-combine fallback; and can grain never appear from a combine job that never ran?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `unload_grain`, `haul_load`, `store_grain`, contractor tools registered. |
| Reachable | Pass | source-verified | Opening grain bin (1,000 bu) is a bushel structure. |
| Executed | Pass | source-verified | Unload binds onboard lots to the bin; haul settles at the elevator. |
| Effective | Pass | source-verified | Bin occupancy rises; wet-holding clock and safe-moisture apply. |
| Observable & recoverable | Pass | source-verified | `TANK_CAPACITY`, `GRAIN_TANK_EMPTY`, `NO_GRAIN_TO_UNLOAD` are specific. |
| Settled & durable | **Partial** | source-verified | Grain tank is not reconciled when a lot leaves by another path. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic receipt lot id. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Unload binds onboard lots to a bin | `src/farmbench/tools/registry/machinery-logistics.ts:681-725` | source-verified | Wired |
| Bin capacity gate | `machinery-logistics.ts:662-680`; `src/farmbench/engine/storage-logistics.ts:754` | source-verified | Wired |
| Tank fills at harvest | `src/farmbench/engine/crop-completion-harvest.ts:1586` | source-verified | Wired |
| Tank decremented only by unload | `machinery-logistics.ts:722-725` (no other decrement found) | source-verified | Bug surface |
| Safe storage moisture | `src/farmbench/engine/drying.ts:93` (`safeStorageMoisture`), consumed `registry/storage.ts:1740` | source-verified | Wired |
| Wet-holding clock | `storage-logistics.ts:788` (`advanceWetHoldingClocks`) | source-verified | Wired |
| Contractor fallback | `contractorHireCents` (`src/farmbench/engine/equipment-acquisition.ts:115`) and custom-hire tools | source-verified | Wired |
| Grain only from a real harvest | `harvestToInventory` requires a completed order | source-verified | Wired |

## Full trace

- Public tool: `unload_grain` (`machinery-logistics.ts:592`), `haul_load`, `store_grain`, `hire_contractor`.
- Handler: unload validates the tank, destination structure and free capacity, then sets `storageStructureId` on the onboard lots and decrements the tank.
- Engine mutation: harvest increments `grainTankBu` (`crop-completion-harvest.ts:1586`); unload decrements it.
- Scheduler/Night: the capability verdict refuses harvest at a full tank (`scheduler/machine-capability.ts:316-329`) with `enablingTool: 'unload_grain'`.
- Observation: `GRAIN_TANK_UNLOADED`, `TANK_CAPACITY`.
- Ledger/NAV: unload does not change lot value, only its structure; sale mints cash.
- Invariants: `grainTankBu <= grainTankCapacityBu`.

## Source-verified specifics

- A combine job that never ran cannot mint grain because the lot is created only inside `applyHarvestCompletion`.

## Gaps

- **C7-F01 (Medium)**: if the harvest lot is sold or hauled before `unload_grain`, `grainTankBu` is never decremented, so the combine can be blocked as `GRAIN_TANK_FULL` for grain that no longer exists. Source shows only two writers of `grainTankBu` (harvest increment, unload decrement).
- `loadGrainHandlingCatalog` (`src/farmbench/catalog/grain-handling.ts`) resolves crop handling profiles, not receiving assets as the prompt phrases it; receiving is resolved from `state.structures` and the elevator path.
