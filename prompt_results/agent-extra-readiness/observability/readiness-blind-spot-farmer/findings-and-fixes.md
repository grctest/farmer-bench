# Findings and fixes — readiness blind spot

Severity-ranked. Each finding cites either a source symbol with its live-caller chain or a seed-1
dispatcher probe recorded under `probes/`.

## Summary

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F1 | High | Readiness `due` reasons are not `husbandry_task` task ids | `probes/probe-03-reason-to-task.seed1.out`; `care.ts:18,409-436`; `animal-care.ts:403` |
| F2 | High | Per-reason due days collapse into one `dueDay`/`lastDone` | `probes/probe-02-care-status-and-observation.seed1.out`; `observe.ts:5264-5332` |
| F3 | High | `blockedCapabilities`/`alternatives` declared, never populated | `probes/probe-06-blocked-capability.seed1.out`; `observe.ts:2646-2647,2853-2854,4775-4776` |
| F4 | High | Reserve-empty readiness is reactive and ignores the night's cold-adjusted need | `probes/probe-05-readiness-says-fed-but-starving.seed1.out`; `care.ts:431-437`; `livestock-tick.ts:404,1414` |
| F5 | Medium | Duplicate reasons for one chore lead literal followers into a rejected same-tick call | `probes/probe-04-short-season-loop.seed1.out` (day 9); `care.ts:417-420`; `animal-care.ts:544-550` |
| F6 | Medium | Crew readiness has no herd-care detail or linkage | `probes/probe-07-crew-readiness.seed1.out`; `observe-views.ts:7045-7210` |
| F7 | Medium | Care alerts name `manage_livestock`, not `husbandry_task` | `observe-alerts.ts:5634,5637,5699`; `livestock-tick.ts:461,1000`; `livestock.ts:624` |
| F8 | Low | `husbandry_task.task` schema is an unenumerated string and description omits 5 ids | `animal-care.ts:370-385`; `exportToolSchemas()` runtime read |
| F9 | Low | A herd-care row can be present with `due: []` and no reason | `probes/probe-04-short-season-loop.seed1.out` (day 6+); `observe-views.ts:7250-7262` |

---

## F1 — High: readiness reasons are not the tool's task ids

**Evidence.** Probe 03 feeds `readiness.herdCare[0].due` back into `husbandry_task.task`:

- `pen_cleaning_due` → `VALIDATION_ERROR`; `inspection` → `VALIDATION_ERROR`;
- `feed`/`water`/`bedding` pass only because they happen to share the name;
- the real ids `pen_cleaning`, `inspect` succeed.

Live chain: `care.ts#careStatus` (L409-436) → `observe-views.ts:7250` → `observe.ts:5264,6499`
→ `get_observation` → agent → `animal-care.ts#husbandry_task` L403 `isCareTask(rawTask)` rejects.
No mapping exists anywhere (`rg` finds the reason strings only in `care.ts` and the game UI label
map at `_astro/.../animals-desk.tsx:3389-3393`).

**Fix (minimal, one authority).** Add a published table and carry the task per reason:

```ts
// src/farmbench/engine/care.ts
export const CARE_REASON_TASK: Readonly<Record<string, CareTask>> = {
  feed: 'feed', water: 'water', bedding: 'bedding',
  pen_cleaning_due: 'pen_cleaning', vet: 'vet', inspection: 'inspect',
  feed_reserve_empty: 'feed', water_reserve_empty: 'water',
};
```

