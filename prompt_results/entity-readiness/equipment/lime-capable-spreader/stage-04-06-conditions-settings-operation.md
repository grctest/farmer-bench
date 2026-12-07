# Stages 4-6: calibration, operation/hopper/fuel, wear/service

Entity `lime_capable_spreader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 4 - Settings and calibration best/worst

`configure_machine` validates and persists attachment, options, ballast, tyre pressure and
implement weight; a rejected call returns before any machine write
(`src/farmbench/tools/registry/machinery-configure.ts:256-262, 273-415, 514-565`).
`CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` are the calibration authority
(`src/farmbench/engine/calibration.ts:47,84`), and the machine-kind map gives a
`spreader` no calibration kind (`src/farmbench/tools/registry/machinery-logistics.ts:92-105`).

| Claim | Evidence | Class |
|---|---|---|
| Option/tyre/ballast validation and persistence | machinery-configure.ts:382-415,514-565 | source-verified |
| Spreader has no bogus calibration interval | machinery-logistics.ts:92-105 | source-verified |
| Calibration consequences run at Night | machinery-system.ts:668 | source-verified |

**Gap (LS-04).** Because a spreader has no calibration kind, there is no modelled
spread-rate/overlap tolerance breach at all: rate is only bounded by `(0,10] t/ac`
validation in the lime order (`registry-work-order-lime.ts:62-76`). Stage result:
**partially functional** for the "mis-set rate is visible" gate (the `expectedPhDelta`
disclosure partially covers it, `:194-225`).

## Stage 5 - Operation, capacity, buffers and refuel

The spreader is a tractor-mounted implement with no tank (`fuel_capacity_l: null`,
`equipment.json:660`); diesel is burned by the tractor, at 120c/L fallback + 15c/L delivery
with 2%/5% bulk tiers (`src/farmbench/engine/machinery.ts:1276-1287,1329-1360`), a 5 L
reserve (`:1298`) and a 2,000 L yard tank (`:1292`); `refuel` is provider-visible
(`machinery-logistics.ts:764`).

| Claim | Evidence | Class |
|---|---|---|
| Spreader has no on-board tank | equipment.json:660 | source-verified |
| Delivered diesel pricing + bulk tiers | machinery.ts:1276-1287 | source-verified |
| Reserve and yard tank | machinery.ts:1292,1298 | source-verified |

**Gap (LS-01).** The 400 kg hopper is only used to compute a reported `hopperLoads`
(`src/farmbench/tools/registry-work-order-lime.ts:95-99, 217`); the completed order consumes
`tonsPerAcre * acres` regardless of hopper loads
(`src/farmbench/engine/crop-operations.ts:657-693`). A single pass can therefore spread an
unlimited tonnage. Stage result: **partially functional**.

## Stage 6 - Wear, service and breakdown

`applyMachineWear` persists hours and condition (`machinery.ts:276-306`); service is due at
100 h or 500 km (`:252,642,730-738`); `runScheduledMaintenance` debits 2% of value +
12,000c at Night (`machinery-system.ts:2613-2729`); `breakdownHazard` is capped at 0.25
standalone and 0.6 in the Night pass (`machinery.ts:317-327`;
`machinery-system.ts:437-447`). The spreader is a tractor implement, so its engine hours
accrue through the working-implement path in `createMachinerySystem`
(`machinery-system.ts:400-520`).

| Claim | Evidence | Class |
|---|---|---|
| Wear formula | machinery.ts:276-306 | source-verified |
| Service clock and Night debit | machinery.ts:252,730-738; machinery-system.ts:2613-2729 | source-verified |
| Hazard cap 0.6 | machinery-system.ts:437-447 | source-verified |

Stage result: **fully functional** (no corrosive-lime-specific wear model was found, but
none is promised by source).
