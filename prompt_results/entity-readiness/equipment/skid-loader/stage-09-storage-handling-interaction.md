# Stage 09 — Interaction with storage/handling — Skid loader

**Stage verdict: Fully functional (source-verified).** Structure repair (prior finding) now correctly gated.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `repair_structure` real consumer of loader-bound construct job | `machinery-repair.ts:444-483` | source-verified |
| Structure repair restores condition/resale; failed bin/silo adds 0.25 spoilage | `machinery-repair.ts:484-529`; `infrastructure-assets.ts` | source-verified |
| `storageCapacityAvailable` / `hire_contractor` downstream read/fallback | `storage-logistics.ts`; `hire-contractor.ts` | source-verified |
| No structure repaired by a job the loader never performed | `machinery-repair.ts:458-472` | source-verified |

## Complete trace
- **Public tool/action:** `repair_structure`, `hire_contractor`, storage reads.
- **Registration/availability:** requires completed construct order bound to a delivered, serviceable loader.
- **Handler:** refuses grounded/undelivered/out-of-service/laid-up machine with `PRECONDITION_FAILED`.
- **Engine mutation:** condition/resale restored from stable basis; storm damage reduced proportionally.
- **Scheduler/Night:** construct completion stamped before repair.
- **Persisted state/invariants:** `constructReady:false` after repair; one condition write.
- **Observation/alert:** structures observable with condition/resale/enabling tool.
- **Ledger/NAV:** structure NAV recomputed in `scoreFarmRun`.
- **Evidence class:** source-verified; `struct-spread` resolved.
