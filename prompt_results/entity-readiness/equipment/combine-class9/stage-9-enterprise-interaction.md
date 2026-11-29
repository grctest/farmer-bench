# Stage 9 — Interaction with storage/handling — Combine (class 9)

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `unload_grain` moves 420 bu loads to truck/bin | `catalog/grain-handling.ts#loadGrainHandlingCatalog`; `harvest.ts#harvestToInventory` | source-verified |
| `storageCapacityAvailable` gates full bin | `engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| `safeStorageMoisture`/wet-holding clock starts at harvest | `engine/drying.ts#safeStorageMoisture` | source-verified |
| `hire_contractor` custom-combine fallback | `tools/registry/machinery/hire-contractor.ts` | source-verified |

## Complete trace
- **Public tool/action:** `unload_grain`, `hire_contractor`, storage reads.
- **Registration/availability:** grain-handling catalog resolves receiving assets by ID.
- **Handler:** unload transfers lot into bin/truck; full bin refuses.
- **Engine mutation:** grain appears only from a bound, completed harvest.
- **Scheduler/Night:** wet-holding/drying clocks at tick.
- **Persisted state/invariants:** lot quality/capacity persist.
- **Observation/alert:** storage/moisture observable; rejection codes.
- **Ledger/NAV:** inventory valued from persisted lots.
- **Evidence class:** source-verified.
