# Stage 09 — Interaction with storage/handling — Second grain truck

**Stage verdict: Fully functional (source-verified), benefit capped by shared bottlenecks.**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Shared `storageCapacityAvailable` gates over-full bin; elevator resolves | `storage-logistics.ts#storageCapacityAvailable`; `grain-handling.ts` | source-verified |
| Two trucks deliver into available capacity without double-counting lots | `scheduler/index.ts` completion per order | source-verified |
| `safeStorageMoisture`/wet holding; 500 bu/h dryer, heat damage >60 °C | `drying.ts` | source-verified |
| `hire_contractor` fallback when both owned trucks out | `hire-contractor.ts` | source-verified |

## Complete trace
- **Public tool/action:** `unload_grain`, `hire_contractor`, storage reads.
- **Registration/availability:** receiving assets resolved from shared state.
- **Handler:** each completed haul transfers its own lot; capacity gate is shared and real.
- **Engine mutation:** no double-count; a failed bin adds 0.25 spoilage.
- **Scheduler/Night:** dryer/wet-holding clocks at tick.
- **Persisted state/invariants:** lots/capacity persist.
- **Observation/alert:** storage fill/moisture observable.
- **Ledger/NAV:** freight/receivable per completed haul.
- **Evidence class:** source-verified. Dryer/queue capacity is the real cap on parallel benefit; economic gain not established.
