# Verification

## What was verified

- `careStatus` computes due reasons and neglect from the care ledger (`care.ts:402-453`).
- `herdCare` reaches `Observation.readiness.herdCare` (`observe-views.ts:3131-3187`, `observe.ts:3468-3476`).
- `herdCareWithDueDay` derives one aggregate due day (`observe.ts:2770-2819`).
- `HerdCareObservation` names only `husbandry_task` as the enabling tool (`observe-views.ts:3184`).
- `blockedCapabilities`/`alternatives` have no producer (grep).
- `husbandry_task` is registered at `animal-care.ts:344` with phase `M/A/E` (`347`) and accepts the care tasks (`care.ts:22-39`).

## What was not verified

- No 365-day run or `--seed 1` dispatcher probe; runtime **not re-probed**.
- Whether a night-phase readiness hint is actually emitted in a real session (it is structural in the builder).
- Whether the aggregate due day ever misleads a real agent into missing a different chore.

## rg queries used

- `blockedCapabilities|alternatives` in `src/farmbench`
- `husbandry_task` in `src/farmbench/tools`
- `CARE_TASKS|CARE_TASK_SPECS` in `src/farmbench/engine/care.ts`
- `herdCareWithDueDay` in `src/farmbench`

## Evidence summary

All four findings are source-verified; none is runtime-probed. The readiness -> action -> feedback loop is mechanically live but imprecise.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", horizon 365 days. Runtime not re-probed.
