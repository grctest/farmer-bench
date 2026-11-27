# Stage 6 — Quality of service and enabling-tool gates

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Real delivery gates (CDL/exemption, axle, bin stock, receiving window) remain on the delivery path | `logistics.ts:635-655` (receiving slots), `elevator.ts:386-430` (moisture gates), `crop-haul.ts:147-155` (lot stock) | source-verified | Present where implemented |
| Observation distinguishes capacity booked vs grain delivered | `machinery.ts:2457-2458` (`recordedOnly`, `haul_load`), `3023-3035`, `coop-system.ts:1190` | source-verified | Partial |
| Caller-supplied delivery label cannot convert booking to inventory movement | `coop-system.ts:743-749` (recorded-only no-op) | source-verified | Present on booked path |

## Trace
A booked `hauling` hire posts cost and standing but no inventory (`coop-system.ts:743-749,1141-1199`). The real grain movement requires a separate delivery/booking path: `schedule_delivery` checks receiving slots and NPC occupancy (`logistics.ts:635-655`), the elevator enforces severe-moisture gates (`elevator.ts:386-430`), and `applyHaulWorkOrder` checks lot stock (`crop-haul.ts:147-155`). An immediate hire with `lotId`/`bushels` goes directly through `applyHaulWorkOrder` and therefore inherits the lot-stock check but not the `schedule_delivery` receiving-slot check — the closest thing to a bypass found here (HL-02). CDL/axle rules are documented in `lat.md/machinery-labor.md` via `CALIBRATED_MACHINERY`, but no CDL check in the contractor haul branch was found; that belongs to the operator/delivery path, not this recorded-only service.

## Verdict
**Partially functional** — gate separation is real; the immediate path is lighter than the true delivery path.
