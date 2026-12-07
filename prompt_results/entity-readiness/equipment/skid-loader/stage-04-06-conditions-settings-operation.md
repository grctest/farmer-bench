# Stages 4-6: settings/calibration, operation/fuel, wear/service/breakdown

Entity `skid_loader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 4 - Settings and calibration best/worst

`configure_machine` persists attachment, factory options, ballast, tyre pressure and
implement weight on the machine seam; unknown or capability-mismatched options are refused
before cash moves (`src/farmbench/tools/registry/machinery-configure.ts:273-344`,
`:514-565`). `CALIBRATION_KINDS` and `CALIBRATION_INTERVAL_DAYS` are the calibration
authority (`src/farmbench/engine/calibration.ts:47`, `:84`), and the loader gets only
`tyres` (`src/farmbench/tools/registry/machinery-logistics.ts:92-105`).

| Claim | Evidence | Class |
|---|---|---|
| Attachment/option/tyre/ballast stamped from args with validation | machinery-configure.ts:382-415,514-565 | source-verified |
| Unknown/mismatched factory option refused | machinery-configure.ts:298-343 | source-verified |
| Loader calibration kinds = `tyres` only | machinery-logistics.ts:92-105 | source-verified |
| Calibration intervals published | calibration.ts:84 | source-verified |

Stage result: **fully functional**. A caller label is not trusted: the catalog row of the
bound machine and the stamped attachment drive the checks (`machinery-configure.ts:222-255`).

## Stage 5 - Operation, capacity, buffers and refuel

The loader tank is 70 L from the catalog (`equipment.json:438`), fuel capacity defaults to
70 for a loader (`src/farmbench/engine/machinery.ts:1440-1455`), and a bought or leased
loader is stamped with a full tank (`src/farmbench/tools/registry/machinery.ts:134-149`).
The yard tank is 2,000 L with a 5 L machine reserve (`machinery.ts:1292`, `:1298`); diesel
is 120c/L fallback plus 15c/L delivery with 2%/5% bulk tiers at 500/1000 L
(`machinery.ts:1276-1287`, `:1329-1360`; `src/farmbench/engine/fuel-pricing.ts`).
`refuel` is a provider-visible tool (`machinery-logistics.ts:764`).

| Claim | Evidence | Class |
|---|---|---|
| 70 L loader tank stamped on acquisition | registry/machinery.ts:134-149; equipment.json:438 | source-verified |
| 2,000 L yard tank, 5 L reserve | machinery.ts:1292,1298 | source-verified |
| Delivered price = (base + 15) x (1 - bulk) | machinery.ts:1276-1287 | source-verified |
| Empty tank pauses order (no wear on that tick) | machinery-system.ts:420-430, 514-519 | source-verified |

Stage result: **fully functional**.

## Stage 6 - Wear, service and breakdown

`applyMachineWear` computes `min(5, hours x wearFactor x 0.1 x weatherMultiplier x (1 + overloadUplift))`
(`src/farmbench/engine/machinery.ts:276-306`). Service is due at 100 engine-hours
(`MACHINE_SERVICE_INTERVAL_HOURS`, `:252`) or 500 km (`:642`, `:730-738`), and
`machineMaintenanceCostCents` is 2% of value + 12,000c (`:267-273`). `breakdownHazard`
is `min(0.25, 0.01 + 0.15 x conditionFactor x hoursFactor)` (`:317-327`) and the Night
pass caps the uplifted probability at 0.6 (`src/farmbench/engine/machinery-system.ts:437-447`).
A breakdown sets `outOfService` with `readyTick` 2 days (5 if condition < 20)
(`machinery-system.ts:495-512`), and `schedule_maintenance` is the recovery tool
(`src/farmbench/tools/registry/machinery.ts:1584-1647`).

| Claim | Evidence | Class |
|---|---|---|
| Wear formula persists hours and condition | machinery.ts:276-306 | source-verified |
| 100 h / 500 km service clocks | machinery.ts:252,642,730-738 | source-verified |
| Maintenance cost 2% + 12,000c | machinery.ts:267-273 | source-verified |
| Breakdown cap 0.6 at Night | machinery-system.ts:437-447 | source-verified |
| Breakdown downtime 2/5 days and outOfService | machinery-system.ts:495-512 | source-verified |
| Night service posts quote and resets clocks | machinery-system.ts:2613-2729 | source-verified |

**Gap (SL-02)** repeats: cold-season wear is 8x warm, not 2x. Stage result:
**fully functional** with the numeric drift recorded.
