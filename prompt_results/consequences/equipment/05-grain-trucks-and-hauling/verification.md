# Verification

## Method

Source-only. No app, dispatcher probe, test, lint, typecheck, `lat check`, full
check chain or live provider was run (batch RULES). Runtime is **not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Both truck ids exist in the catalog | Pass | `equipment.json` |
| V2 | Opening fleet owns `grain_truck_25t` only | Pass | `equipment.json#starting_fleet` |
| V3 | Payload/GVW/axle gate refuses before order creation | Pass | [[src/farmbench/engine/crop-haul.ts#haulLoadGate]] |
| V4 | Spring axle limit re-checked at activation and dispatch | Pass | activation + scheduler |
| V5 | Same-day delivery booking is required | Pass | `haul_load` `SLOT_REQUIRED` |
| V6 | Truck double booking is refused | Pass | [[src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal]] |
| V7 | Freight is charged only after successful activation | Pass within `haul_load` |
| V8 | Freight is reversed on later refusal/cancel | **Fail** | no reversal of the freight memo |
| V9 | Receipt id is deterministic and idempotent | Pass | [[src/farmbench/engine/crop-haul.ts#haulReceiptLotId]] |
| V10 | Handling fee posts once per receipt | Pass | `applyHaulWorkOrder` |
| V11 | Quality/identity provenance is carried to the elevator lot | Pass | received-lot fields |
| V12 | Pest-contaminated lot is refused at a buyer gate | Pass | `storagePestBuyerGate` |
| V13 | Haul spill has a writer | **Fail** | no caller of `recordHaulSpill` |
| V14 | Trailer bed can be registered, blocked and cleaned | **Fail** | no caller of `recordTrailerBedCleanout`; no `clean_trailer_bed` tool |
| V15 | Payload uses the crop's real bushel weight | **Fail** | `DEFAULT_BUSHEL_WEIGHT_LB` for every crop |
| V16 | Load gate fails closed without a catalog | **Fail** (low) | returns `OK` |
| V17 | Repair is once-keyed | Pass | `repairLedgerOnceKey` |
| V18 | Machine fire path is wired | Pass | `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineFireCleanup` |
| V19 | Service is bounded and does not bypass downtime | **Fail** | `runScheduledMaintenance` |

## Replay / year-boundary assertions (source-derived, not executed)

- `hasHaulReceipt` prevents a second receipt/ticket/fee from the two completion hooks.
- Received lot ids are `L-<order.id>-ELEV`; the source lot split is proportional and keeps value conserved.
- Delivery bookings carry `dueYearIndex`; wet-holding and calibration use absolute ordinals.
- Repair/fire/leak once-keys persist in the journal.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded queue, pest, damage and breakdown draws.
- Buyer behavior for contaminated or wet lots.
- Agent observability of the notices.
