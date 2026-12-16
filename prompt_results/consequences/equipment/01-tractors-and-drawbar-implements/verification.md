# Verification - tractors and drawbar implements

## Source-derived checks (performed)

- `equipment.json`: six scoped ids exist with the hp/tank/width values quoted in
  the README; `starting_fleet` contains the four opening units and not the
  300 hp tractor or subsoiler.
- `scenario.ts#buildStartingState` (lines ~587-640): opening machines stamp
  `winterExposureEligible: true`, `fuelGrade: 'summer'`, `fuelTankL` from the
  catalog capacity, and an invariant asserts `resaleValueCents` never exceeds
  the condition-adjusted catalog anchor.
- `scheduler/machine-capability.ts#machineCapabilityVerdict`: refuses
  out-of-service, expired-lease, laid-up, grounded, undelivered, overdue-service
  and cold-start/fuel-empty units; requires a mounted implement for till/roll/
  weed; rejects an underpowered power unit for a bound implement
  (`IMPLEMENT_INCOMPATIBLE`); requires the attachment itself to be serviceable.
- `machinery-system.ts`: paired-unit pause, frozen-ground pause, structural
  break curve, fire ignition and once-keyed loss, calibration consequences,
  service pass, lay-up, cold exposure, lease repossession, spill settlement,
  yard-tank leak, odometer.
- `machinery.ts`: wear cap, breakdown caps, repair quote record, idempotent
  repair, sale quote, auction settlement.

## Positive/negative scenarios (source-derived expectations)

- N: bind chisel plow (150 hp) to utility tractor (75 hp) -> expect
  `IMPLEMENT_INCOMPATIBLE`; P: bind to 150 hp tractor -> activation allowed.
- N: skip cultivator-depth calibration -> `CULTIVATOR_DEPTH_UNCALIBRATED` and
  +3% draft fuel on till; P: calibrate -> notice stops.
- N: break implement mid-order -> order paused, notice; P: repair -> resumed ids.
- N: freeze night without lay-up -> condition loss; P: lay up -> no loss.

## Replay / year-boundary assertions

- No day-365 reset of condition, engine hours, odometer, calibration ordinals,
  service clocks, compaction, deep compaction, rooting depth, residue or
  seedbank (no reset writer found).
- `deepCompactionCarryover` is advisory (0.9/year, clamped); the persisted value
  itself is retained unchanged across the boundary.
- F-01-01 shows the lay-up cover extends past the boundary while capacity does
  not - the one year-boundary inconsistency found.

## Explicit non-re-probed statement

Runtime was **not** re-probed. No fixed-seed dispatcher probe was authorized;
no tests, lint, typecheck, `lat check`, full check chain or live provider was
run. Every verdict is source-verified only; success of a dispatcher path is not
claimed.
