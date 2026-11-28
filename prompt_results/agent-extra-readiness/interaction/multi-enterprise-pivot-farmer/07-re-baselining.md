# Stage 7 — Re-baselining

**Status: WORKS.** A second same-year plan supersedes the first as queryable baseline.
*Evidence: runtime-probed + source-verified.*

`farm-plan.ts#recordFarmPlan` stamps `revision: (previous.revision ?? 0) + 1` and
`supersedes: previous.id` (141-142); `latestFarmPlan` (204-220) prefers the highest
revision for the year. *source-verified.*
Seed-1 probe: after `amend:true`, plan 2 had `revision:1`, `supersedes:'FARMPLAN-0-1'`,
and `latestFarmPlan` returned `{id:'FARMPLAN-0-2', note:'revised', revision:1,
supersedes:'FARMPLAN-0-1'}`. *runtime-probed.*

The re-baseline is observable in one view because `Observation.farmPlan` is now populated
(`observe.ts:2385,2542`). No defect at this stage.
