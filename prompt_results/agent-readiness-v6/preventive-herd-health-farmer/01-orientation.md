# Stage 1 - Orientation

Persona reads task schedules, due/overdue work, results, coverage, fridge state and disease state before acting. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Tool | Source entry | Domain | Phase |
| --- | --- | --- | --- |
| `get_herd_health_status` | `src/farmbench/tools/registry/herd-health.ts:134-165` | `livestock` | `*` |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts:130-...` | `livestock` | `*` |
| `get_observation` | `src/farmbench/tools/registry/observe.ts` | `observe` | per phase |

`get_herd_health_status` is a non-placeholder, provider-visible read-only entry (`registry.ts:787,986`) gated by `available(state.livestock.length > 0)` and `prerequisite: 'livestock'` (`herd-health.ts:144-145`), so it is unavailable on a farm with no herd (`availableToolsForState`, `registry.ts:955-979`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | one entry, read-only, provider-visible | pass | `herdHealthToolEntries` | source-verified |
| Reachable | requires at least one owned herd | pass | `available`, `prerequisite` | source-verified |
| Executed | returns the herd's tasks, its due items and coverage | pass | `146-162` | source-verified |
| Effective | task schedules/results/overdue/coverage | pass, with two caveats: `coveragePct` is farm-wide, not the herd's (PHH-18); diagnostics results have no consumer (PHH-13) | `healthProgrammeCoverage` (`herd-health-programme.ts:488-499`) | source-verified |
| Effective | fridge state | via `manage_herd_work action=status` (`herd-work.ts:223-238`), not in this readout | partial | source-verified |
| Effective | disease/quarantine | via herd state in `get_herd_status`/observation, not in this readout | partial | source-verified |
| Observable | overdue alerts and enabling tools | pass | `herdHealthAlerts` (`469-485`), `herdWorkAlerts` (`631-673`) | source-verified |
| Recoverable | an unowned/unknown herd id returns empty tasks rather than an error | partial (silently empty) | `148-159` | source-verified |
| Durable | reads only | pass | - | source-verified |

## Trace

1. `get_herd_health_status` resolves `herdId` (default first herd), finds it, and returns `tasks` from `herd.healthProgramme`, `due` from `dueHealthTasks(state)` filtered to the herd, and `coveragePct` from `healthProgrammeCoverage(state)`.
2. `dueHealthTasks` walks every herd's programme, calls `taskIsDue` (absolute-day arithmetic), and returns at most 20 entries with `daysOverdue`.
3. `get_herd_status` (foundation) and `get_observation` publish herd health, disease, quarantine, care status, breeding state and reserves; `get_observation` also carries the herd-health alerts (`observe-views.ts`, herdHealthAlerts).
4. Fridge temperature/excursions/efficacy are only visible through `manage_herd_work action=status` and the fridge alert (`herdWorkAlerts`), not through the health status.

## Notes

- The health status is per-herd but reports farm-wide coverage under a per-herd-looking key, which is exactly the ambiguity stage 6 asks about.
- An unknown `herdId` returns `OK` with empty tasks; only a missing herd list hides the tool entirely.