Then emit the mapped id on the row (see F2's per-reason shape) and, for robustness, normalise the
alias in `animal-care.ts` before `isCareTask` (e.g. `const mapped = CARE_REASON_TASK[rawTask] ?? rawTask`).
Keep the raw reason code for telemetry so existing UI labels do not change.

---

## F2 — High: one `dueDay` for every chore

**Evidence.** Probe 02 (day 20, five reasons) returns `dueDay: 15`, `lastDone: {reason:
"inspection"}`, `overdueDays: 5`; the actual per-reason due days (feed 18, water 19, bedding 17,
inspection 15, pen_cleaning overdue) are lost.

Source: `observe.ts#herdCareWithDueDay` (L5264-5332) takes `min(...)` into one scalar;
`CARE_DUE_INTERVAL_DAYS` (L5256) has no entries for the reserve/pen reasons, so they clamp to `now`
(L5292-5295). `HerdCareObservation` (L2820) has no per-reason structure to carry them.

**Fix.** Compute the per-reason schedule in `herdCareWithDueDay` and add:

```ts
readonly reasons: readonly {
  readonly reason: string;
  readonly task: CareTask;          // from F1 table
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly overdueDays: number;
  readonly daysUntilDue: number;
  readonly lastDone: { yearIndex: number; day: number } | null;
}[];
```

Keep `dueDay`/`overdueDays` as the earliest reason for compatibility with existing consumers
(e.g. the web client), and derive them from the same array rather than a second `min` pass.

---

## F3 — High: dead `blockedCapabilities` / `alternatives` fields

**Evidence.** These fields are declared on three interfaces (`observe.ts:2646-2647, 2853-2854,
4775-4776`) and written nowhere in `src/` (confirmed by `rg`). Probe 06: with `water_system` removed
the row has neither field and still says `enablingTool: "husbandry_task"`; only the failed call
returns `PREREQUISITE` + `enablingTool: "repair_infrastructure_asset"`.

**Fix.** Populate in the `herdCare` row builder (`observe-views.ts:7250-7327`), reusing the exact
checks the handler uses so the pre-call and error paths agree:

- water: `waterSystemStatus(state, herd, seed, day)` (same call as `animal-care.ts:414-426`) →
  when absent/failed, `blockedCapabilities: ['water_system']`, `alternatives:
  ['repair_infrastructure_asset']`;
- feed credit: no kg ration lot → `alternatives: ['order_input']` (`animal-care.ts:582-587`);
- crew: no available operator / no shift hours / skill too low → `alternatives:
  ['hire_worker', 'assign_task']` (`animal-care.ts:475,525-528`);
- cash: `finance.cashCents < totalCostCents` → `alternatives: ['borrow_operating_line']` (`:564`).

If no writer is intended, delete the three declarations instead — a dead readiness field is a
trap for a text-only agent that reads the type surface.

---

## F4 — High: reserve-empty readiness arrives after the loss

**Evidence.** Probe 05: after a `husbandry_task feed` that readiness asked for (reserve 0 → 6.6 kg),
one night empties the reserve (6.6 → 0) and health drops 100 → 82 while readiness reports no `feed`
reason (only `feed_reserve_empty` the next morning). Probe 04: feeding/watering every day the row
asks leaves health at 19.92 after 10 days.

Source: `care.ts:431-437` flags `feed_reserve_empty`/`water_reserve_empty` only at `<= 0`;
`creditCareReserves` (`care.ts:615-660`) credits exactly `head × daily_*_per_head`; the night tick
needs divided per tick plus cold uplift (`livestock-tick.ts:404` and `:1414`,
`grazing.ts:129-131` `MONOGASTRIC_COLD_UPLIFT = 0.2`), so a "fed" herd is `starved` in
`livestock.ts:274-278`.

**Fix (root cause, shared authority).** One need function shared by `creditCareReserves`,
`careStatus` and the tick, so all three agree on `feedNeedKg`/`waterNeedL` for the day (cold uplift,
drought water multiplier included). Then:

- emit a `feed_reserve_low` / `water_reserve_low` reason when `reserve < need`, not only `== 0`;
- make the `feed` credit top the reserve to the same need the night tick will consume;
- keep the existing `feed_reserve_empty` for compatibility but stop treating it as the only signal.

---

## F5 — Medium: duplicate reasons for one chore

**Evidence.** `care.ts:417-420` pushes both `bedding` (when `lastBeddingDays > 7`) and
`pen_cleaning_due` (same condition through `penCleaningDueDays`). `probe-04` day 9 shows
`due: ["feed","feed_reserve_empty","water_reserve_empty"]`; a literal "one chore per reason" follower
issues `feed` twice in the tick and the second is rejected `PRECONDITION_FAILED`
(`animal-care.ts:544-550`).

**Fix.** After mapping (F1), de-duplicate the reason list by resolved task in `careStatus` or in
`herdCareWithDueDay`. Prefer a single `feed`/`water` reason when the reserve is empty (or keep only
the reserve reason), and drop `pen_cleaning_due` in favour of `bedding` (which already resolves to a
real chore) or map it to `pen_cleaning` as the distinct chore intended.

---

## F6 — Medium: crew readiness does not mirror herd care

**Evidence.** `probes/probe-07-crew-readiness.seed1.out`: after hiring `W-1`, the crew row has
`dutyCount: 0`, `standingDuties: []`, no herd reference, while `readiness.herdCare` has
`feed_reserve_empty` + `water_reserve_empty`. Source: `observe-views.ts:7045` builds crew rows from
`state.labour.workers` only; it never reads `herdCare`/`careStatus`.

**Fix.** Add a linkage the agent can act on: e.g. on each crew row a
`qualifiedCareTasks: CareTask[]` derived from `SKILL_REQUIRED_FOR_CARE_TASK` /
`SPECIALTY_FOR_CARE_TASK` (same helpers the handler reads at `animal-care.ts:455-470`), or a
`herdChores` array on the readiness view listing `{herdId, task, dueDay, assigneeWorkerId}` from the
roster (`standingDutiesFor`, `workforce.ts:220`).

---

## F7 — Medium: care alerts point at the wrong tool

**Evidence.** `src/farmbench/engine/observe-alerts.ts` maps care alerts to `manage_livestock`:

- `HUSBANDRY_DISCIPLINE: 'manage_livestock'` (L5634)
- `HERD_HUNGER_THIRST: 'manage_livestock'` (L5637)
- `CARE_OVERDUE: 'manage_livestock'` (L5699)

while `BEDDING_SHORT` (L5672) maps to `husbandry_task`. The emitters are live
(`livestock-tick.ts:461`, `:1000`, `livestock.ts:624`). `manage_livestock` is a livestock
purchase/management tool; the chore tool is `husbandry_task`.

**Fix.** Point those three codes at `'husbandry_task'` (or `'husbandry_task action:feed'` where the
alert already encodes the task), keeping `manage_livestock` only for alerts that truly need the
management surface.

---

## F8 — Low: `husbandry_task.task` discoverability

**Evidence.** `exportToolSchemas()` returns `task: {"type":"string"}` for `husbandry_task`
(runtime read). The entry's description (`animal-care.ts:374-383`) lists 11 ids and omits
`pen_cleaning`, `milking`, `tank_check`, `breeding`, `pond`.

**Fix.** Add a typed enum sourced from `CARE_TASKS` in the registry entry (or the generated schema
table) and extend the description from the same constant.

---

## F9 — Low: row present without a reason

**Evidence.** `probe-04` shows `due: []` rows after resolution (the herd is included because of the
health/disease/treatment branches in the `observe-views.ts:7250` filter). There is no field saying
why the row exists.

**Fix.** Add `presentBecause?: readonly string[]` to `HerdCareObservation` (e.g. `["health_below_70"]`,
`["disease"]`, `["treatment"]`) or stop emitting rows with empty `due` unless an alert explains
them.

---

# Implementation status (2026-12-31)

All nine findings were fixed in the current tree; the audit evidence above is kept intact.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/care.ts` (`CARE_REASON_TASK`, `careTaskForReason`); `src/farmbench/tools/registry/animal-care.ts` (task alias normalisation); `src/farmbench/tools/registry.ts` (task enum accepts reason aliases) | `probe-03` re-run: `feed`, `water`, `bedding`, `pen_cleaning_due`, `inspection` all `OK` via `husbandry_task`; `readiness-blind-spot-farmer.test.ts` F1 |
| F2 | High | Implemented and verified | `src/farmbench/engine/observe.ts` (`HerdCareObservation.reasons`, `herdCareWithDueDay`) — already in tree, re-verified | `probe-02` re-run: per-reason feed 18 / water 19 / bedding 17 / inspection 15 |
| F3 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts` herd-care builder now fills `blockedCapabilities`/`alternatives` (water_system → repair_infrastructure_asset, missing ration lot → order_input, no qualified crew → hire_worker/assign_task) | `probe-06` re-run: row carries `blockedCapabilities: ["water_system","qualified_crew"]`, `alternatives: ["repair_infrastructure_asset","hire_worker","assign_task"]`; test F3 |
| F4 | High | Implemented and verified | New `src/farmbench/engine/care-need.ts` (`herdCareNeed`); `care.ts` (`careStatus` low-reserve reasons, `creditCareReserves` top-up to day need + whole-kg lot take); `observe-views.ts` / `foundation.ts` pass need; `animal-care.ts` passes cold-adjusted need | `probe-05` re-run: feed credits 8 kg (cold uplift), next morning reports `feed_reserve_low`; test F4 (bird pressure and top-up) |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` `herdCareWithDueDay` de-duplicates by resolved task (prefers dated over due-today) | test F5: `feed` + `feed_reserve_empty` collapse to one row; probe-04 shows no duplicate chore on day 9 |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` `CrewReadinessObservation.qualifiedCareTasks`; `observe-views.ts` crew builder derives it from `SKILL_REQUIRED_FOR_CARE_TASK` / `SPECIALTY_FOR_CARE_TASK` | test F6: hired operator lists `feed`, excludes `inspect`; `probe-07` shows `qualifiedCareTasks` |
| F7 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts`: `HUSBANDRY_DISCIPLINE`, `HERD_HUNGER_THIRST`, `CARE_OVERDUE` now map to `husbandry_task` | test F7 via `noticeEnablingTool` |
| F8 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`husbandry_task` task enum from `CARE_TASKS` + `CARE_REASON_TASK`); `src/farmbench/tools/registry/animal-care.ts` description built from `CARE_TASKS` | test F8; `probe-03` schema `allowedValues` includes reason aliases; runtime read shows full enum + pond |
| F9 | Low | Implemented and verified | `src/farmbench/engine/observe.ts` `HerdCareObservation.presentBecause`; `observe-views.ts` fills `health_below_70` / `disease` / `treatment` | test F9: low-health diseased herd row has `due: []` and `presentBecause: ["health_below_70","disease"]` |

## Intentional behavior changes

- A care-due reason code (`feed_reserve_empty`, `pen_cleaning_due`, `inspection`, …) is now an
  accepted `husbandry_task.task` alias, and the schema enum advertises them.
- Readiness ledger rows are de-duplicated per resolved task, so `feed` + `feed_reserve_empty`
  no longer generate two identical task rows.
- `creditCareReserves` now tops the feed reserve up to the cold/housing-adjusted daily need
  instead of adding a baseline day, and draws whole kilograms from the ration lot (previously a
  fractional kg lot left the non-negative integer inventory invariant failing after `feed`).
- New `feed_reserve_low` / `water_reserve_low` reasons appear with lead time before emptiness;
  `feed_reserve_empty` / `water_reserve_empty` are kept for compatibility.
- Alerts `HUSBANDRY_DISCIPLINE`, `HERD_HUNGER_THIRST` and `CARE_OVERDUE` now point at
  `husbandry_task` instead of `manage_livestock`.
- `readiness.crew` rows carry `qualifiedCareTasks`; `readiness.herdCare` rows carry
  `blockedCapabilities`, `alternatives` and (when no reason is due) `presentBecause`.

## New evidence added (old probe outputs untouched)

- `probes/probe-08-task-oracle-loop.seed1.ts` — 5-day dispatcher loop driven by the published
  `readiness.herdCare[].reasons[].task` field.
- `tests/unit/engine/readiness-blind-spot-farmer.test.ts` — 9 regression tests covering F1, F3–F9.

## Known probe comparability note

`probes/probe-04-short-season-loop.seed1.ts` predates the new lead-time reasons and uses its own
hand-written reason→task table that lacks `feed_reserve_low`/`water_reserve_low`; it therefore
reports `UNMAPPED_REASON` for those entries. The production path resolves them (probe-03, F1 test,
probe-08); the probe file was left untouched per the audit-evidence rule.
