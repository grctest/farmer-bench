# Stage 9 — Interaction with storage/handling — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** `unload_grain` feeds the receiving chain; wet-holding and contractor fallback are live.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `unload_grain` moves bushels to truck/bin; receiving asset resolves | `catalog/grain-handling.ts#loadGrainHandlingCatalog`; `harvest.ts#harvestToInventory` | source-verified |
| `storageCapacityAvailable` gates a full bin | `engine/storage-logistics.ts#storageCapacityAvailable` | source-verified |
| `safeStorageMoisture` / wet-holding clocks start at harvest | `engine/drying.ts#safeStorageMoisture` | source-verified |
| `hire_contractor` genuine custom-combine fallback | `tools/registry/machinery/hire-contractor.ts` | source-verified |

## Complete trace
- **Public tool/action:** `unload_grain`, `hire_contractor`, bin/storage read tools.
- **Registration/availability:** grain-handling catalog loaded once; receiving asset resolved by ID from state.
- **Handler:** unload transfers lot quantity into bin/truck; full bin refuses with enabling tool.
- **Engine mutation:** lot/inventory state changes only from a bound, completed harvest; no grain from a job that never ran.
- **Scheduler/Night:** wet-holding/drying clocks advance at tick.
- **Persisted state/invariants:** lot quantity/quality and storage capacity persist.
- **Observation/alert:** storage fill and moisture observable; specific rejection codes.
- **Ledger/NAV:** inventory valued from persisted lots.
- **Evidence class:** source-verified.
