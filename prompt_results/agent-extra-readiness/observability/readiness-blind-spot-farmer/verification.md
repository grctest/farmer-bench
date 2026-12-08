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

## Enhancement pass

Re-verified against current source:

- `careStatus` still emits `feed/water/bedding/vet/inspection` plus `pen_cleaning_due/feed_reserve_empty/water_reserve_empty` (`care.ts:402-453`).
- `herdCare` still hard-wires `enablingTool` to `husbandry_task` (`observe-views.ts:2938,3184`); the aggregate due day is still `Math.min` over reasons (`observe.ts:2770-2819`).
- `blockedCapabilities`/`alternatives` still have no producer (`observe.ts:1241-1242,1366-1367,2446-2447`).
- `husbandry_task` is still `phase: 'M/A/E'` (`animal-care.ts:344-348`); `PHASE_CODES` is `registry-types.ts:134` (the original cited `clock.ts:4`). `M/A/E` excludes night and reflection, and `get_observation` is `phase: '*'`.
- Newly established: `herdCareWithDueDay` inverts `absoluteRunDay` without the one-based `+ 1`, producing a one-day-early `dueDay` and day 0 at the year boundary (`observe.ts:2813-2819`, `calendar.ts:12,94-102`; NEW-01).

Corrected: RD-03 (wider scope, stale phase-code citation).
Added: NEW-01 (Medium).
Could not re-verify: whether a night/reflection readiness hint is actually emitted in a real session, and whether the aggregate due day misleads a real agent. Runtime not re-probed; no dispatcher probe authorized.

Grep/read queries used in the pass: `blockedCapabilities|alternatives` over `src/farmbench`; `careTool` in `observe-views.ts`; `reasons.push` in `care.ts`; `DAYS_PER_CROP_YEAR|absoluteRunDay` in `core/calendar.ts`; `M/A/E|PHASE_CODES` in `tools/registry-types.ts` and `tools/registry/animal-care.ts`; reads of `observe-views.ts:2930-3000,3100-3210`, `observe.ts:1350-1368,2420-2465,2750-2830,2960-3000,3455-3485`, `care.ts:1-60,380-480`, `animal-care.ts:320-380`, `calendar.ts:1-120`.

Evidence classes after the pass: source-verified 5 findings (4 original + NEW-01), runtime-probed 0, committed-artifact 0, historical 0.
