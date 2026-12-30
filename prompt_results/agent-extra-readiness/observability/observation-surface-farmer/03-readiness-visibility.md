# 03 — Readiness visibility

## Contract

`lat.md/tools.md#Observations` promises:

- a compact `readiness` view reporting each employed hand's role, skill,
  fatigue and certifications, alongside per-herd care-due reasons, so
  delegation and daily chores do not need hidden-state lookups.
- "per-herd care-due reasons" should let the agent decide which chore to do.

`lat.md/livestock.md#Livestock and apiary#Herds` says
`get_herd_status` publishes each herd's ledger-derived care ages, neglect flag
and reasons from `src/farmbench/engine/care.ts#careStatus`.

## What works

- `Observation.readiness` is populated at seed 1: `probe-01-start-surface.seed1.out`
  shows `readiness.herdCare[0]` with `herdId: 'H-001'`, `due:
  ['feed_reserve_empty','water_reserve_empty']`, `neglected: false`,
  `healthPenaltyPerDay: 0`, `withdrawalTicks: 0`, `enablingTool:
  'husbandry_task'`.
- After `husbandry_task` `feed`, the observation drops `feed_reserve_empty`
  from `due`; after `water`, the row disappears (probe 02).
- Crew readiness reaches the observation after hiring:
  `probe-02-inputs-readiness-cash.seed1.out` shows the hired `W-1` with
  role, skill, fatigue, certifications, manager, morale, performance, pay,
  shift, qualified operations and blocked/alternative capabilities.
- Both rows are derived from live state (`src/farmbench/engine/observe-views.ts`
  `crewReadiness`/`herdCare` build) and the observation assembly at
  `src/farmbench/engine/observe.ts:6491`.

## What is broken or missing for an AI agent

### F-01 (High) — per-reason due dates collapse into one `dueDay`

`src/farmbench/engine/observe.ts#herdCareWithDueDay` walks `row.due` and keeps
only the single minimum candidate due day; it returns one `dueDay`,
`dueYearIndex`, `overdueDays`, `daysUntilDue` and one `lastDone`.
`HerdCareObservation` (`src/farmbench/engine/observe.ts:2820`) has `due`
(strings) plus one `beddingAgeDays` — no per-reason date.

Probe 03 builds a seed-1 herd at day 20 with four due reasons on different days
(feed due day 18, water 19, bedding 17, inspection 15; plus `pen_cleaning_due`
whose interval is not in `CARE_DUE_INTERVAL_DAYS`):

```
careStatusReasons: ['feed','water','bedding','pen_cleaning_due','inspection']
observedHerdCareRow.dueDay: 15
observedHerdCareRow.lastDone: { reason: 'inspection', day: 1 }
observedHerdCareRow.overdueDays: 5
```

So the agent is told a chore is due "5 days overdue" but cannot tell which of
the five reasons is due when, nor that `feed`/`water`/`bedding` are also due.
Reasons with no interval entry are treated as due *today* (`due = Math.min(due,
now)`), and are silently masked whenever another reason has an earlier date.

### F-02 (High) — published care reasons are not valid `husbandry_task` task values

`careStatus` emits `inspection`, `pen_cleaning_due`, `feed_reserve_empty` and
`water_reserve_empty`. `CARE_TASKS` in
`src/farmbench/engine/care.ts` accepts `inspect`, `pen_cleaning`, `feed` and
`water`. Probe 09 passes the reason straight to `husbandry_task.task`:

- `feed_reserve_empty` → `VALIDATION_ERROR`
- `inspection` → `VALIDATION_ERROR`
- `pen_cleaning_due` → `VALIDATION_ERROR`
- `feed` / `inspect` / `pen_cleaning` → `OK`

`HerdCareObservation.enablingTool` names only `husbandry_task`, with no action
field, so a text-only agent has no machine-readable bridge between the reason
and the task it must call.

### F-04 (Medium, part) — `readiness.crew` has no tool hint

Crew readiness is actionable (hire/fire/train/limit hours) but probe 06 shows
no `enablingTool` anywhere under `readiness`. The only link is the
`crewHint` string at the top level, which is prose.

## How to fix

- Extend `HerdCareObservation` with a per-reason projection, computed at the
  same place `herdCareWithDueDay` runs:
  ```ts
  readonly reasons: readonly {
    readonly reason: string;
    readonly task: string;          // CARE_TASKS value
    readonly dueYearIndex: number;
    readonly dueDay: number;
    readonly daysUntilDue: number;
    readonly overdueDays: number;
    readonly lastDone: { yearIndex: number; day: number } | null;
    readonly enablingTool: string;
  }[];
  ```
  Keep the existing scalar `dueDay` as the earliest for compatibility, but
  derive it from the new array rather than the current single-`consider` loop.
- Map each `careStatus` reason to its task in one table owned next to
  `CARE_TASKS` (`feed_reserve_empty` → `feed`, `water_reserve_empty` →
  `water`, `pen_cleaning_due` → `pen_cleaning`, `inspection` → `inspect`,
  `vet` → `vet`, `bedding` → `bedding`), and use it for both `herdCare` and
  `get_herd_status`.
- Add an enabling tool (and structured `workerId`/`action`) to the crew row
  when a hand is blocked, e.g. `manage_workforce`.
- Add a regression test that builds a herd with two different care stamps and
  asserts two entries in `readiness.herdCare[0].reasons` with distinct due days.

## Evidence

| Claim | Evidence |
|---|---|
| Readiness exists and reacts to feed/water | `probes/probe-01-start-surface.seed1.out`, `probes/probe-02-inputs-readiness-cash.seed1.out` |
| Multiple due reasons on different days collapse to one due day | `probes/probe-03-herdcare-dueday-collapse.seed1.out` |
| Reason vocabulary rejected by `husbandry_task` | `probes/probe-09-reason-to-task-mapping.seed1.out` |
| Crew row lacks an enabling tool | `probes/probe-06-enabling-tool-resolve.seed1.out` (`sliceToolHint.readiness` only because `herdCare` has one) |
| Source | `src/farmbench/engine/observe.ts#herdCareWithDueDay`, `#HerdCareObservation`; `src/farmbench/engine/care.ts#careStatus`, `#CARE_TASKS` |

Evidence classes: `source-verified` + `runtime-probed`.

