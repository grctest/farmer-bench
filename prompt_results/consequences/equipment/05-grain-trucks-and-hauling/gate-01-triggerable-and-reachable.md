# Gate 1 — Triggerable and reachable

**Gate verdict: PASS for load limits, booking, freight, delivery, wear, breakdown and repair; FAIL for haul spill and trailer-bed carryover.**

## Per-asset verdict

| Asset | Triggerable? | Path |
|---|---|---|
| `grain_truck_25t` | Yes (opening fleet) | `haul_load` ([[src/farmbench/tools/registry/logistics.ts#logisticsToolEntries]]) → `haulLoadGate` → haul work order → `applyHaulWorkOrder`; `settle_elevator`; `refuel`; `calibrate_equipment {kind:'tyres'}`; `repair_machine`. |
| `grain_truck_second` | Yes after acquisition | `buy_machine`/`lease_machine`, T1, 7-day lead; independent truck slot. |

## Reachable triggers (source-verified)

- Overload: [[src/farmbench/engine/crop-haul.ts#haulLoadGate]] returns
  `PAYLOAD_EXCEEDED`, `GVW_BREACH` or `SPRING_FROST_AXLE_LIMIT`.
- No booking: `SLOT_REQUIRED` in `haul_load`.
- Double booking: [[src/farmbench/engine/scheduler/capacity.ts#truckDoubleBookingRefusal]]
  (`TRUCK_ALREADY_BOUND`).
- Truck breakdown: shared machinery pause path.
- Pest-contaminated lot: `storagePestBuyerGate` blocks at completion.
- Wet holding / grade loss: the source lot keeps its wet-holding clock while the haul is pending.
- Buyer receipt: `L-<order.id>-ELEV` carries quality/identity across the haul.
- Repair / calibration / sale: shared machinery paths.

## Not reachable

- **Haul spill:** `recordHaulSpill`, `containHaulSpill` and `haulSpillContained`
  ([[src/farmbench/engine/crop-haul.ts#recordHaulSpill]]) have no caller.
- **Trailer-bed carryover:** the only bed writer is
  [[src/farmbench/engine/crop-haul.ts#recordTrailerBedCleanout]], which has no
  caller; the enabling tool name `clean_trailer_bed` is registered nowhere, so a
  bed can never be registered, blocked or cleaned.
- **Machine spill:** no caller of [[src/farmbench/engine/machinery.ts#recordMachineSpill]].

## Evidence

Source-verified; catalog committed-artifact.
