# Stage 4 - Id-sort semantics

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- After selection, notices are sorted with `byId` (observe-views.ts:5209-5212), which is
  `src/farmbench/core/canonical.ts#compareCodeUnits` via
  `src/farmbench/engine/observe-alerts.ts#byId` (observe-alerts.ts:4687-4697) -
  raw UTF-16 code units, never `localeCompare`.
- The same order is used for alerts and events, so the published view is stable
  across machines and ICU versions (`lat.md/design-decisions.md#Hash order`).
- Because the sort is total and deterministic, the agent's view does not
  reshuffle between identical states.

## What is broken or missing

- Sorting by id means the *last-100* selection is then displayed in id order,
  not recency order; an agent scanning the top of the list sees the
  lexicographically smallest ids, not the newest. With `NOTICE-` prefixed ids
  this is stable but not chronological.
- Ids embed the base string, so sorting groups by notice family, which can bury a
  one-off critical notice among many same-family rows.

## Fix

- Keep the id sort for hashing stability but publish an explicit `day`/`phase`
  on each row (already present) and consider a secondary presentation sort by date for the agent view, or document that id order is intentional.
