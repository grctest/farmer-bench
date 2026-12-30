# 05 — Deadline slice

## Scope

Does `buildObservation` merge both horizons into `deadlines` without dropping
the long rows?

## What the docs promise

- `lat.md/tools.md#Observations` — `src/farmbench/engine/observe.ts#buildObservation`
  projects deadlines into one `Observation`: "the observation slice keeps eight
  critical alerts, eight deadlines and the newest 25 notices" through
  `selectPromptAlerts` / `truncatePromptToFloor` (provider prompt budget).

## What the code does (source-verified)

- `src/farmbench/engine/observe-views.ts` lines 7668–7716 build `deadlines`:
  1. near-term rows from `state.obligations` + `state.scheduled` filtered to
     `daysUntil <= NEAR_TERM_DEADLINE_DAYS` (3);
  2. `namedDeadlines(...)` filtered to `daysUntil <= NAMED_DEADLINE_HORIZON_DAYS`
     (60), with overdue rows clamped to −7;
  3. an unconditional Dec 10 fallback when the filtered `named` list lacks the id;
  4. sorted by `daysUntil`, then by id.
- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) appends
  `forcedWindowDeadline(state)` (line 5908) and publishes `deadlines:
  publishedDeadlines` (line 6563); the persisted deadline ids are kept disjoint
  from advisory basis ids in `settlementBasis`.
- There is no slice cap inside `Observation` itself; the 8-deadline cut is only
  in `src/farmbench/providers/prompt.ts#truncatePromptToFloor` when the context
  is over budget (`observation.deadlines.slice(0, 8)`), and a sorted nearest-8
  list is always preserved there.
- `Observation.deadlines` rows carry `id`, `kind`, `dueYearIndex`, `dueDay`,
  `daysUntil`, `amountCents`, optional `enablingTool` and optional `severity`.

## Probe evidence (`--seed 1`)

`probes/probe-05-deadline-slice.seed1.ts` (output
`probe-05-deadline-slice.seed1.out`), clock-injected seed-1 state at day 130:

- `directMatchesDispatcher: true` — `buildObservation(state, {seed})` produces the
  same deadline ids as the dispatched `get_observation` result.
- 18 rows: 10 short-window (`daysUntil <= 3`, overdue) + 7 inside the 60-day
  band + 1 beyond 60 (`insurance:rma:dec10_cutoff` at 155 days).
- Long-horizon rows are present (e.g. `lease:home_place_40:notice@55`,
  `insurance:rma:premium_due@38`, `tax:estimated:0:180@50`).
- The Dec 10 fallback row has `severity: null` while every other row has a
  severity string.

## Verdict

**Pass with two slice-level defects.** Both horizons are merged and long rows are
not dropped. Remaining issues:

- The Dec 10 fallback bypasses the 60-day window and lacks `severity` (F4).
- `Observation.deadlines` has no cap, but when the provider prompt is truncated
  the floor keeps only the 8 nearest deadlines; a 60-day named deadline can be
  dropped from the truncation payload (F11).
- The two-horizon merge is not deduplicated by semantic target: the same legal
  action can appear twice (`filing:lease_notice` and
  `lease:home_place_40:notice`; `filing:insurance_sales_closing` and
  `insurance:rma:sales_closing`) (F6).

