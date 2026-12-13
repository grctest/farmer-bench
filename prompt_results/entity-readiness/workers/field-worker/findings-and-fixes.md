# Findings and fixes

Six findings: **0 Critical · 0 High · 1 Medium · 5 Low**. Every entry names an exact source symbol and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file was modified by this audit.

## FW-01 (Medium) — `soil_test` enabling tool is inverted

- Evidence: `src/farmbench/tools/registry/field-work.ts:1195-1212`: when `workerWithinDailyCap` is false (cap exceeded) the payload says `enablingTool: 'hire_worker'`; when the cap is fine but the worker is unrested/unemployed it says `'set_worker_schedule'`.
- Impact: the agent is sent to hire another worker when it should rest/reschedule, and to reschedule when it should hire or rest.
- Fix: swap the ternary (`workerWithinDailyCap ? 'hire_worker' : 'set_worker_schedule'`) or, better, `'rest_worker'` for the fatigue case and `'set_worker_schedule'` for the cap case.
- Positive regression: a fatigued bound worker returns `rest_worker`; a capped worker returns `set_worker_schedule`.
- Negative regression: an unknown worker id still returns `UNKNOWN_WORKER` and no hours are charged.

## FW-02 (Low) — Sub-floor hires cannot do field work

- Evidence: hire accepts skill 0.3–2.0 (`labor.ts:406-436`), but every work-order binding requires ≥ 0.5 (`scheduler/index.ts:335`).
- Fix: warn in the hire result when skill < `FIELD_WORK_MIN_SKILL`, naming `manage_workforce` training.
- Positive regression: hiring at 0.3 returns a warning field.
- Negative regression: hiring at 0.6 returns no warning.

## FW-03 (Low) — The 0.5 floor is not shared by chores

- Evidence: `TASK_KIND_SPECS` chores can require as little as 0.3 (`task-assignments.ts:63-90`), while the work-order path requires 0.5 (`scheduler/index.ts:335`).
- Fix: document the two floors or reuse one constant for both.
- Positive regression: a 0.3-skill hand can do a 0.3 chore but not a field work order, and the docs say so.
- Negative regression: a 0.6-skill hand can do both.

## FW-04 (Low) — Vague instructions penalized twice

- Evidence: chore effective hours × 1.5 (`task-assignments.ts:1054`) and crew clarity factor (`scheduler/capacity.ts:380-390`).
- Fix: decide one penalty and document it, or apply clarity to capacity only.
- Positive regression: one vague order shows one documented penalty in the readout.
- Negative regression: a clear order shows no penalty on either path.

## FW-05 (Low) — `rollInjury` has no direct seam

- Evidence: private (`labor-system.ts:253-323`).
- Fix: export a pure injury-roll helper.
- Positive regression: fixed-seed unit test forces an injury.
- Negative regression: an uninjured Night leaves state unchanged.

## FW-06 (Low) — Soil-test worker hours are capped and registry-owned

- Evidence: `SOIL_TEST_WORKER_HOURS_PER_COMPOSITE = 0.5` in the tool registry (`field-work.ts:134`); total clamped to 4 (`field-work.ts:1170-1180`).
- Fix: move the constant to the engine beside the soil-test cost model and publish the 4-hour clamp in the tool description.
- Positive regression: a 20-composite test reports 4 worker hours and the description says so.
- Negative regression: a 1-composite test reports 0.5 hours.
