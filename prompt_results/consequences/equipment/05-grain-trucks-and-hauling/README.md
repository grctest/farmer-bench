# Consequence audit — grain trucks and hauling

Scope: `grain_truck_25t`, `grain_truck_second`; combines, bins, roads, elevator
and markets only as coupling paths.

## Run identity

Seed 1 (repeat 2, 3), standard, "standard diversified farm", full/herd, baseline,
standard, pragmatist, 365 days (730 for receivables/carryover). **Runtime not
re-probed.**

## Overall verdict: Partially functional -> Partially functional (enhanced)

Technical support: the haul load gate checks truck capability, payload, GVW and
spring-frost axle limits (`haulLoadGate`, `HaulLoadGateCode`). Haul settlement
is idempotent on a deterministic received-lot id (`applyHaulWorkOrder`,
`haulReceiptLotId`, `hasHaulReceipt`). The trailer-bed carryover guard is wired but
unreachable: no bed can be registered and `clean_trailer_bed` is not a tool. Road
fuel derives from catalog `fuel_l_per_km` × distance × loads. Truck
double-booking has a coded refusal, re-verified in source
(`TRUCK_DOUBLE_BOOKING_CODE`, `scheduler/capacity.ts:240-279`).

Economic result: the load gate returns `OK` with no checks when the equipment
catalog view is not supplied (`crop-haul.ts:391-393`), so a caller that omits it
bypasses payload/GVW/axle. Both public callers pass `context?.catalog?.equipment`
(`logistics.ts:717-722`, `logistics.ts:1092-1097`) and the dispatcher always
supplies the catalog (`runner/dispatcher.ts:1439`), so no current public path
reaches the bypass; the fail-open branch is a latent hazard only. Trailer
carryover is stronger than "depends on a registered bed": no code path registers
a bed (`recordTrailerBedCleanout` has no caller) and the named enabling tool
`clean_trailer_bed` is not a registered tool, so the carryover guard can never
fire.

## Enhancement pass

Re-verified against current source. Counts: 1 confirmed, 1 corrected, 1
invalidated, 1 new. FB-EQ05-01 stays true but drops to Low (no reachable public
bypass); FB-EQ05-02 confirmed and strengthened (dead registration path);
FB-EQ05-03 invalidated (activation re-checks the axle limit); NEW-01 adds the
unwired haul-spill seam. Runtime not re-probed.

## Files

`gate-01…10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- `grain_truck_25t` is in the opening fleet; `grain_truck_second` is catalog-only
  (lead 7 days), matching its "second slot" role.
- Both trucks: 25 short tons, 0.35 L/km, 300 L tank.
