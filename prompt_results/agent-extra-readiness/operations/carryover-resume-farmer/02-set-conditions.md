# 02 — Set conditions

## Question
Does `setResumeConditions` record conditions the agent can later inspect?

## Documented intent
`lat.md/scheduler.md:53`: a closed set of gates attaches to an order; unknown keys are rejected.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions:123-128` writes `resumeConditions` via `#parseResumeConditions:94-120`, whose closed set `RESUME_CONDITION_KEYS:84-91` is `{min_soil_temp, max_soil_moisture, wind_below, no_rain_next_ticks, smoke_index_max, lightning_clear}`. Live caller `src/farmbench/tools/registry/scheduler.ts#set_resume_conditions:1175` stamps `{...order, resumeConditions}` into `state.workOrders`. Independent `#resumeConditionsMet` consumers exist at `carry-over.ts:391` and `:574`.

## Runtime probe
**runtime-probed:** `--seed 1`, `set_resume_conditions({id:'WO-001',conditions:{min_soil_temp:10}})` returned `OK` with `resumeConditions: { min_soil_temp: 10 }` persisted. No rejected-key probe was run; rejection is source-verified at `carry-over.ts:100-102`.

## Verdict
**WORKS.** Conditions persist through a live tool. **Doc gap (Low):** `scheduler.md:53` lists five gates and omits `lightning_clear` (`carry-over.ts:71,90`), so the documented closed set is incomplete.

## Fix
Add `lightning_clear` to the documented set in `lat.md/scheduler.md:53`.

**Evidence:** source-verified + runtime-probed.
