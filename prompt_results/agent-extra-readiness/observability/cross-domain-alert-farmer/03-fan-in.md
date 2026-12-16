# Stage 3 - Fan-in

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The merge is one expression in `src/farmbench/engine/observe.ts#buildObservation`
  (observe.ts:4678-4686): `[...allAlerts, ...cashFlowAlerts,
  ...domainObservationAlerts(state, options.seed), ...copperRiskAlerts(state)]
  .sort((l, r) => alertPriority(l) - alertPriority(r) || byId(l, r))`.
- It is live: the result is the `alerts` field returned to the agent.
- The sort comparator is total: severity rank then id by UTF-16 code units
  (`byId`, observe-alerts.ts:4687-4697), so the order is deterministic.

## What is broken or missing

- **No de-duplication at the merge**: if two feeds emit the same id (for example a zone alert also surfaced by a domain tail), both rows appear. Only `src/farmbench/providers/prompt.ts#selectPromptAlerts` collapses duplicates later (see `lat.md/providers.md#Agent observability`).
- **No cap**: the list is unbounded, so a noisy domain can inflate the observation and the prompt (the prompt then caps).
- No `source` tag on each row, so duplicates and origin cannot be attributed.
- The merge concatenates and then sorts, so stability for equal (severity, id) pairs is the sort's, not a documented rule (ids are unique per source, so ties imply duplicates).

## Fix

- Dedupe by id at the fan-in (keeping the highest severity), tag each row with its source, and cap the list with a `alertsDropped` count. Then the prompt does not need to re-derive uniqueness.
