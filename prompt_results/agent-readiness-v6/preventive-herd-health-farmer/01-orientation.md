# Stage 1 — Orientation

Persona question: can the agent ground itself in scheduled tasks, due/overdue work, results, programme coverage, care ages, fridge state, disease/quarantine and enabling tools through the public read surface?

**Stage verdict:** fully functional as a *combined* read (`get_herd_health_status` + `get_herd_status` + `get_observation`); the dedicated health-status tool alone is thin (see PHH-18). All claims **source-verified** unless noted.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `get_herd_health_status` is registered exactly once at order 94.3, phase `'*'`, `readOnly: true`, domain/action `livestock`/`get_herd_health_status` | `herdHealthToolEntries` in `src/farmbench/tools/registry/herd-health.ts` (third entry, lines 134–165); unique-name guard `TOOL_BY_NAME` throws on duplicates in `registry.ts` (lines 907–917) | source-verified |
| Provider-visible and gated on livestock existence | `providerVisibleTools()` filters only `placeholder`/`agentSafe` (`registry.ts` 959–969); entry has no `placeholder`; `available: state.livestock.length > 0`, `prerequisite: 'livestock'` (herd-health.ts 144–145); `availableToolsForState` enforces `hasDomain(state,'livestock')` via `LIVESTOCK_ONLY_TOOLS` (`registry.ts` 1041–1088) | source-verified |
| Provider schema admits `herdId`/`herd_id` (and defaults to the first owned herd) | `get_herd_health_status` is a read tool → `validationInputSchema = aliasExpandedSchema(inputSchema)` (`registry.ts` 882–884); `herd_id→herdId` alias in `TOOL_ARG_ALIASES` (`registry-types.ts` 272); handler reads `stringArgAny(input,'herdId','herd_id')` (herd-health.ts 148–151) | source-verified |
| Returns task schedules, due list, programme coverage | handler returns `{herdId, tasks: herd?.healthProgramme?.tasks ?? [], due: dueHealthTasks(state).filter(h=>h.herdId===herdId), coveragePct: healthProgrammeCoverage(state)}` (herd-health.ts 153–161) | source-verified |
| Due list is capped at 20 and alerts escalate past 30 days overdue | `dueHealthTasks` slices to 20 (`herd-health-programme.ts` 463); `herdHealthAlerts` sets severity `high` when `daysOverdue > 30` (479) | source-verified |
| Care ages, fridge state, disease/quarantine are exposed by `get_herd_status` | `get_herd_status` registers `herd_id/detail/cursor/limit` (`foundation.ts` 137–170); `herdStatus` publishes `fridge: {tempC, excursions}` (410–413), `care: careStatus(herd, state.clock)` (488), sale eligibility (415–419), neighbour/disease posture (420–432); `detail='herd|cohort|individual'` paged at 25 rows (1078–1104) | source-verified |
| Alerts reach `get_observation` | `herdHealthAlerts(state)` and `herdWorkAlerts(state)` are fanned into the alert list in `observe-views.ts` (5047 and 5073), consumed by `buildObservation` (`observe.ts`) | source-verified |
| Fridge readout for a programme-only farm is synthetic | `get_herd_status` derives `work = herdWorkFor(state)` (`foundation.ts` 315), and `herdWorkFor` returns a synthetic `{fridgeTempC: 4, fridgeExcursions: 0}` when no seam exists (`herd-work.ts` 107–118) | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_herd_health_status()` (no required args; optional `herd_id`/`herdId`), phase `*`, read-only, order 94.3. Companion `get_herd_status(herd_id, detail, cursor, limit)` and `get_observation()`.
- **Registration & availability predicate:** `herdHealthToolEntries` spread into the ordered catalog (`registry.ts` 201), sorted in `TOOL_REGISTRY` (844–905); duplicate names throw at module load (907–917); provider visibility via `providerVisibleTools` (968–969); state availability as above.
- **Handler:** `get_herd_health_status.invoke` (herd-health.ts 146–162); `get_herd_status.invoke`/`herdStatus` (foundation.ts).
- **Engine mutation:** none — all three are reads. `dueHealthTasks`/`healthProgrammeCoverage` are pure (`herd-health-programme.ts` 447–497).
- **Scheduler/Night caller:** none for the read itself; due/overdue values are recomputed from `state.clock` via `absoluteDay` (102–105).
- **Persisted state & invariants:** reads `herd.healthProgramme?.tasks` (shape pinned by `HealthTaskRecord` in `state/herd-state.ts` and invariants `invariants-extra.ts` 612–631) and `state.extendedSystems.herdWork` (validated by `invariants-extra.ts` 1081).
- **Observation/alert:** `herdHealthAlerts` + `herdWorkAlerts` → `observe-views.ts` → `buildObservation`.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `herdHealthToolEntries`, `dueHealthTasks`, `healthProgrammeCoverage`, `herdStatus`, `herdWorkFor`, `herdHealthAlerts`, `herdWorkAlerts`, `buildObservation`.
- **Evidence class:** source-verified (no runtime probe).

## Notes / gaps

- PHH-18 (Low): `get_herd_health_status` returns only `tasks`, `due`, `coveragePct`; it does **not** include fridge temperature/excursions, disease/quarantine, care ages or `enablingTool` hints. Those live in `get_herd_status` and `get_observation`. The persona is explicitly told to use all three, so the combined surface is adequate, but the tool name is misleading and an agent that calls only the health-status tool cannot see cold-chain or disease state.
- PHH-12 (High): `coveragePct` is the **farm-wide** `healthProgrammeCoverage`, which returns `100` when nothing is scheduled. It is not the per-herd value that drives disease risk. See `06-coverage.md`.
