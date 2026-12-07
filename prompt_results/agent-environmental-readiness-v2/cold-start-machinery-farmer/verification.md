# Verification

## What was verified

- Tool registration and handler for `get_machinery_status`, `refuel`, `lay_up_machine`, `unlay_machine`.
- Freezing predicate and its consumers (machinery Night pass, status, gelling notice, cold exposure, dispatch).
- Cold-start constant/helper, winter-diesel stamping, `COLD_START_REFUSED`.
- Wear multipliers (`COLD_WEAR_MULTIPLIER`, mud/frozen terrain) and the per-pass cap.
- Breakdown uplift, roll and downtime writes.
- Night lay-up and cold-exposure passes and their call sites.
- The `cold_start` counterfactual specification.

## What was not verified

- No runtime probe, no model provider, no `bun test`, no check chain.
- Actual NAV of the 365-day lens (not re-probed; and the spec shows it is one phase).
- Real dispatcher path success for any tool (source arithmetic can prove impossibility, not success).

## Queries used (scoped to `src/farmbench`, include `*.ts`)

- `isFreezingSeason|coldStartFailureRisk|COLD_START_UPSET_PCT|COLD_WEAR_MULTIPLIER|applyMachineWear|breakdownHazard`
- `winter_diesel|warm|winterDiesel|lay_up_machine|refuel_machine`
- `winterExposureEligible`
- `machineLaidUpForYear`
- `applyMachineLayUp|applyMachineColdExposure|applyFuelColdNotice`

## Evidence summary

Primary evidence is source-verified at the cited lines. No committed artifact was used for this lens beyond the
prompt's own notes. The strongest positive evidence is that cold is enforced at dispatch and in the Night wear
pass; the strongest negative is the one-step counterfactual.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, runtime not re-probed.
