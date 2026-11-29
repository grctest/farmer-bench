# Stage 09 — Interaction with storage/handling — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `storageCapacityAvailable` gates an over-full bin; elevator resolves | `engine/storage-logistics.ts#storageCapacityAvailable`; `catalog/grain-handling.ts` | source-verified |
| Wet holding / `safeStorageMoisture` on arrival | `engine/drying.ts#safeStorageMoisture` | source-verified |
| 500 bu/h dryer at 0.02 gal/bu/point, heat damage >60 °C | `engine/drying.ts` | source-verified |
| Bin/silo failure adds 0.25 spoilage; `hire_contractor` fallback | `engine/infrastructure-assets.ts`; `hire-contractor.ts` | source-verified |
| No grain arrives from a haul that never ran | `scheduler/index.ts` completion path | source-verified |

## Complete trace
- **Public tool/action:** `unload_grain`, `hire_contractor`, storage reads.
- **Registration/availability:** receiving assets resolved from state.
- **Handler:** arrival transfers lot to elevator/bin; over-full bin refused.
- **Engine mutation:** lot state moves only on completed haul.
- **Scheduler/Night:** dryer/wet-holding clocks at tick.
- **Persisted state/invariants:** lot quantity/quality persist.
- **Observation/alert:** storage fill/moisture observable.
- **Ledger/NAV:** freight/receivable from persisted lot.
- **Evidence class:** source-verified.
