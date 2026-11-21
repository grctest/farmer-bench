# Stage 2 — Scheduling

**Question:** Can the agent add and reschedule bounded programme tasks, with costs, intervals and skill floors expressible and enforced?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Preventive herd health` says `HEALTH_TASKS` "publishes the task costs, intervals and skill floors" and `scheduleHealthProgramme` "adds or reschedules a bounded task on the herd's optional `healthProgramme` seam" (`:17-49`, `:81-128`). Scheduling is meant to be free and the records bounded.

## What works now

- `schedule_health_programme` is exposed, reachable and functional. Seed-1 probe booked all five published tasks on `H-001` (`vaccinate`, `preg_check`, `lameness_score`, `fec`, `scc`), each `OK`, and a reschedule of `fec` also `OK`. Records are bounded by `MAX_HEALTH_TASKS_PER_HERD = 12` and keyed by `HP-${herdId}-${kind}` so rescheduling replaces the same-kind record instead of duplicating (`src/farmbench/engine/herd-health-programme.ts:94-122,55`).
- Due dates are computed from the published intervals: the probe returned `vaccinate dueDay 365` (interval 365), `preg_check 61` (60), `lameness_score 31` (30), `fec 91` (90), consistent with `HEALTH_TASKS[*].intervalDays` (`:17-49`, `:103`). Intervals are enforced by `taskIsDue` for alerting and coverage (`:234-257`).
- The seam is additive and canonical: herds without `healthProgramme` are untouched, so standard hashes are stable (`src/farmbench/engine/herd-health-programme.ts:113-128`, validated in `src/farmbench/engine/state/invariants-extra.ts:414`).
- Provider-native schemas can express the arguments: `input-schema-fallbacks.json` lists `kind`, `task`, `herdId`, `operatorSkill` for these tools; `herdId`/`herd_id` are also in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-30`). This closes the v1-era "arguments not expressible" gap.

## What is broken or missing now

- **Costs, intervals and skill floors are fixed constants, not agent-expressible.** The tool accepts only `herdId` and `kind` (`src/farmbench/tools/registry/herd-health.ts:30-46`); the cost/skill/interval come from the closed `HEALTH_TASKS` table. The agent cannot choose a tighter interval or set a diagnostic threshold, so "scheduling by interval" is really selecting one of five fixed cadences (Low design friction; not blocking).
- **Due date is clamped to day 365.** `dueDay: Math.min(365, clock.day + profile.intervalDays)` (`src/farmbench/engine/herd-health-programme.ts:103`) means a vaccinate booked on day 200 is "due" on day 365, not day 565; interval semantics are silently truncated at the season horizon.
- **Skill floors bind at diagnostic time, not scheduling, and default to pass** (see Stage 3 / PHH-4): the schedule record stores no required skill; `run_herd_diagnostic` defaults `operatorSkill` to 1.
- **No cost at scheduling** is by design, but there is no preview of the total annual programme cost; the agent must sum `HEALTH_TASKS` itself (no tool exposes the cost table). Low.

## Exact fixes

- Expose `HEALTH_TASKS` through a read-only `get_health_programme_catalog` tool (cost, interval, minSkill, diagnostic flag) so an agent can budget and choose cadences; cite from `lat.md/livestock-systems.md#Preventive herd health`.
- Replace the day clamp with a proper absolute due coordinate: store `dueYearIndex = clock.yearIndex + Math.floor((clock.day + interval)/365)` and `dueDay = ((clock.day + interval - 1) % 365) + 1`, matching the pattern used in `src/farmbench/tools/registry/programs.ts:263-268`.
- Optionally accept an `intervalDays` override bounded to `[min, max]` from the task profile, so "add and reschedule by interval" is genuinely agent-drivable.
