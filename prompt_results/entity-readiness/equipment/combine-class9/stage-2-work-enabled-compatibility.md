# Stage 2 — Work enabled and compatibility — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** 420 bu tank buffers longer before unload; header scope enforced.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 3 capabilities, 420 bu tank; configure binds header | `catalog/data/equipment.json`; `machinery.ts#checkMachineConfigure:701` | source-verified |
| Header crop scope; 18% mismatch loss | `machinery.ts#headerCoversCrop:797`; `harvest.ts#headerMismatchOutcome:347` | source-verified |
| 1 h + 8 kph switch; matched header persists grain | `machinery.ts#travelSpeedKphFor:663`; `harvest.ts#harvestToInventory:547` | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, `start_work_order`/`activate_work_order` (`harvest_crop`).
- **Registration/availability:** one configure entry; `scheduler/machine-capability.ts` binds header from persisted configure/order fields.
- **Handler:** crop-scope mismatch rejected with `enablingTool: configure_machine`.
- **Engine mutation:** `harvestToInventory` mints lot `L-<orderId>`; mismatch loss at grading; larger `grainTankBu` capacity delays full-tank gate.
- **Scheduler/Night:** progressed harvest feeds `applyCombineLoss (`machinery-system.ts:1205`).
- **Persisted state/invariants:** `machine.configure.headerId`, lot, `grainTankBu`.
- **Observation/alert:** status publishes `headerId`/`configure`; specific rejection codes.
- **Ledger/NAV:** graded grain valued from persisted lot.
- **Evidence class:** source-verified (see F-EQ-03, Low).
