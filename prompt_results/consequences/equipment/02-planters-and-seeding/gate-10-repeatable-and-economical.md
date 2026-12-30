# Gate 10 — Repeatable and economical

Requirement: a second season terminates without harness faults; guard paths fail safely and support cost is separate from economic viability.

## Trace tuple

| Aspect | Source-verified behaviour |
|---|---|
| Fixed-seed determinism | All stochastic planter effects are seeded: `plantingFrostStandFails` on `planting.frost`, `rollMachineFireIgnition` on `machine-fire` coordinate, `rollBreakdown`/spill seeded in Night, `uniform()` callers stable. Ids are deterministic (`NOTICE-*-${year}-${day}-${machineId}`) |
| Second-season termination | No planters-specific year-rollover handler clears state; `crop-year` rollover advances clock only. Machinery/shop/finance records remain bounded (`MAX_REPAIR_JOBS`, `MAX_SHOP_BAY_HOURS`) so records cannot grow unbounded |
| Guard paths fail safely | `checkMachineConfigure`, `machineCapabilityVerdict`, `operatorQualifiedForOperation`, `plant_field` validation, `implementCleaningGate` all return error codes before any state write (`VALIDATION_ERROR`, `IMPLEMENT_INCOMPATIBLE`, `CROP_SCOPE_MISMATCH`, `PLATE_MISMATCH`, `TENDER_CLEANOUT_REQUIRED`, `PLANTING_FROST`, `COLD_SEEDBED_ZERO_YIELD`, `FIELD_OCCUPIED`, `IMPLEMENT_FOULED`, `FUEL_RESERVE_INSUFFICIENT`) |
| Support cost vs viability | `computeNav`, `forcedLiquidationNav`, `scoreFarmRun` score planter condition/resale and crop yield separately from `supportCents`/cost accounting; paid recovery (calibration, cleaning, repair, lay-up, parts) is expensed through `repairs`/`losses` and does not mint NAV |
| Economics | Calibration 1 worker hour; cleaning 2500c + 1 h; service at condition-gain quote; repair at resale-basis quote + parts lead time; lay-up storage cost; replant burns a second seed tranche plus late yield penalty; 8% planter fuel uplift withheld from actual burn (finding F1) |

## Required scenarios mapping

| Id | Source-verified outcome |
|---|---|
| N1 | Seed error 0.12, emergence 1.44%, stand/yield loss and `PLANTER_UNCALIBRATED` are live; **actual fuel uplift leg is not live** |
| N2 | Underpowered/wrong attachment refused (`IMPLEMENT_INCOMPATIBLE`); wrong plate substring refused (`PLATE_MISMATCH`); T2 gate on acquisition |
| N3 | Cold gate (`COLD_SEEDBED_ZERO_YIELD`), frost (`FROST_RISK` + stand factor), late window penalty (`FINAL_PLANTING_VOID_FACTOR`) reach persisted state |
| N4 | **Not reachable** — no `SeedLotState.contamination` producer; `seedLotExitGate` uncalled |
| N5 | Breakdown pauses order, sets `outOfService`/`readyTick`, `repair_machine`/shop post once and resume captured orders |
| N6 | Compaction, wear, calibration, failed stand persist across rollover (no reset path) |
| N7 | Repair/sale keeps condition-derived value; sale refuses lease/lien/in-use but does not price calibration/fouling |
| N8 | Fire ignition→damage→cleanup and spill containment/cleanup post once with idempotent keys; `IMPLEMENT_FOULED` unreachable until first clean baseline |
| P1 | Calibrate/clean/configure before planting improves population/emergence for a real labour cost; fuel improvement only partially realised |
| P2 | Repair + replant are bounded paid recoveries; seed consumed once per planting order |
| P3 | Lay-up and draw-out clear stamps and protect cold exposure; `layUpThroughYearIndex` preserves spring readiness |
| P4 | Cleaning clears fouling only when baseline exists; `customHireWindowAvailable` gates on crew-days and mints no capacity |

## Gate result

**Partially functional.** A second season can terminate with deterministic ids and bounded records, guard paths fail closed, and support cost is separated from economics. N4 cannot be run, and two economic legs (uncalibrated fuel uplift, fouling refusal baseline) are incomplete.
