# Stage 2 - Plan baseline

Prompt stage 2: trace `recordFarmPlan`; does the first whole-farm plan persist
as a real, queryable baseline?

## What works

`recordFarmPlan` (`src/farmbench/engine/farm-plan.ts:94-157`) is a real state
writer, not a notice:

- Rejects negative or non-safe-integer money with `VALIDATION_ERROR`
  (`99-108`) and invalid acreage entries (`122-128`).
- Allows exactly one plan per crop year: a second same-year filing without
  `amend: true` is refused, and `amend: true` without a prior plan is refused
  (`109-118`).
- Caps retained plans at `MAX_FARM_PLANS` = 12 (`41`, `119-121`;
  `lat.md/runner-scripts.md:81`).
- Appends a `FarmPlan` with a year-scoped id, `filedYearIndex`/`filedDay`, the
  caller's money and acreage assumptions, and (on amendment) a monotonic
  `revision` plus `supersedes` (`129-145`), then writes it into
  `extendedSystems.farmPlan.plans` (`146-156`).

Live caller chain: `record_farm_plan` tool (`tools/registry/farm-plan.ts:22-59`,
call at `39`) -> `recordFarmPlan`. The state seam is declared by module
augmentation (`farm-plan.ts:44-48`) and travels with `FarmState` through every
persistence and snapshot path.

Queryability:

- `get_farm_plan_status` reads the plans and `latestFarmPlan`
  (`tools/registry/farm-plan.ts:100-120`).
- `get_farm_plan_variance` compares a plan with the year's ledger
  (`64-98`) through `farmPlanVariance` (`farm-plan.ts:172-201`).
- Observation projects `farmPlan` every round (`observe.ts:3344`, `3674`).
- Alerts fire on an unfiled year or an amendment (`farm-plan.ts:227-253`,
  `observe-alerts.ts:2795`).

The plan is not purely cosmetic: `farmPlanFiled` feeds credit decisions
(`tools/registry/finance-credit.ts:260-264`,
`tools/registry/finance.ts:1172-1176`), which is consistent with the doc's
"never changes scoring" (`lat.md/runner-scripts.md:79`).

## What is broken or missing

1. **A refused re-plan gives no recovery hint (MP-05).** The tool returns
   `{ state, code: 'PRECONDITION_FAILED', data: {} }`
   (`tools/registry/farm-plan.ts:57`) for both "amend without a plan" and
   "second plan without amend". The agent is told nothing about
   `amend: true`, which is the documented recovery
   (`lat.md/runner-scripts.md:81`). Compare the file's own pattern: other
   refusals in the engine carry `enablingTool` or a reason.
2. **Variance re-derives absolute-day arithmetic (MP-06).**
   `farmPlanVariance` defines a local `absoluteDay = year * 365 + day`
   (`farm-plan.ts:180-182`) instead of the documented single authority
   `absoluteRunDay` (`src/farmbench/core/calendar.ts:94-102`,
   `lat.md/simulation.md:47`). The values happen to match, but a second
   formula for the same coordinate is exactly the drift the docs warn about.
3. **No baseline snapshot beyond the plan record.** The plan stores the
   caller's assumptions but not the farm state or NAV at filing time, so
   "re-baseline" means "supersede the record", not "re-baseline from a
   captured state". That is the documented design (`FarmPlanInput` is entirely
   caller-supplied), but it limits what an auditor can reconstruct later.

## Fix

- Return a structured refusal for the re-plan case:
  `{ code: 'PRECONDITION_FAILED', data: { reason: 'plan already filed for this year', enablingTool: 'record_farm_plan', amend: true } }`.
- Replace the local `absoluteDay` with `absoluteRunDay` from
  `core/calendar.ts` (or `janDayOfYearFromRunDay` where the window is a date
  range).
- Optionally stamp `navCents` and `stateHash` on the plan record so a later
  variance read can tell what the baseline actually was.
