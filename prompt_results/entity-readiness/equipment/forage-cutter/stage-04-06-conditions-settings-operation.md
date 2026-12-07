# Stages 4-6: calibration, operation/storage/fuel, wear/service

Entity `forage_cutter`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 4 - Settings and calibration

`configure_machine` validates and persists settings, returning before any write on refusal
(`src/farmbench/tools/registry/machinery-configure.ts:256-262,382-415,514-565`).
`CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` are the authority
(`src/farmbench/engine/calibration.ts:47,84`); a `mower` maps to `mower` + `tyres`
(`src/farmbench/tools/registry/machinery-logistics.ts:92-105`). Cutting height, conditioner
and windrow width are not modelled as calibratable settings.

| Claim | Evidence | Class |
|---|---|---|
| Settings validated/persisted | machinery-configure.ts:382-415,514-565 | source-verified |
| Mower calibration kinds | machinery-logistics.ts:92-105 | source-verified |

Stage result: **mostly functional** (generic calibration is live; cutter-specific settings
are absent, which source does not promise).

## Stage 5 - Operation, capacity, buffers and refuel

The cutter has no tank (`fuel_capacity_l: null`, `equipment.json:747`); diesel is burned by
the tractor at 120c/L fallback + 15c/L delivery with 2%/5% bulk tiers at 500/1000 L
(`src/farmbench/engine/machinery.ts:1276-1287,1329-1360`), 5 L reserve (`:1298`), 2,000 L
yard tank (`:1292`); `refuel` is provider-visible (`machinery-logistics.ts:764`).
The forage buffer is the storage capacity checked at baling
(`src/farmbench/engine/storage-logistics.ts`; `src/farmbench/engine/forage.ts:1282-1323`).

| Claim | Evidence | Class |
|---|---|---|
| No implement tank | equipment.json:747 | source-verified |
| Delivered diesel pricing | machinery.ts:1276-1287 | source-verified |
| Bale blocked when storage full | forage.ts:1282-1323 | source-verified |

**Gap (FC-01).** Mowing (`beginForageCut`, `forage.ts:1234-1245`) and raking
(`:1253-1265`) do not consult storage capacity; only baling does. A full store therefore
does not block cutting, and the cut forage can be stranded. Stage result:
**partially functional**.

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
