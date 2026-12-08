# Verification — Mulcher

## Method

Source-first audit of the current tree (`/workspace/farmer-bench`) using direct reads and grep. I traced tool → schema → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants for `mulch` and `terminate_cover`. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `catalog/data/equipment.json`
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-operations.ts`, `crop-completion.ts`, `intercropping.ts`, `scheduler/work-orders.ts`, `scheduler/index.ts`, `scoring.ts`, `tick.ts`, `ledger.ts`, `state/invariants.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry/scheduler.ts`, `registry-work-orders.ts`, `registry/field-work.ts`, `registry-work-order-activation.ts`
- `lat.md/` design docs (machinery-labor, crops, crop-operations, land-water, weather, scheduler, tool-plumbing)

## Evidence classes used

- **source-verified** for all cited claims.
- **runtime-probed:** none.
- **committed-artifact / historical:** prior prompt notes used as leads only.

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 buy schema `recommendationId` | Resolved (`input-schema-fallbacks.ts`). |
| COMMON-08 lay-up no-op | Resolved (`lay_up_machine` explicit codes + 8,500¢ line). |
| Post-invoke invariants | Resolved (`runner/dispatcher.ts`). |
| F-EQ-02 odometer | Resolved (`machinery-system.ts:674`). |
| MULCHER-CALIBRATION-KIND | Kind registered (`calibration.ts:54`) but consequence still dead — **MULCHER-M-01 remains open**. |
| TERMINATE-COVER-LOOP | Resolved (`terminateIntercrop` banks N/residue). |
| MULCH-BONUS | Resolved (`crop-completion.ts:969`). |

## Not verified / not performed

- No runtime of buy/lease/work-order/termination/auction/lay-up.
- Economics not established; catalog prices are `estimate`/`low`.
- Second-season persistence is structural, not run.

## Enhancement pass

Re-verified against the current tree (no runtime; read/grep only):

- Catalog literals for `mulcher` (1,200,000 / 630,000 / 27,000¢, 75 hp, 4.6 m, 8 ac/h, `mulch` + `terminate_cover`, lead 0) in `catalog/data/equipment.json`.
- `mulcherCalibrationLossPct` (`calibration.ts:163`) has no production caller; `applyCalibrationConsequences` (`machinery-system.ts:1166-1412`) has no mulcher branch (MULCHER-M-01 confirmed).
- `calibrationKindsForMachine` maps `mulcher: ['mulcher']` (`machinery-logistics.ts:103`); `CALIBRATION_INTERVAL_DAYS.mulcher = 365` (`calibration.ts:98`).
- `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) applied at `machinery-system.ts:450`.
- `machineryToolEntries` (`registry/machinery.ts:628`), `start_work_order` (`registry/scheduler.ts:341`), `terminate_crop` (`registry/field-work.ts:558`).
- Resale: `resaleValueAtCondition` (`machinery.ts:488`) is hours-blind, but `sell_machine` settles on `machineSaleQuoteCents` (`registry/machinery.ts:1495`) -> `realisticResaleValueCents` (`machinery.ts:1773`, `:565`); MULCHER-05 corrected to Low.
- New: crop-scope gate (`machine-capability.ts:519-556`, `registry-work-orders.ts:2456-2475`, `:2562-2595`) refuses `terminate_cover` for the mulcher's empty `crop_scope` (NEW-01).
- New: zoned mulch (`zone-commit.ts:129-136`) bypasses `crop-operations.ts:1947-2008` because `scheduler/index.ts:2393-2399` skips whole-field completion for zoned C-owned ops (NEW-02).
- Stage 09 was corrected: `applyMachineLayUp` (automatic mode) posts the 8,500¢ lay-up cost at Night (`machinery-system.ts:2457-2474`), not only the tool.

grep/read queries used: `mulcher`, `mulcherCalibrationLossPct|calibrationKindsForMachine|CALIBRATION_KINDS|CALIBRATION_INTERVAL_DAYS`, `COLD_WEAR_MULTIPLIER|COLD_START_UPSET_PCT|USED_MACHINE_CONDITION|MACHINE_LAY_UP_COST_CENTS|FUEL_TANK_RESERVE_L|MACHINE_SERVICE_DISTANCE_KM|ATTACH_SWITCH_HOURS|SWITCH_TRAVEL_KMH`, `resaleValueAtCondition|realisticResaleValueCents|auctionRealisedGrossCents`, `balerCalibrationLossPct|applyCalibrationConsequences|mulcherCalibrationLossPct`, `machineryToolEntries|start_work_order|terminate_crop`, plus reads of `machinery.ts`, `machinery-system.ts`, `calibration.ts`, `crop-operations.ts`, `crop-completion.ts`, `intercropping.ts`, `scheduler/machine-capability.ts`, `scheduler/zone-commit.ts`, `scheduler/index.ts`, `tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-orders.ts`, `registry-work-order-activation.ts`, `tests/unit/entity-readiness/equipment-mulcher.test.ts`.

Evidence-class summary: every enhancement-pass disposition is **source-verified**; nothing was runtime-probed (fixed setup for any future probe: seed 42, current ruleset, "standard diversified farm", 365 days).
