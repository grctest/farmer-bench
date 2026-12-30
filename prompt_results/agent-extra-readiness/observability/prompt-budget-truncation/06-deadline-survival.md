# 06 — Deadline survival

## Scope

Confirm the only approaching deadline still appears in the final prompt text
after trimming (`prompts/.../12-prompt-budget-truncation-farmer.md` §3.6;
`lat.md/tools.md#Observations`, `lat.md/providers.md#Agent observability`).

## What the contract says

- `buildObservation` publishes deadlines on a 60-day horizon for named
  contract, insurance, certification, lease and compliance dates, with
  obligations/scheduled items in a 3-day horizon; overdue rows stay on the rail
  (`lat.md/tools.md#Observations`).
- On overflow `truncatePromptToFloor` keeps "at most 8 critical alerts and 8
  nearest deadlines" and the window records dropped deadline ids
  (`lat.md/providers.md#Agent observability`).

## What works

`probe-05` compares day 1 and injected day 260 on seed 1:

- **Day 1** (7 deadlines, 0 overdue): the approaching deadline
  `lease_rent:lease-rent-home_place_40-0-1` (daysUntil 0, dueDay 1,
  `enablingTool: get_upcoming_obligations`) is present in the final prompt text
  and its tool is in the tool line. All 7 deadlines are present (the floor's
  slice of 8 holds them).
- The critical JSON emitted by `truncatePromptToFloor` is parseable and carries
  `{id, daysUntil, dueDay, enablingTool}` for each retained deadline.

## What is broken or missing for an agent

- **Once ≥ 8 overdue deadlines exist, every upcoming deadline is dropped from
  the final prompt.** On seed 1 this starts around day 100:
  `probe-05` day 260 has 23 deadlines — 19 overdue (each clamped to
  `daysUntil = -7` by `observe-views.ts`, so they sort before all future rows)
  and the lone approaching deadline `tax:estimated:0:270` at daysUntil 10. The
  final prompt contains the first 8 overdue rows and **not** `tax:estimated:0:270`
  (`inPrompt: false`), nor any of the other future deadlines (`lender:line:0`
  daysUntil 15, `insurance:rma:dec10_cutoff` daysUntil 25,
  `lender:covenant:0` daysUntil 46).
- **The slice is positional, not "nearest upcoming".** `truncatePromptToFloor`
  uses `observation.deadlines.slice(0, 8)` (`prompt.ts:478-487`) on the list
  already sorted ascending by `daysUntil` (overdue = -7). Nothing protects the
  earliest non-overdue deadline from being crowded out by overdue rows, and the
  dropped future ids are not recorded in `droppedDeadlineAlertIds` (that field
  only covers dropped *alerts*).
- **The engine's 60-day named-deadline horizon is partially negated** by the
  floor cut: at day 260 the RMA Dec 10 cutoff (`dueDay 285`, 25 days out) is
  inside the horizon but absent from the prompt.
- **A deadline-bearing alert's `deadlineDay` is only kept in the floor's
  `nearestDeadlines`** (from `droppedAlertSlice`), max 8; the prompt never
  shows the alert's own message text unless it is one of the 8 critical alerts.

## Evidence

- `source-verified`: `src/farmbench/engine/observe-views.ts` deadline assembly
  (lines 7678-7715; overdue clamp to -7), `src/farmbench/providers/prompt.ts#truncatePromptToFloor`
  (lines 392-500, `deadlines: observation.deadlines.slice(0, 8)` at 478).
- `runtime-probed-seed1`: `probes/probe-03-prompt-assembly.seed1.ts`
  (untrimmed day 1), `probes/probe-05-deadline-survival.seed1.ts`.
- `time-injected-seed1-state`: `probes/probe-05-deadline-survival.seed1.ts`
  day 260 row.
- Finding reference: F2 (deadline floor drops all upcoming deadlines).

