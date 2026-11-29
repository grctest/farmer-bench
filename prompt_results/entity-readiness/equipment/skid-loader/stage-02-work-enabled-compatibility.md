# Stage 02 — Work enabled and compatibility — Skid loader

**Stage verdict: Fully functional (source-verified).** `construct` is reachable and changes structure state.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `construct` capability; `checkMachineConfigure` binds construction work | `catalog/data/equipment.json`; `machinery.ts#checkMachineConfigure:701` | source-verified |
| 0.5 h attachment switch + 8 kph travel | `machinery.ts#travelSpeedKphFor:663`; `machinery-configure.ts` | source-verified |
| Bound construct order changes persisted structure condition; non-construction refused | `machinery-repair.ts:444-483`; `scheduler/machine-capability.ts` | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `start_work_order`/`activate_work_order` (`construct_structure`).
- **Registration/availability:** one configure entry; `machine-capability.ts` binds loader.
- **Handler:** activation rejects non-construct jobs; requires construct-capable machine.
- **Engine mutation:** completion stamps `structure.constructReady`/`lastConstructWorkOrderId`; condition restored by `repair_structure`.
- **Scheduler/Night:** construct order progresses through scheduler.
- **Persisted state/invariants:** structure/machine link persists.
- **Observation/alert:** status publishes `attachmentId`/`configure`; specific rejection codes.
- **Ledger/NAV:** structure condition write feeds `resaleValueAtCondition` in scoring.
- **Evidence class:** source-verified.
