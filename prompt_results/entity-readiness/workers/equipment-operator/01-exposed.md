# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| `operator` is the default hireable role | `const role = stringArg(input, 'role') || 'operator'` — `src/farmbench/tools/registry/labor.ts:342` | source-verified |
| Exact role string + closed valid set | `['operator','field','livestock','logistics','foreman']` — `labor.ts:343-356`; mirrored by `WorkerRole` — `src/farmbench/engine/labour-management.ts:123-128` | source-verified |
| Wage band key mismatch (flag) | catalog band key is `machinery` 1800–3200¢/hr — `src/farmbench/catalog/data/labour/labour.json:4-8`; role is `operator` | source-verified + committed-artifact |
| Mismatch is resolved at resolution, not by role lookup | `ROLE_WAGE_BAND = { operator: 'machinery', ... }` — `labour-management.ts:133-139`; handler reads `bands.find(c => c.skill === bandKey)` — `labor.ts:434-456` | source-verified |
| Handler-side validation (not caller-supplied) | skill `[0.3,2]` default 1 (`labor.ts:418-431`); wage safe-int in band (`labor.ts:467-486`); shift `(0,12]` default 8 (`labor.ts:487-498`); reliability `[0.6,0.98]` (`labor.ts:518-546`); no-show `[0,0.4]` (`labor.ts:551-569`); certs cannot be declared (`labor.ts:499-514`) | source-verified |
| `WorkerState` creation: morale 75, fatigue 0 | `worker = { ... role, skill, hourlyWageCents, shiftHours, fatigue: 0, payAccruedCents: 0, employed: true, morale: 75 }` — `labor.ts:622-636` | source-verified |
| Single registration, assembled once | `...laborToolEntries`, `...laborPayrollToolEntries`, `...laborPerformanceToolEntries`, `...workforceToolEntries`, `...delegationToolEntries` — `src/farmbench/tools/registry.ts:190-194`; `TOOL_BY_NAME` throws on duplicate (`registry.ts:908`) | source-verified |
| Provider-visible; not a placeholder | `providerVisibleTools()` — `registry.ts:968`; `PLACEHOLDER_TOOL_NAMES` — `registry.ts:1136`; no operator tool appears in the placeholder set | source-verified |
| Schema admits handler args/aliases | `hire_worker` declares camel+snake wage/shift aliases, `role`, `skill`, `index`/`candidateIndex`, `seasonPhase`/`season_phase`, `cdlExemptMiles`/`cdl_exempt_miles`, `noShowProb`/`no_show_prob`, `reliabilityScore`/`reliability_score`, `workersComp` variants — `src/farmbench/tools/input-schema-fallbacks.json` (`"hire_worker"` key); `normalizeToolArgKeys` mirrors snake→camel — `src/farmbench/tools/registry-types.ts` | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker` (action `hire`, phase `M/A/E`, domain `labor`); `manage_workforce` action `hire` reuses the same priced handler (`src/farmbench/tools/registry/workforce.ts:53-90`). `get_hire_market` is the read-side schema (`labor.ts:883-940`).
- **Registration / availability:** `laborToolEntries[0]` order 47; `available: externalLaborAllowed` (`labor.ts:318`) — external-labour opt-out can hide the hire tool, otherwise provider-visible.
- **Handler:** `hire_worker.invoke` (`labor.ts:321-754`) — resolves role→band, validates all economics, seeds candidate, posts hiring cost, writes seam.
- **Engine mutation:** `hireWorker(workers, worker)` appends the `WorkerState` (`labour-management.ts:22-27`); `upsertWorkerSeam` persists reliability/no-show/world comp (`labor.ts:647-659`).
- **Scheduler / Night caller:** `createLaborSystem` (`labor-system.ts:568-1185`) sees the new operator immediately through `state.labour.workers`; `capacityResourcesForState` derives crew as `1 + employed hands` (`scheduler/capacity.ts`).
- **Persisted state / invariants:** `labour.workers`; id uniqueness sweep includes `labour worker` and `bound operator` — `src/farmbench/engine/state/invariants.ts:1435-1443`.
- **Observation / alert:** `crewHint` from `buildObservation`; readiness publishes role/skill/certs/specialty/wage/no-show — `observe-views.ts:4691-4758`.
- **Ledger / NAV settlement:** hiring cost debits `labor`, credits `cash` (`labor.ts:684-717`); wages accrue and settle later (stage 6).
- **Exact source symbols:** `hire_worker`, `hireWorker`, `ROLE_WAGE_BAND`, `hireMarketCandidate`, `WorkerState`, `TOOL_BY_NAME`, `providerVisibleTools`.
- **Evidence class:** source-verified throughout; wage JSON is committed-artifact.

## Assessment

**Pass (with catalog-key drift).** Exactly one hire entry exists, the role string is exactly `operator` and is the default when the agent omits `role`, and all economics are handler-validated rather than caller-supplied. The `machinery` band key versus `operator` role mismatch is handled by `ROLE_WAGE_BAND`, so wage resolution reads the right band; it remains an agent-facing discovery nuisance (finding OPE-F5, Low). No placeholder or shadow hire registration was found.
