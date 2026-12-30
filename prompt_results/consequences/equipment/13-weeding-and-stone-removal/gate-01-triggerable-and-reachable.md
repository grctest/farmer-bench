# Gate 1 — Triggerable and reachable

**Result:** Partially functional.
**Evidence class:** `source-verified` (no runtime probe).

## Gate contract fields

| Field | Value |
|---|---|
| Public tool / action | `start_work_order` (`scheduler`, action `start`, `registry/scheduler.ts:347`), `activate_work_order` (`scheduler.ts:393`), `buy_machine` (`registry/machinery.ts:874`), `configure_machine` (`registry/machinery-configure.ts`), `lay_up_machine` (`registry/machinery-logistics.ts:1529`) |
| Availability predicate | `start_work_order` / `activate_work_order` phase `M/A/E`; `buy_machine` phase `M/A/E`, `machineTierAllowedFor` (`T1` available at start); catalog row capability must match the operation and a tractor with ≥ `required_power_hp` |
| Handler | `createOperationWorkOrder` (`registry-work-orders.ts`), activation gates in `registry-work-order-activation.ts`, `buy_machine` invoke |
| Engine mutation | `createWorkOrder` (`engine/scheduler/work-orders.ts`), `applyFieldOperationCompletion` (`engine/crop-operations.ts:1645`), per-zone `applyProportionalFieldEffect` (`engine/scheduler/zone-commit.ts:90`) |
| Scheduler / Night caller | `scheduler` tick system (creation gates, pause/resume), `machinery` tick system (`createMachinerySystem`, `machinery-system.ts:266`) |
| Persisted state | `field.stoneLoad` `0..3`, `field.weedSeedbank` `0..1`, `field.sprayDamage`, `field.compaction`, `field.weedResistance`, `machines[].condition`, `engineHours`, `outOfService`, `readyTick`, `notices[]` |
| Observation / alert | `get_field_status` (`stoneLoad`, `weedRisk`), `get_machinery_status`, `weedManagementAlerts` (`observe-alerts.ts:2855`), stone alerts (`observe-alerts.ts:1815-1855`) |
| Recovery action | re-pass, `repair_machine`, `lay_up_machine`, `sell_machine`; `clean_implement` / `calibrate_equipment` are refused for these implements (F-02, F-03) |
| Buyer / disposal gate | harvest lot quantity is already net of `stoneDockage`; every outlet consumes lot quantity |
| Ledger / NAV | `postLedgerEntry` (`engine/ledger.ts:150`) for repair/stone strike; `resaleValueCents` in `computeNav` (`engine/scoring.ts:1141`, `scoring.ts:863`) |
| Exact source symbols | `registry-work-orders.ts` stone-ceiling gate (977-990); `registry-work-order-activation.ts` weed gate (899-990); `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `engine/work-windows.ts#workWindowGateForOrder` |
| Evidence class | `source-verified` |

## Reachable triggers

All three implements are absent from `starting_fleet` (`catalog/data/equipment.json:1001-1065`), so a purchase/lease plus a ≥75 hp tractor are prerequisites. After that:

- **Stone pick** — `start_work_order operation: 'stone_pick'` refuses with `BELOW_STONE_CEILING` when `field.stoneLoad <= stoneCeilingByCrop(cropId)` (`registry-work-orders.ts:977-990`). Ceilings: 0 for potato/sugar_beet/dry_bean, 1 for small grains/pumpkin, 2 for sunflower/canola, default 1 (`soil-grading.ts:342-366`).
- **Weed pass** — activation applies five gates (`registry-work-order-activation.ts:899-990`): `HOE_NON_ROW_CROP`, `ROW_SPACING_MISMATCH` (<0.3 m), `CANOPY_CLOSED` (hoe only, stages flowering/grain_fill/mature), `WEED_PRESSURE_BELOW_THRESHOLD` (`MIN_WEED_SEEDBANK_FOR_PASS = 0.1`), `WEED_TOO_LARGE_FOR_MECHANICAL` (stage `large`, seedbank ≥ 0.5).
- **Wet / frozen** — creation runs `workWindowGateForOrder(..., isTrafficable(field.soil) || trafficOverride)` (`registry-work-orders.ts:1100`); frozen fields join `frozenPaused` in the machinery pass (`machinery-system.ts:300-315`). `trafficOverride: true` forces the pass and `weatherWearMultiplier` applies the 1.5× forced-work multiplier (`machinery.ts:160-190`).
- **Wrong configuration** — tractor mount and `required_power_hp` are enforced at `registry-work-order-zones.ts:369-440` and `registry-work-order-activation.ts:1363-1400`.
- **Breakdown** — the machinery Night pass rolls `breakdownHazard` for each working machine (`machinery-system.ts:420-431`), sets `outOfService`/`readyTick`, and the scheduler pauses the order with reason `machine breakdown` (`engine/scheduler/index.ts:1044-1051`), surfacing an alert naming `repair_machine` and `activate_work_order`.
- **Zoned orders** — `weed` and `stone_pick` are in `ZONE_COMMITTABLE_OPS` (`engine/scheduler/zone-commit.ts:17-24`) and `scheduler/index.ts:2605` skips whole-field completion for them.

## Gaps (source-verified)

1. **No calibration route** for the three implements: `calibrationKindsForMachine` (`registry/machinery-logistics.ts:75-114`) has no `weeder`/`stone_picker` entry, so it returns `[]` and the tool answers `CALIBRATION_NOT_APPLICABLE`; `deliveredCalibrationDays` (`registry/machinery.ts:337-352`) stamps only plant/spray/harvest (F-02).
2. **No implement-specific structural failure**: `tillageImplementBreakageHazard` (`machinery-system.ts:1812`) is reached only for `till_soil`/`deep_till` on a non-power unit (F-04).
3. **No cleanout route**: `CLEANABLE_KINDS = {tillage, planter}` (`machinery-logistics.ts:425`) (F-03).
4. **No custom-hire route**: `hire_contractor` services omit `weed` and `stone_pick`; unmapped services fall back to `haul` (F-06).
5. **Zoned completion bypasses settlement** (F-01).

## Result

Partially functional: every skipped / delayed / mistimed / wet / frozen / breakdown trigger is reachable from a public tool, but calibration, structural failure, cleaning and zoned settlement are not.
