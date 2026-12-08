# Verification

## Fixed evidence setup

Seed 1 (repeat 2, 3), ruleset standard, opening scenario "standard diversified
farm", observability full, livestock detail herd, perturbation baseline,
difficulty standard, stance pragmatist, horizon 365 days (730 for year-boundary
claims). **Runtime behaviour not re-probed**; no dispatcher probe was authorized.

## Source-derived checks performed

Read in current source:

- `src/farmbench/catalog/data/equipment.json` lines 1-430, 760-1062: confirmed
  all six asset ids exist; opening fleet includes the two tractors, chisel plow
  and field cultivator; `row_crop_tractor_300` and `subsoiler` are catalog-only.
  Catalog fuel capacities: utility 70 L, 150 hp tractor 250 L, 300 hp tractor
  500 L.
- `src/farmbench/engine/machinery.ts` (full): wear, weather multipliers,
  breakdown hazard, work-rate factor, repair quotes, valuation, auction,
  cold-start, cold exposure, fuel reserve, spill state, fire damage, repair
  idempotency, neglect helpers.
- `src/farmbench/engine/machinery-system.ts` (full): the phase tick, paired-unit
  propagation, structural break, fire ignition/loss, spill settlement, yard tank
  leak, cold exposure, lay-up, scheduled maintenance, calibration consequences,
  combine loss, calibration advisories.
- `src/farmbench/engine/calibration.ts` (full): calibration kinds/intervals,
  overdue predicate, uplift constants.
- `lat.md/machinery-labor.md` (full) for design intent.

## Queries used (rg)

- `machineryNeglectUpliftPct|machineryNeglectUpliftWithLedger|scheduledMaintenance|machineMaintenanceCostCents`
- asset id alternation over `equipment.json`
- `machinery_status|calibrate_equipment|configure_machine|repair_machine|schedule_maintenance|lay_up_machine|draw_machine_from_layup|sell_machine|haul_load|clean_implement`

## Evidence-class summary

| Claim | Class |
|---|---|
| Catalog rows/fleet | source-verified |
| Wear/hazard/recovery/settlement helpers | source-verified |
| Year-boundary no-reset | source-verified structurally; runtime unverified |
| Replay/snapshot durability | source-verified for once-key guards; runtime unverified |
| Buyer refusal/collateral | unverified |
| Second-season termination | not verified (harness not run) |

## Explicit non-re-probed statements

I did not run `bun test`, lint, typecheck, `lat check`, the full check chain, a
live model provider, or a fixed-seed dispatcher probe. All numeric consequences
are reasoned from source, not observed.

## Enhancement pass

Re-verified against current `src/farmbench` (no runtime probe; seed 42 /
standard ruleset / "standard diversified farm" / 365-day identity recorded but
not executed):

- **FB-EQ01-01** - `runScheduledMaintenance` (`machinery-system.ts:2614`) still
  calls `repairMachine(machine, 100 - machine.condition, 0)` (`:2684`) and debits
  `machineMaintenanceCostCents` (`:2657`; `machinery.ts:267-273` = 2% value +
  12,000c). Confirmed.
- **FB-EQ01-02** - `regimeFuelUplift` (`machinery-system.ts:993-1031`) still
  applies tyre and till uplift; the `applyCalibrationConsequences` guard
  (`:1194-1205`) exempts only `plant`/`bale_forage`/`bale_straw`, so the
  cultivator (`:1307-1317`) and tyre (`:1401-1410`) notices stay suppressed for a
  never-calibrated machine. Corrected line refs; behaviour unchanged.
- **FB-EQ01-03** - automatic lay-up is hard-coded (`machinery-system.ts:2405`),
  charges 8,500c per machine (`:2318`, `:2457-2474`). Confirmed.
- **FB-EQ01-04** - the live factory passes no winterisation gate
  (`systems.ts:200-203`); `calibration.ts:486` requires the flag to be `true`.
  Confirmed.
- **FB-EQ01-05** - `machineryNeglectUpliftPct` (`machinery.ts:746-756`) has no
  caller; the tick uses `machineryNeglectUpliftWithLedger` (`:2002-2022`) at
  `machinery-system.ts:442`. Confirmed.

Queries used: `runScheduledMaintenance|machineMaintenanceCostCents|machineryNeglectUpliftPct|machineryNeglectUpliftWithLedger`,
`regimeFuelUplift|applyCalibrationConsequences|layUpRequested|machineWinterisationGateEnabled|publishCalibrationReadinessAdvisories`,
`TYRES_UNCALIBRATED|tyreFuelUpliftPct|PROVISIONAL_SERVICE_PARTS_RATE|PROVISIONAL_SERVICE_FEE_CENTS`,
`MACHINE_LAY_UP_COST_CENTS`, `createMachinerySystem\(`, `odometerKm`,
`machineServiceOverdue|MACHINE_SERVICE_DISTANCE_KM|machineHoursUntilService`.

Evidence classes: all enhancement claims source-verified with file:line;
runtime behaviour (seeds 1/2/3, 365/730 days) remains not re-probed.
