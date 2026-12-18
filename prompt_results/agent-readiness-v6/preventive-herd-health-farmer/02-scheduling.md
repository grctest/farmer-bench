# Stage 2 — Scheduling

Persona question: does `schedule_health_programme kind=...` create stable task IDs, correct intervals and reschedule semantics, handle due-date/year boundaries and record caps, is scheduling free, and can diagnostics run early?

**Stage verdict:** fully functional for scheduling itself; the early-diagnostic capability that scheduling implies is **not reachable** through the public schema (PHH-15). All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Registered exactly once at order 94.1, phase `M/A/E`, domain/action `livestock`/`schedule_health_programme` | `herdHealthToolEntries` first entry (`herd-health.ts` 21–50); `TOOL_BY_NAME` uniqueness guard (`registry.ts` 907–917) | source-verified |
| Description states "Scheduling is free; diagnostics are paid and skill-gated" | tool `description` (`herd-health.ts` 28–29) | source-verified |
| Availability: `state.livestock.length > 0` and livestock domain | `herd-health.ts` 30–31; `registry.ts` `LIVESTOCK_ONLY_TOOLS` (1041–1051) and `availableToolsForState` (1054–1088) | source-verified |
| Schema accepts `herd_id`/`herdId` and `kind`/`task` | generated fallback keys include `herdId`, `herd_id`, `kind`, `task` (`input-schema-fallbacks.ts` `COMMON_TOOL_ARG_KEYS` 1199+, `V4_HANDLER_ARG_KEYS` 1013/1088); handler `stringArgAny` on both pairs (`herd-health.ts` 34–35) | source-verified |
| Unknown kind returns `UNKNOWN_TASK` before any mutation | `isHealthTaskKind(kind)` guard (`herd-health.ts` 36–38; `herd-health-programme.ts` 77–79) | source-verified |
| Stable task id and reschedule identity | `id: HP-${herdId}-${kind}`, deterministic; `existing` matched by `kind`, record replaced in place (`herd-health-programme.ts` 122–149) | source-verified |
| A new task is due immediately; interval governs repeats | `dueDay: clock.day`, `dueYearIndex: clock.yearIndex`, comment "A newly scheduled task is due now" (`herd-health-programme.ts` 126–140) | source-verified |
| Intervals published: vaccinate 365, preg_check 60, lameness 30, FEC 90, SCC 30 days | `HEALTH_TASKS` (`herd-health-programme.ts` 24–56) | source-verified |
| Cap of 12 tasks per herd, `RECORD_CAP_EXCEEDED` | `MAX_HEALTH_TASKS_PER_HERD = 12` (74); `scheduleHealthProgramme` 123–125; invariant `invariants-extra.ts` 612–615 | source-verified |
| Year-boundary arithmetic is continuous | `absoluteDay(yearIndex, day) = yearIndex*365 + day` (`herd-health-programme.ts` 102–105); invariant `dueDay ∈ [1,365]` (`invariants-extra.ts` 620–621) | source-verified |
| No ledger/cash mutation on scheduling | handler returns engine state only; no `postLedgerEntry` in `scheduleHealthProgramme` (108–156) | source-verified |
| `allowEarly` exists in engine + handler but is absent from provider and dispatch schemas | engine `options.allowEarly` (`herd-health-programme.ts` 216–220, 244); handler `allowEarly: input['allowEarly'] === true` (`herd-health.ts` 104); `allowEarly` appears nowhere in `input-schema-fallbacks.ts`, `ALL_TOOL_ARG_KEYS`, `VALIDATION_ARG_KEYS`, or the JSON fallback tables (grep over `src/`); dispatch mutation schema is closed (`validationSchemaFor(domain, true)`, `registry.ts` 260–279) | source-verified |

## Complete trace

- **Public tool/action + schema:** `schedule_health_programme(herd_id, kind)`; `kind` ∈ `vaccinate | preg_check | lameness_score | fec | scc`; `task` accepted as alias for `kind`.
- **Registration & availability predicate:** order 94.1, `M/A/E`, `prerequisite:'livestock'`, `available: state.livestock.length > 0`; gated by `hasDomain(state,'livestock')` in both `availableToolsForState` and dispatcher `invokeToolCore` (which returns `TOOL_NOT_AVAILABLE` with `enablingTool:'buy_livestock'` — `dispatcher.ts` 1264–1283).
- **Handler:** `herd-health.ts` 32–48; calls `scheduleHealthProgramme(state, herdId, kind, state.clock)`.
- **Engine mutation:** `scheduleHealthProgramme` (`herd-health-programme.ts` 108–156) writes `herd.healthProgramme.tasks` only; preserves `lastDone*`/`result` from an existing task of the same kind (133–139).
- **Scheduler/Night caller:** none required; due state is recomputed from `state.clock` by `taskIsDue` (421–444).
- **Persisted state & invariants:** `HealthTaskRecord` in `state/herd-state.ts` (108+); `invariants-extra.ts` 612–631 checks cap, kind, `dueDay` range, `dueYearIndex` safe integer and `result ∈ [0,1]`; `assertStateInvariants` (`state/invariants.ts`) runs the extra/livestock invariant sets.
- **Observation/alert:** scheduled-but-past-due tasks surface through `dueHealthTasks` → `herdHealthAlerts` → `observe-views.ts` 5047; `get_herd_health_status` lists raw tasks.
- **Ledger/NAV settlement:** none (explicitly free).
- **Exact source symbols:** `herdHealthToolEntries`, `scheduleHealthProgramme`, `HEALTH_TASKS`, `MAX_HEALTH_TASKS_PER_HERD`, `isHealthTaskKind`, `taskIsDue`, `absoluteDay`, `TOOL_ARG_ALIASES`, `validateToolArgs`, `validationSchemaFor`.
- **Evidence class:** source-verified; no dispatcher probe.

## Notes / gaps

- PHH-15 (Medium): `allowEarly` can change behavior only for a direct engine call; a provider-visible `run_herd_diagnostic` call cannot express it because the closed dispatch schema omits the key. Net effect: diagnostics are **only runnable when due** through the public tool surface. The fix is to add `allowEarly` to `TOOL_ARG_KEYS_BY_NAME['run_herd_diagnostic']` (or `ALL_TOOL_ARG_KEYS`) so both `exportToolSchemas` and `validationSchemaFor` expose it — or remove the dead option if early runs are not intended.
