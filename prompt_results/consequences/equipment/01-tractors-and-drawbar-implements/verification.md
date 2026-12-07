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
