# Stages 4-6: calibration, operation/fuel, wear/service

Entity `row_hoe`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 4 - Settings and calibration

`configure_machine` validates and persists attachment/options/ballast/tyre/weight, returning
before any write on refusal (`src/farmbench/tools/registry/machinery-configure.ts:256-262,382-415,514-565`).
`CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` are the authority
(`src/farmbench/engine/calibration.ts:47,84`), and a `weeder` has no entry in the
machine-kind calibration map, so no bogus interval is invented
(`src/farmbench/tools/registry/machinery-logistics.ts:92-105`).

| Claim | Evidence | Class |
|---|---|---|
| Settings validated/persisted | machinery-configure.ts:382-415,514-565 | source-verified |
| No weeder calibration interval | machinery-logistics.ts:92-105 | source-verified |
| Calibration consequences at Night | machinery-system.ts:668 | source-verified |

**Gap (RH-02b).** Working depth and row-spacing alignment are not modelled as calibratable
settings on this implement; only the generic configure arguments exist. Stage result:
**mostly functional**.

## Stage 5 - Operation, capacity, buffers and refuel

The hoe has no tank (`fuel_capacity_l: null`, `equipment.json:714`); the tractor burns
diesel at 120c/L fallback + 15c/L delivery with 2%/5% bulk tiers at 500/1000 L
(`src/farmbench/engine/machinery.ts:1276-1287,1329-1360`), a 5 L reserve (`:1298`) and a
2,000 L yard tank (`:1292`); `refuel` is provider-visible (`machinery-logistics.ts:764`).

| Claim | Evidence | Class |
|---|---|---|
| No implement tank | equipment.json:714 | source-verified |
| Delivered diesel pricing | machinery.ts:1276-1287 | source-verified |
| Reserve / yard tank | machinery.ts:1292,1298 | source-verified |

Stage result: **fully functional**.

## Stage 6 - Wear, service and breakdown

`applyMachineWear` persists hours/condition (`machinery.ts:276-306`); service at 100 h or
500 km (`:252,642,730-738`); Night service debits 2% + 12,000c
(`machinery-system.ts:2613-2729`); `breakdownHazard` capped at 0.25 standalone / 0.6 at
Night (`machinery.ts:317-327`; `machinery-system.ts:437-447`).

| Claim | Evidence | Class |
|---|---|---|
| Wear persists | machinery.ts:276-306 | source-verified |
| Service clock + debit | machinery.ts:252,730-738; machinery-system.ts:2613-2729 | source-verified |
| Hazard cap 0.6 | machinery-system.ts:437-447 | source-verified |

Stage result: **fully functional**.
