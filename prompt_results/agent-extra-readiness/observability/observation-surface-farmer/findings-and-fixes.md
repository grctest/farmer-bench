# Findings and fixes - observation surface

**Verdict: READY-WITH-GAPS.** The observation is broad, live and honestly
bounded; the readiness projection is the weak slice.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - Herd-care readiness maps reasons to a rejected chore id and one due day

- Evidence: `src/farmbench/engine/observe-views.ts` builds `herdCare` from
  `careStatus` (observe-views.ts:4748-4804); `src/farmbench/engine/observe.ts#herdCareWithDueDay`
  collapses every reason into one minimum due day and defaults unknown reasons
  to today (observe.ts:3793-3844); `src/farmbench/engine/care.ts#careStatus`
  emits `inspection`/`pen_cleaning_due`/`feed_reserve_empty`/`water_reserve_empty`
  (care.ts:406-438) while `CARE_TASKS` accepts `inspect`/`pen_cleaning`/`feed`/
  `water` (care.ts:18-35).
- Impact: the agent is told a chore is due but cannot tell which reason is due
  when, and the id it has is rejected by `husbandry_task`.
- Fix: publish per-reason rows with an accepted task id and due day (stage 3).

## Medium

### F2 - Readiness enabling tool is always `husbandry_task`

- Evidence: `careTool = validateRegisteredToolReference('husbandry_task')`
  (observe-views.ts:4555) applied at 4801.
- Impact: no alternative (e.g. vet call, input purchase, water fill) is named
  when a capability is blocked.
- Fix: per-reason tool mapping with alternatives.

### F3 - Capability slice omits active `bees`, `farm`, `aquaculture`

- Evidence: `domainCapabilityMap` rows (active-domains.ts:49-107) versus
  `activeDomains` (11-35).
- Fix: complete the rows.

### F4 - Named deadlines can lack an enabling tool

- Evidence: `namedDeadlines` pushes `insurance:rma:premium_due`, per-policy
  premium dues and certification expiry without a tool
  (`src/farmbench/engine/observe-alerts.ts`, observe-alerts.ts:700-758).
- Fix: map them or emit an explicit null with a reason.

### F5 - Hidden delta mode is not in the schema

- Evidence: dispatcher supports `mode: 'delta'`
  (`src/farmbench/runner/dispatcher-transcript.ts`, dispatcher-transcript.ts:97)
  while `get_observation`'s provider schema does not declare `mode`.
- Fix: declare it or remove the branch.

## Low

### F6 - No slice-completeness probe

- Evidence: no committed test compares `Observation` to `FarmState` (stage 8).
- Fix: extend the walk-the-observation test with readiness/domain assertions.

## Verified working (not findings)

- `get_observation` is registered and callable in every phase
  (`src/farmbench/tools/registry/observe.ts`).
- `pendingInputs`, `cashFlow`, `finance`, `domains` and `capacity` are published
  (observe.ts:4366-4401).
- Caching is identity-keyed with a full transcript key and bounded eviction
  (runner-internals: `cachedObservation`).
- Settlement basis separates persisted ids from projections (observe.ts:4303-4328).
