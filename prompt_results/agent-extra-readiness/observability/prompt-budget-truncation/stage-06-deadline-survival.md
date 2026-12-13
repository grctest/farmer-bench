# Stage 6 - Deadline survival

Does the only approaching deadline still appear in the final prompt text?

## Contract

A busy late-season prompt must not drop the due date the agent has to act on
(`lat.md/providers.md#Agent observability`: critical fields survive truncation).

## What the source shows (verified)

- There is **no `deadlines` trim step** in `trimSteps`
  (`src/farmbench/providers/prompt.ts:693-867`), so the deadline slice is never
  cut by the ordered trim chain.
- The hard floor appends `deadlines: observation.deadlines.slice(0, 8)` with
  `daysUntil`, `dueDay` and `enablingTool` (`prompt.ts:461-468`), plus
  `nearestDeadlines` from dropped deadline alerts (`:426-433,470`).
- Deadline-bearing alerts beyond the 25-alert cap are floored in (up to 8,
  `:702-740`).
- Deadlines are built nearest-first: the deadline array is sorted by
  `daysUntil` then id (`src/farmbench/engine/observe-views.ts:4496-4498`).

## Defect

- **PB-05 (Low)** - `publishedDeadlines = [...deadlines, ...forcedDeadline]`
  appends the forced-liquidation deadline **after** the sort
  (`src/farmbench/engine/observe.ts:3591-3611`). The forced-window deadline is
  due today (`daysUntil` 0, `src/farmbench/engine/scoring.ts:1859-1899`) and is
  the most urgent one, yet with 8+ ordinary deadlines it falls outside
  `slice(0, 8)` in the floor payload. The same 8-item cap bounds the alert
  deadline floor.

## Verdict

**The only-deadline case survives; the most urgent deadline can be the one cut when many exist.**
