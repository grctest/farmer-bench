# Stage 3 - Readiness visibility

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `readiness.crew` is the worker readiness list with pay-ramp projection
  (observe.ts:4624-4631; `src/farmbench/engine/observe-views.ts` crew rows
  around observe-views.ts:4685-4747), carrying role, skill, fatigue,
  certifications, duties and qualification.
- `readiness.herdCare` is built from `careStatus` for every herd with any due
  reason, low health, empty feed/water reserve, disease or treatments
  (observe-views.ts:4748-4804), so readiness is not hidden in state.
- `herdCareWithDueDay` adds `dueDay`/`dueYearIndex` from the persisted care
  ledger (observe.ts:3793-3844).
- `readiness.delegationPolicies` appears when policies exist
  (observe.ts:4633-4636).

## What is broken or missing

- **Reason collapse:** every due reason is folded into one minimum `dueDay`
  (observe.ts:3801-3835). If `feed` is due tomorrow and `vet` in six days, the
  row shows one day. Reasons not in `CARE_DUE_INTERVAL_DAYS` default to
  `due = now` (observe.ts:3811-3815), so `pen_cleaning_due`,
  `feed_reserve_empty` and `water_reserve_empty` all read as due today.
- **Reason vocabulary mismatch:** readiness reasons are
  `feed`, `water`, `bedding`, `vet`, `inspection`, `pen_cleaning_due`,
  `feed_reserve_empty`, `water_reserve_empty` (care.ts:406-438), while
  `husbandry_task` accepts `CARE_TASKS` with `inspect` and `pen_cleaning`
  (care.ts:18-35). The id the agent reads is rejected as an action.
- **Generic enabling tool:** `enablingTool` is always `husbandry_task`
  (observe-views.ts:4555, 4801), so a blocked capability gets no specific
  alternative.
- Only `beddingAgeDays` is projected as extra detail (observe.ts:1938-1939,
  observe-views.ts:4781); feed/water/vet ages are not.

## Fix

- Publish one row per due reason: `{ reason, task, dueDay, dueYearIndex,
  enablingTool }`, mapping readiness reason -> accepted `CARE_TASKS` id (for
  example `pen_cleaning_due` -> `pen_cleaning`, `inspection` -> `inspect`,
  reserve-empty -> `feed`/`water`). Keep the aggregate `dueDay` for
  compatibility but do not let it replace the per-reason detail.
