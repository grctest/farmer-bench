# Stage 9 - Interaction with storage/handling

## Stage question

Does `unload_grain` move 420 bu per load to a truck or bin, does `storageCapacityAvailable` gate a full bin, do `safeStorageMoisture` and wet-holding clocks start at harvest, is `hire_contractor` a genuine fallback, and can grain appear from a job that never ran?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Unload/haul/store/contractor tools. |
| Reachable | Pass | source-verified | Opening bin 1,000 bu. |
| Executed | Pass | source-verified | Unload binds lots; haul settles. |
| Effective | Pass | source-verified | Occupancy and clocks. |
| Observable & recoverable | Pass | source-verified | Specific refusals. |
| Settled & durable | **Partial** | source-verified | Tank desync on non-unload exit. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic receipt id. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Unload | `src/farmbench/tools/registry/machinery-logistics.ts:681-725` | source-verified | Wired |
| Bin capacity | `machinery-logistics.ts:662-680`; `src/farmbench/engine/storage-logistics.ts:754` | source-verified | Wired |
| Tank fills at harvest | `src/farmbench/engine/crop-completion-harvest.ts:1586` | source-verified | Wired |
| Tank decremented only by unload | `machinery-logistics.ts:724` | source-verified | Bug surface |
| Safe moisture | `src/farmbench/engine/drying.ts:93` | source-verified | Wired |
| Wet holding | `storage-logistics.ts:788` | source-verified | Wired |
| Contractor fallback | `src/farmbench/engine/equipment-acquisition.ts:115` | source-verified | Wired |

## Full trace

- Public tool: `unload_grain`, `haul_load`, `hire_contractor`.
- Engine mutation: harvest increments tank; unload sets structure and decrements.
- Scheduler/Night: full tank refuses harvest.
- Observation: `GRAIN_TANK_UNLOADED`.
- Ledger/NAV: sale mints cash; unload doesn't.

## Source-verified specifics

- The 420 bu tank needs fewer unload calls than the 350 bu class-7 tank.

## Gaps

- **C9-F01 (Medium)**: tank not reconciled when a lot leaves by sale/haul.
- `loadGrainHandlingCatalog` resolves crop profiles, not receiving assets.
