# Stage 1 — Orientation

**Question:** Does the agent see due tasks, coverage, care ages and neglect flags before committing to a prevention schedule?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Preventive herd health` says `dueHealthTasks` and `healthProgrammeCoverage` "drive agent alerts in `buildObservation`" and that `get_herd_health_status` exposes the surface. `lat.md/livestock.md#Herds` promises `get_herd_status` publishes ledger-derived care ages, neglect flag and reasons "so an agent can see due feed, water, bedding, vet and inspection work without hidden truth." `lat.md/tools.md#Agent tools#Observations` says `buildObservation` projects a compact view with alerts and a readiness per-herd block.

## What works now

- All four named tools are exposed and reachable on seed 1. `listTools()` showed `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_herd_work`, plus `get_herd_status` and `get_power_status`. They are livestock-gated via `LIVESTOCK_ONLY_TOOLS` (`src/farmbench/tools/registry.ts:458-487`) and each also carries `available: state.livestock.length > 0` (`src/farmbench/tools/registry/herd-health.ts:28,58,94`). FIXED (FIX-1).
- `get_herd_health_status {}` returned `OK {"herdId":"H-001","tasks":[],"due":[],"coveragePct":100}` — a real read of the opening layer herd. With five tasks scheduled it returned their full records (`dueDay`, `status`, later `result`/`lastDoneDay`) plus `due` and `coveragePct` (`src/farmbench/tools/registry/herd-health.ts:96-113`).
- `get_herd_status {}` returned the herd with a `care` block built from `careStatus(herd, clock)` (`src/farmbench/tools/registry/foundation.ts:181`), exposing `lastFedDays`, `lastWaterDays`, `lastBeddingDays`, `lastVetDays`, `lastInspectionDays`, `neglected`, `reasons`, `healthPenaltyPerDay` (`src/farmbench/engine/care.ts:213-252`). That satisfies the care-age/neglect part of orientation.
- Due health work is surfaced through observation alerts: `herdHealthAlerts(state)` (built from `dueHealthTasks`) and `herdWorkAlerts(state)` are spread into `Observation.alerts` (`src/farmbench/engine/observe.ts:915,939`; builders at `src/farmbench/engine/herd-health-programme.ts:280-292` and `src/farmbench/engine/herd-work.ts:345-380`).
- The fridge is observable through `manage_herd_work action=status`: seed-1 probe returned `{sessions:[], fridgeTempC:4, fridgeExcursions:0, vaccineEfficacy:1, alerts:[]}` before any booking.

## What is broken or missing now

- **Coverage of a not-yet-started programme reads 100.** `healthProgrammeCoverage` returns `100` when there are no tasks (`src/farmbench/engine/herd-health-programme.ts:305`). A bare `get_herd_health_status` on day 1 therefore reports a "perfect" 100% coverage to an agent that has scheduled nothing, which is misleading (PHH-5, see Stage 6).
- **Bare call targets the first herd, often the wrong species.** The handler defaults `herdId` to `state.livestock[0]?.id` (`src/farmbench/tools/registry/herd-health.ts:98-101`) without documenting it; a cattle-focused preventive agent on the seed-1 opening gets the H-001 layer flock (PHH-9).
- **Health due work is in `alerts`, not in `readiness.herdCare`.** `readiness.herdCare` filters to herds with care reasons, disease, or treatments (`src/farmbench/engine/observe.ts:789-795`). At day 1 the probe returned `alerts: []` and `readiness.herdCare: []` because tasks were scheduled for day 31+ and no care ledger existed. Diagnostics do not create care reasons (PHH-11), so a pure-schedule herd is invisible in the readiness block until a task is genuinely overdue.
- **No dedicated health/cold-chain status read beyond these tools.** There is no `get_health_diagnostic_log` or `get_vaccine_status`; result history is only in `get_herd_health_status.tasks[].result` and the fridge only in `manage_herd_work status`.

## Exact fixes

- PHH-9 — In `src/farmbench/tools/registry/herd-health.ts:93`, state in the description that a bare call targets the first herd; better, return `herds[]` with per-herd `coveragePct` and keep `herdId` as an optional filter. Cite from `lat.md/livestock.md#Herds`.
- PHH-5 — Change `healthProgrammeCoverage` (`src/farmbench/engine/herd-health-programme.ts:295-306`) to return `0` (or `null`) when no tasks exist, so "no programme" is not reported as perfect coverage; mirror in the status tool.
- PHH-11 — Stamp a care task when a programme task completes (see Stage 2) so scheduled care appears in `readiness.herdCare` and welfare.
- Add a bounded `get_health_status` that projects per-herd treatment/withdrawal/task-result history and fridge state together, wired through `src/farmbench/tools/registry/observe.ts#observeToolEntries` and `src/farmbench/tools/input-schema-fallbacks.ts`, so orientation does not require three separate tools.
