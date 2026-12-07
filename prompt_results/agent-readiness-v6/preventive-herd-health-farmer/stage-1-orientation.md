# Stage 1 - Orientation

Read the herd's preventive-health state before acting: scheduled tasks, due/overdue work,
diagnostic results, programme coverage, care ages, fridge state, disease/quarantine, and the
enabling tools for each gap.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_herd_health_status` registered once, phase `*`, read-only (`src/farmbench/tools/registry/herd-health.ts:137-165`); `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:136`); `get_observation` (`src/farmbench/tools/registry/observe.ts:315`). |
| Reachable | Pass | `available: (state) => state.livestock.length > 0`, prerequisite `livestock` (`herd-health.ts:144-145`). No phase lock on the read tool. |
| Executed | Pass | Handler resolves `herdId` (or first herd), returns `tasks`, `due`, `coveragePct` (`herd-health.ts:146-162`). |
| Effective | Pass | `tasks` and `due` read persisted `herd.healthProgramme.tasks` and `dueHealthTasks(state)` (`herd-health-programme.ts:449-466`). |
| Observable | Pass | Overdue work also surfaces as observation alerts through `herdHealthAlerts` (`observe-views.ts:3399`). |
| Settled | Pass | Read-only; mutates nothing. |
| Repeatable | Pass | Pure read, idempotent. |

## Trace

- Tool/schema: `get_herd_health_status` args `herdId|herd_id` via `stringArgAny`; `get_herd_status`
  exposes feed/water, vaccine-fridge, calving risk and care-duty reads (description at
  `foundation.ts:139-140`).
- Registration/availability: `herdHealthToolEntries` (`herd-health.ts:20`), one entry per tool.
- Handler: `get_herd_health_status` (`herd-health.ts:146`).
- Engine mutation: none (read).
- Scheduler/Night caller: none required for a read.
- Persisted state/invariants: reads `healthProgramme.tasks` bounded to 12
  (`herd-health-programme.ts:74`; invariant `invariants-extra.ts:567-586`).
- Observation/alert: `herdHealthAlerts` -> `allAlerts` (`observe-views.ts:3399`).
- Ledger/NAV: none.
- Source symbols: `herdHealthToolEntries` `src/farmbench/tools/registry/herd-health.ts:20`,
  `dueHealthTasks` `src/farmbench/engine/herd-health-programme.ts:449`,
  `healthProgrammeCoverage` `src/farmbench/engine/herd-health-programme.ts:488`.
- Evidence class: source-verified.

## Notes

The readout is state-derived and names the next action: `due` entries carry `herdId`, `kind`,
`daysOverdue`, and the matching alert names `enablingTool: 'run_herd_diagnostic'`
(`herd-health-programme.ts:477-484`). Orientation is fully functional at the source level.
