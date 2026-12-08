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

## Enhancement pass

Re-verified against current source in this pass: `COLD_START_DRIVER_SPEC` and `coldStartFleetTransform`
(`runner/lifecycle-drivers-environmental.ts:1949-2014`), the lens execution path
(`runner/lifecycle-drivers.ts:1699-1721`, `runner/phase-controller.ts:106-114`,
`runner/scenario-library.ts:897-911`), the `coldStartDriverCounterfactual` direct projection
(`lifecycle-drivers-environmental.ts:2064-2093`), wear/cold/breakdown uplift
(`engine/machinery-system.ts:378-448`), Night cold exposure and its cap/decay (`:2550-2593`), cold helpers and
constants (`engine/machinery.ts:181,1426-1437,1491-1542`), status projection
(`tools/registry/machinery.ts:628-768`), capability refusal
(`engine/scheduler/machine-capability.ts:266-284`) and the cold-start alert
(`engine/observe-alerts.ts:1519-1526`).

Could not be verified: actual NAV gap between arms over a season (runtime not re-probed); whether the
pre-stamped transform or the 365-day evolution dominates the delta.

Queries/reads used: `grep warm_machine|warm_up|warmUp|preheat|block_heater`, `grep coldStartRiskPct`,
`grep winterExposureEligible`, `grep isFreezingSeason` (all scoped to `src/farmbench`, `*.ts`), plus direct
reads of the files above.

Evidence-class summary: source-verified for every material claim above; no committed-artifact or
runtime-probed evidence was added; historical evidence none.
