# Stage 5 - Deadline slice

**Verdict:** WORKS-WITH-GAPS

**Question:** does `buildObservation` merge both horizons into deadlines without
dropping the long ones?

## What works

- `src/farmbench/engine/observe-views.ts#buildObservationTail` assembles the slice
  at `observe-views.ts:5120-5150`: the near-term obligations/scheduled rows
  (5121-5128), all named rows inside the horizon (5129), and the always-present
  RMA Dec 10 fallback (5130-5147). The long rows are spread in, not replaced, so
  the 60-day list survives the merge.
- The slice is deterministically sorted by `daysUntil` then id (5148-5150), so a
  replay orders it identically.
- `src/farmbench/engine/observe.ts#buildObservation` adds the forced-window
  deadline from `forcedWindowDeadline` (`observe.ts:4287-4307`) and publishes the
  merged array as `Observation.deadlines` (`observe.ts:4688`).
- A disjointness check keeps advisory projections out of the persisted deadline id
  set (`observe.ts:4308-4329`), so a projection cannot be mistaken for a
  settlement input.
- The slice is rebuilt from state every round (`cachedObservation`,
  `observe.ts:4719`), so a state mutation produces a fresh slice.

## What is broken or missing

- **No deduplication.** The same economic obligation can appear twice: global
  RMA rows plus per-policy RMA rows; `obligation:<id>` plus
  `lease_rent:obligation-<id>`. There is no id or semantic dedupe anywhere in
  5120-5150.
- **No cap and no dropped count.** The array grows with every policy, lease,
  contract and stale row; unlike notices (`MAX_OBSERVED_NOTICES = 100`,
  `observe-views.ts:30`) and opportunities (8) there is no bound. The only bound
  is the 8-deadline prompt floor applied later
  (`src/farmbench/providers/prompt.ts:464`).
- **Stale rows sort first.** Because the named rows are clamped to `-7` rather
  than removed, they precede every future row in the ascending sort. In the full
  observation the agent reads them first, and in the truncated prompt they consume
  the eight retained slots.
- **`overdue` is produced but not typed.** `observe-views.ts:5117` spreads
  `overdue: true` into the row, but `DeadlineObservation`
  (`observe.ts:2072-2093`) has no such field, so the prompt projection drops it
  and only `daysUntil < 0` remains as a signal.
- **The prompt projection drops the due year.** `truncatePromptToFloor`
  (`providers/prompt.ts:464-471`) keeps `id`, `daysUntil`, `dueDay` and
  `enablingTool` only. A next-year row (e.g. lease rent due day 1 surfaced in
  December from `obligations-night.ts:223-252`) reads as due day 1 with no year.
- **Planting-window deadlines bypass the slice entirely.** They exist as
  `DeadlineObservation`s (`src/farmbench/tools/work-order-planning.ts:306-338`)
  and are exposed by `get_upcoming_obligations` as `planningDeadlines`
  (`finance.ts:1171`, 1179), but `buildObservation` never merges them, so the
  agent does not see them in the per-round observation.

## Fix

- Deduplicate semantically (one id per economic obligation, or merge by
  kind + due date + source id) and cap the slice nearest-first with an explicit
  `deadlinesDropped` count.
- Apply the overdue fix from stage 4 so stale rows cannot lead the sort.
- Add `overdue` and keep `dueYearIndex` in the prompt projection.
- Decide whether planting windows belong in the observation; if not, say so in
  the tool description rather than only in `planningDeadlines`.

## Evidence chain

`obligationDeadline`/`scheduledDeadline` (`observe-alerts.ts:346`, `546`) +
`namedDeadlines` (`590`) -> `buildObservationTail` (`observe-views.ts:4896`,
merge 5120-5150) -> `buildObservation` (`observe.ts:4013`, forced merge 4287-4307,
publish 4688) -> `Observation.deadlines` (`observe.ts:3433`).
