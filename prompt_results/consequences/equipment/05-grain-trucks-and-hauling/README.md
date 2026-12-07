# Consequence audit — grain trucks and hauling

Scope: `grain_truck_25t`, `grain_truck_second`; combines, bins, roads, elevator
and markets only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 for receivables/carryover). **Runtime not
re-probed.**

## Overall verdict: Partially functional

Technical support: the haul load gate checks truck capability, payload, GVW and
spring-frost axle limits (`haulLoadGate`, `HaulLoadGateCode`). Haul settlement
is idempotent on a deterministic received-lot id (`applyHaulWorkOrder`,
`haulReceiptLotId`, `hasHaulReceipt`). Trailer-bed carryover blocks a dirty bed
until cleanout. Road fuel derives from catalog `fuel_l_per_km` × distance × loads.
Truck double-booking has a coded refusal per `lat.md/machinery-labor.md`.

Economic result: the load gate returns `OK` with no checks when the equipment
catalog view is not supplied (`crop-haul.ts:391-393`), so any caller that omits it
bypasses payload/GVW/axle. Trailer carryover similarly depends on a registered
bed. Whether every public haul path supplies the catalog is not verified.

## Files

`gate-01…10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- `grain_truck_25t` is in the opening fleet; `grain_truck_second` is catalog-only
  (lead 7 days), matching its "second slot" role.
- Both trucks: 25 short tons, 0.35 L/km, 300 L tank.
