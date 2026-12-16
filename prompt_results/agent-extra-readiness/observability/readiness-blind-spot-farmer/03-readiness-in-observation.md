# Stage 3 - Readiness in observation

**Verdict:** WORKS-WITH-GAPS (the blind spot)
**Evidence:** source-verified; runtime-probed: none.

## What works

- `readiness.herdCare` carries `herdId`, `due` (reason strings), `neglected`,
  `withdrawalTicks`, optional `disease`, `housingHeadroom`, `beddingAgeDays`,
  `dueDay`/`dueYearIndex` and `enablingTool` (observe.ts:1926-1946;
  observe-views.ts:4748-4804; observe.ts:3793-3844).
- Rows appear only for herds that need attention (due reasons, health < 70,
  empty reserves, disease, treatments), so the list is a work queue.
- `herdCareWithDueDay` computes the due day from the persisted ledger plus the
  published interval table (`CARE_DUE_INTERVAL_DAYS`, observe.ts:3785-3791).

## What is broken or missing

- **One due day for all reasons:** `due = min(...)` across reasons
  (observe.ts:3801-3835), so the row cannot say which reason is due when.
- **Unknown reasons read as due now:** any reason not in
  `CARE_DUE_INTERVAL_DAYS` (`pen_cleaning_due`, `feed_reserve_empty`,
  `water_reserve_empty`) takes `due = Math.min(due, now)` (observe.ts:3811-3815).
- **The due reason is not an accepted chore id:** the row can say `inspection`
  or `pen_cleaning_due` while `husbandry_task` accepts `inspect`/`pen_cleaning`
  (care.ts:18-35).
- **Only bedding age is projected;** feed/water/vet ages are absent
  (observe.ts:1938-1939).
- **Blocked capability is not shown** (stage 4).

## Fix

- Emit one row per reason with `{reason, task, dueDay, dueYearIndex}` and map
  reason -> `CARE_TASKS` id; keep `dueDay` as the min for compatibility but do
  not let it replace detail.
