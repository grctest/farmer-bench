# Verification

## Fixed evidence setup

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 receivables). **Not re-probed.**

## Source checks

- `src/farmbench/catalog/data/equipment.json`: `grain_truck_25t` (25 t, 0.35 L/km,
  300 L, in fleet), `grain_truck_second` (same payload, lead 7).
- `src/farmbench/engine/crop-haul.md` source: `crop-haul.ts:340-539` read —
  destination distances, `HaulLoadGateCode`, `haulLoadGate` catalog-absent
  short-circuit, axle/GVW/payload checks, `applyHaulWorkOrder` receipt
  idempotency, trailer carryover block.
- `src/farmbench/engine/elevator.ts`: `TRUCK_PAYLOAD_SHORT_TONS = 25`,
  `DEFAULT_BUSHEL_WEIGHT_LB = 56`, `ELEVATOR_HANDLING_CENTS_PER_BU = 3`,
  `truckLoadsForBushels`.
- `src/farmbench/engine/machinery-system.ts:800-835`: `roadHaulBurnL` uses
  catalog `fuel_l_per_km`.
- `lat.md/machinery-labor.md`: truck double-booking refusal.

## Queries (rg)

- `haulLoadGate|applyHaulWorkOrder|recordedHaulDistanceKmBasis|HaulLoadGateCode|TRUCK_PAYLOAD_SHORT_TONS|ELEVATOR_HANDLING_CENTS_PER_BU|DEFAULT_BUSHEL_WEIGHT_LB|truckLoadsForBushels`
- `grain_truck_25t|grain_truck_second` over `equipment.json`.

## Evidence summary

| Claim | Class |
|---|---|
| Catalog rows | source-verified |
| Load gate + codes | source-verified |
| Catalog-absent bypass | source-verified |
| Receipt idempotency | source-verified |
| Double-booking refusal | doc-sourced (committed-artifact) |
| Buyer laundering | unverified |

## Explicit non-re-probed

No tests, lint, typecheck, `lat check`, full checks, providers or dispatcher probe.

## Enhancement pass

Re-verified in this pass (all source-verified, no runtime re-probe):

- `crop-haul.ts` read in full (696 lines): load gate, receipt idempotency,
  trailer-bed seam, spill helpers, handling fee.
- `elevator.ts:25-102`: `TRUCK_PAYLOAD_SHORT_TONS = 25`,
  `DEFAULT_BUSHEL_WEIGHT_LB = 56`, `ELEVATOR_HANDLING_CENTS_PER_BU = 3`,
  `truckLoadsForBushels`.
- `equipment.json:249-302`: both trucks 25 t, 0.35 L/km, 300 L, lead 7;
  opening fleet `grain_truck_25t` cond 60 / 6500 h (`equipment.json:1038-1043`).
- `logistics.ts:702-724, 1073-1098`: both `haulLoadGate` call sites pass
  `context?.catalog?.equipment`.
- `runner/dispatcher.ts:1439`: dispatcher supplies `catalog` on every tool call.
- `registry-work-order-activation.ts:584-611` and `scheduler/index.ts:465-481`:
  spring-frost axle limit re-evaluated at activation/dispatch with the current
  clock.
- `scheduler/capacity.ts:240-279` + `scheduler/machine-capability.ts:133`:
  `TRUCK_DOUBLE_BOOKING_CODE` refusal is real source, not only doc-sourced.
- `trailerBeds`/`recordTrailerBedCleanout`/`clean_trailer_bed` greps: no
  registration caller and no registered cleanout tool.
- `recordHaulSpill`/`containHaulSpill`/`haulSpillContained` greps: definitions
  only, no callers.

Could not re-verify: alternate-buyer laundering, year-boundary runtime resets,
and any second-season termination - these need a runtime probe that is not
authorized here.

Queries used: `haulLoadGate`, `axleLimitLb|springFrostRestrictionsActive`,
`TRUCK_PAYLOAD_SHORT_TONS|ELEVATOR_HANDLING_CENTS_PER_BU|DEFAULT_BUSHEL_WEIGHT_LB|truckLoadsForBushels|POUNDS_PER_SHORT_TON`,
`trailerBeds|recordTrailerBedCleanout|clean_trailer_bed`,
`recordHaulSpill|containHaulSpill|haulSpillContained`,
`TRUCK_DOUBLE_BOOKING_CODE|truckDoubleBookingRefusal`,
`recordMachineSpill|settleMachineSpills|containMachineSpill|cleanMachineSpill`.

Evidence-class summary: all enhancement claims are source-verified; no
committed-artifact, runtime-probed or historical claim was needed. Runtime not
re-probed (seed 42, standard ruleset, "standard diversified farm", 365 days per
the enhancement brief; the original report used seed 1).
