# Findings and fixes - readiness detail

**Verdict: READY-WITH-GAPS.** Readiness is live and state-derived, but the herd-care row cannot be acted on as published.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Readiness reason ids are not accepted chore ids

- Evidence: `src/farmbench/engine/care.ts#careStatus` emits `inspection`,
  `pen_cleaning_due`, `feed_reserve_empty`, `water_reserve_empty` (care.ts:406-438);
  `CARE_TASKS` accepts `inspect`, `pen_cleaning`, `feed`, `water` (care.ts:18-35);
  the row is published by `src/farmbench/engine/observe-views.ts` (4748-4804).
- Impact: copying a reason into `husbandry_task` is a validation error; the agent
  must guess the translation.
- Fix: map every reason to one or more accepted tasks and publish the mapping.

### F2 - All reasons collapse into one due day

- Evidence: `src/farmbench/engine/observe.ts#herdCareWithDueDay` takes the minimum
  and defaults unknown reasons to "now" (observe.ts:3793-3844).
- Impact: "which chore is due when" is unrecoverable; several reasons always read as due today.
- Fix: per-reason due rows.

### F3 - Alternatives are declared but never emitted

- Evidence: `blockedCapabilities`/`alternatives` on `HerdCareObservation`
  (observe.ts:1943-1945) have no producer in observe-views.ts (grep finds only
  type declarations); owner alternatives do come from `ownerStatusPayload`.
- Impact: a blocked chore is a dead end despite the type promising an alternative.
- Fix: populate from the refusal gate with concrete alternative tools.

## Medium

### F4 - Enabling tool is always `husbandry_task`

- Evidence: `careTool = validateRegisteredToolReference('husbandry_task')`
  (observe-views.ts:4555) applied at 4801.
- Fix: per-reason tools (vet, input purchase, water fill, delegation).

### F5 - Never-inspected herd has no `inspection` reason

- Evidence: `lastInspectionDays !== null` guards the reason (care.ts:426-428).
- Fix: treat a missing inspection record as overdue.

### F6 - Reservation reasons survive the action

- Evidence: `feed_reserve_empty`/`water_reserve_empty` (care.ts:433-438) persist until reserve refill; `husbandry_task` result does not return readiness.
- Fix: return post-action reasons plus the refill tool when a reserve is the cause.

## Low

### F7 - No readiness-to-action probe

- Evidence: no committed test maps reasons to tasks or asserts alternatives (stage 8).
- Fix: add the unit/scripted probe described in stage 8.

## Verified working (not findings)

- `careStatus` is ledger-derived and shared with welfare (care.ts:400-456).
- `herdCare` reaches the observation only for herds needing attention
  (observe-views.ts:4748-4757).
- Crew readiness is rich and stable (observe-views.ts:4640-4747).
- Care actions settle bounded records and update the ledger (care.ts,
  MAX_CARE_TASK_RECORDS; `careTaskClaimedThisTick`).
