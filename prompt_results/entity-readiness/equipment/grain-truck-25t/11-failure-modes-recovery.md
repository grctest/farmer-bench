# 11. Failure modes and recovery

## Scope

Enumerate breakdown, empty tank, overweight axle, GVW breach, out-of-exemption distance,
spring frost axle limit, elevator queue delay, muddy approach, cold-start refusal, missing
parts and lien-blocked sale. Verify each code is specific, non-destructive and names the
next tool; a rejected haul rolls back without moving grain, minting cash or consuming hours,
cash or inventory.

## Failure-mode matrix

| Failure | Code | Source | Actionable next tool | Destructive? | Evidence |
|---|---|---|---|---|---|
| Loaded haul breaks down | `outOfService` + `readyTick` | `machinery-system.ts` tick | `repair_machine` / `schedule_maintenance` | no (grain stays) | source-verified |
| Empty tank / at reserve | `FUEL_EMPTY` | `machine-capability.ts#machineCapabilityVerdict` | `refuel` | no | source-verified |
| Overweight payload | `PAYLOAD_EXCEEDED` | `crop-haul.ts#haulLoadGate` | reduce bushels (`capacityBu` returned) | no | source-verified |
| GVW breach | `GVW_BREACH` | `haulLoadGate` / `haulComplianceVerdict` | reduce bushels | no | source-verified (unreachable at 25 t) |
| Spring frost axle | `SPRING_FROST_AXLE_LIMIT` / `AXLE_FROST_LIMIT` | `haulLoadGate` / `activateOperationWorkOrder` | reduce load / reschedule (`enablingTool: reduce_bushels|reschedule`) | no | source-verified |
| Out-of-exemption distance | `REGULATORY_BLOCK` | `activateOperationWorkOrder` (`cdlGateForHaul`) | `manage_workforce` (CDL cert) | no | source-verified (unreachable, F-GT-04) |
| Elevator queue / full | `SLOT_FULL`, `DELIVERY_DEFERRED`, `SLOT_REQUIRED`, `OUT_OF_HOURS` | `logistics.ts` | `schedule_delivery` / next-day slot | no | source-verified |
| Muddy approach | weather wear ×2.5; `trafficOverride` ×1.5 | `machinery.ts#weatherWearMultiplier` | wait for dry / lower load | no | source-verified |
| Cold-start refusal | `COLD_START_REFUSED` | `machineCapabilityVerdict` | `refuel` (winter grade) | no | source-verified |
| Missing parts | `PARTS_UNAVAILABLE` (yard) / dealer parts delay 2–5 d | `machinery-repair.ts` | `orderParts` / `schedule_maintenance` | no | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `sell_machine` / `list_machine_auction` | `lienSaleGuard.enablingTool` | no | source-verified |
| Trailer carryover | `TRAILER_CARRYOVER_BLOCKED` | `crop-haul.ts#applyHaulWorkOrder` | clean trailer bed | no | source-verified |
| Service overdue | `DUE_SERVICE` | `machineCapabilityVerdict` | `schedule_maintenance` | no | source-verified |
| Laid up | `MACHINE_LAID_UP` | `machineCapabilityVerdict` | `unlay_machine` | no | source-verified |
| No covered storage | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL` | `lay_up_machine` | build/repair shed | no | source-verified |
| Truck double-booked | `TRUCK_ALREADY_BOUND` | `scheduler/capacity.ts` | `get_action_capacity` / wait | no | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | buy/refuel/lay-up/repair | `borrow_operating_line` | no | source-verified |
| Calibration on frozen day | `FROZEN_GROUND` | `calibrate_equipment` | retry after thaw | no | source-verified |

## Rollback and idempotency

- `haul_load` runs `haulLoadGate` and `activateOperationWorkOrder` before posting freight;
  a gate rejection returns the pre-call state (booking unconsumed) so no cash or inventory
  moves. The completion path (`applyHaulWorkOrder`) is keyed by `L-<order.id>-ELEV`, so a
  double completion cannot mint a second lot, fee or ticket.
- `refuel`, `repair_machine`, `lay_up_machine` and `sell_machine` each validate before any
  mutation; repair/sale/leak/auction use once-keys (`repairLedgerOnceKey`,
  `hasLedgerOnceKey`, `postOnceKeyedLedgerEntry`) so retries return `ALREADY_SETTLED`.
- `assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts`,
  so a rejected call leaves invariants checkable; every refusal tested is a returned
  `{code, data}` tuple rather than a throw.

## Known holes exercised by this matrix

- The 150-mile CDL gate cannot be reached by any public destination (F-GT-04).
- Queue idle cost is not posted at haul time and does not delay the truck (F-GT-05).
- The truck's `unload_grain` capability is not executable (F-GT-02).

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional** for failure recovery — codes are specific and
  non-destructive in source, but the CDL branch is unreachable and queue idle is not charged
  at haul time.

