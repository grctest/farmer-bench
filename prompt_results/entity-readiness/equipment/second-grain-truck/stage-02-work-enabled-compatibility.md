# Stage 02 — Work enabled and compatibility — Second grain truck

**Stage verdict: Partially functional (source-verified).** Two units can bind distinct loads; shared gates and 56 lb/bu weight remain.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `checkMachineConfigure` binds haul/unload only | `machinery.ts#checkMachineConfigure:701` | source-verified |
| Two trucks bind two distinct loads at one tick (parallelisation claim) | per-machine work orders in `scheduler/work-orders.ts`; `machine-capability.ts` | source-verified |
| Payload/GVW/spring axle/CDL gates | `crop-haul.ts#haulLoadGate:60`; `scheduler/index.ts:455` | source-verified |
| 56 lb/bu hardcode understates soybean weight (active finding) | `crop-haul.ts:82,91`; `elevator.ts:39` | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `start_work_order`/`activate_work_order` (`haul_grain`) per truck.
- **Registration/availability:** one entry per action; each machine `machineId` binds its own order.
- **Handler:** `haulLoadGate` checks compliance; over-limit refused.
- **Engine mutation:** each truck moves its own bushels through `loadGrainHandlingCatalog`; shared receiving capacity is a real gate, not double counting.
- **Scheduler/Night:** compliance posted per order (`scheduler/index.ts:454-455`).
- **Persisted state/invariants:** lots/loads tracked per order; no double-count.
- **Observation/alert:** specific compliance rejection codes.
- **Ledger/NAV:** freight from persisted lots.
- **Evidence class:** source-verified (finding `payload-weight`, Low). Parallel economic benefit not established.
