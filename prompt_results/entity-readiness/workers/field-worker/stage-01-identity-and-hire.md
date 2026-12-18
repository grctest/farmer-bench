# Stage 1 — Identity, role string and how the agent hires the `field` worker

**Verdict: Fully functional** [source-verified]. No runtime probe.

## Evidence matrix

| Gate / claim | Current source reality | Source symbol | Evidence class |
|---|---|---|---|
| Role string exactly `field` | `WorkerRole` union includes `'field'`; tool accepts role `field` verbatim; `WorkerState.role` is written from the request and never rewritten on hire | `labour-management.ts#WorkerRole:122–128`; `tools/registry/labor.ts#hire_worker.invoke:342–356,622–636` | source-verified |
| `field` wage band 1500–2600¢/hr | Catalog band `field: 1500–2600`, distinct from `machinery 1800–3200`, `livestock 1600–2800`, `logistics 1700–3000` | `catalog/data/labour/labour.json:3–24` | source-verified |
| Wage validation prevents out-of-band rate | Caller `hourlyWageCents` must be a safe integer within `[min,max]` for the role's band or `WAGE_OUT_OF_BAND`; market ask is clamped into the band first | `tools/registry/labor.ts#hire_worker.invoke:434–486` | source-verified |
| `hireWorker`/`hireMarketCandidate` create `WorkerState` | `hireWorker` appends the worker; market candidate supplies seeded skill/reliability/ask; constructed worker has `employed:true`, `fatigue:0`, `hiredDay`/`hiredYearIndex`, `morale:75` | `labour-management.ts#hireWorker:22–27`, `#hireMarketCandidate:711–764`; `tools/registry/labor.ts:622–644` | source-verified |
| `workerAvailable` sees the new worker | Availability requires `employed && !injury && !illness && timeOffDays<=0 && fatigue<90 && hours<=shiftHours×1.5`; a fresh hire satisfies all | `labor.ts#workerAvailable:499–509` | source-verified |
| No silent upgrade to `operator`/foreman | `role` persisted unchanged; only explicit `promote_worker` changes it (to `foreman`, by design); `manage_workforce` `hire` reuses the same handler | `tools/registry/labor.ts:625,758–793`; `tools/registry/workforce.ts:57` | source-verified |

## Complete trace

- **Public tool / schema:** `hire_worker` (domain `labor`, action `hire`, phase `M/A/E`), description names all five roles and the band rule; schema is the generated fallback key set (includes `role`, `skill`, `hourlyWageCents`/`hourly_wage_cents`, `index`, `shiftHours`, `reliabilityScore`, `noShowProb`, `workersComp`, `certifications`) with `dry_run` where enabled. `get_hire_market` exposes the seeded pool.
- **Registration / availability:** single `laborToolEntries` registration; `TOOL_REGISTRY` rejects duplicate names; `available: externalLaborAllowed`; no placeholder/shadow.
- **Handler:** `tools/registry/labor.ts#hire_worker.invoke` validates id, headcount cap, role, skill band, wage band, shift cap, certifications (must be earned), reliability/no-show bounds, cash for `$50` hiring cost.
- **Engine mutation:** appends `WorkerState`, upserts worker seam (reliability/no-show/comp), posts `labor`/`cash` ledger entry, advances `extendedSystems.labourManagement`, debits cash.
- **Scheduler / Night caller:** none required at hire; the worker becomes visible to `capacityResourcesForState` and `workerAvailable` immediately.
- **Persisted state / invariants:** `state.labour.workers`, `state.workerSeams`; invariants enforce worker-id uniqueness (`state/invariants.ts:1438`).
- **Observation / alert:** `crewHired`/`crewHint` in `buildObservation` (`observe.ts:4378–4379`); `CrewReadinessObservation` publishes role/skill/wage/no-show/ramp.
- **Ledger / NAV:** hiring cost debits `labor`, credits `cash` once; wages unpaid later appear as `wagesPayableCents` liability in NAV (`scoring.ts:1583`).
- **Evidence class:** all source-verified; seed/ruleset/opening/horizon not probed.

## Notes / findings

None. FW-01 concerns the later `soil_test` path with a bound worker (stage 9/11), not hire.
