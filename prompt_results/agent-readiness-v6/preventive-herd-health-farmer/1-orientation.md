# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_herd_health_status herdId?` | herd-health order 94.3, livestock prerequisite, phase `*` | inline | none | n/a | reads healthProgramme.tasks | tasks, due, coveragePct | none | tools/registry/herd-health.ts:134-166 | source-verified | Partial (phantom herd, farm-wide coverage) |
| `get_herd_status` | foundation | herd read | none | disease/fridge written by Night | herd incl. fridge via herdWorkFor | fridge{tempC,excursions}, care, alerts | herd value | tools/registry/foundation.ts:264,359-460 | source-verified | Partial (synthetic fridge) |
| `get_observation` | order 0 | buildObservation incl. herdHealthAlerts | none | Night writes disease/tasks state | notices | due alerts w/ enablingTool | none | engine/herd-health-programme.ts:469-485; engine/observe.ts | source-verified | Pass |

## Trace

- Registry: all three herd-health tools carry `prerequisite:'livestock'`
  and `available: state.livestock.length>0` (herd-health.ts:30,60,144) and
  are in LIVESTOCK_ONLY_TOOLS (registry.ts:735–737) — triple-gated,
  consistent. Phase `*` for status (read in reflection too — dispatcher
  read-only path allows). Exposed/Reachable ✓.
- **`get_herd_health_status` defects (source-verified):**
  1. Unknown herdId → code OK, `herdId` echoed, `tasks: []`, `due: []`
     (herd-health.ts:152–163) — phantom herd indistinguishable from a real
     herd with no programme. Compare get_genetics UNKNOWN_ID.
  2. `coveragePct: healthProgrammeCoverage(state)` (:160) is **farm-wide**
     (all herds' tasks, herd-health-programme.ts:488–499) while the tool
     is documented per-herd ("Report one herd's … programme coverage",
     :142–143) and due list *is* per-herd filtered (:159). Two herds with
     opposite programmes report the same number on both. Medium.
  3. No per-task next-due day, no fridge state, no disease/quarantine
     fields — orientation for stage 5/6 must come from get_herd_status.
- `get_herd_status` fridge: `herdWorkFor(state)` synthetic seam
  (foundation.ts:264, 359–361) — absent seam reads tempC=4, excursions=0
  even after outage nights that never materialised the seam (stage 5).
  PHH-8 confirmed in current source. Also publishes care status
  (careStatus), withdrawal, standstill — good orientation otherwise.
- Observation alerts: `herdHealthAlerts` (programme.ts:469–485) maps due
  tasks with `enablingTool:'run_herd_diagnostic'` and herdId/kind data ✓;
  severity high past 30d overdue ✓. `dueHealthTasks` caps at 20 (:465) —
  beyond 20 overdue tasks, alerts silently truncate (no total count
  published in status either). Low.
- Empty-programme coverage = 100 (programme.ts:498): a farm that schedules
  nothing reports perfect coverage in this tool — while per-herd
  `programmeCoveragePct` returns null for no tasks
  (livestock-disease.ts:172) and disease risk multiplier treats null as
  neutral 1 (:283–285). Two different "no programme" semantics in two
  readouts. Medium (stage 6).

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ reads · Effective — phantom OK +
coverage mislabel · Observable — partial · Settled n/a · Repeatable ✓.
