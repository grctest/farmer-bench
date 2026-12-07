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
