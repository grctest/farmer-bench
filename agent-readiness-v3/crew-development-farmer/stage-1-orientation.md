# Stage 1 — Orientation

The agent must first see who is available and what the current crew can do, then identify capability gaps before assigning anyone to critical work.

## Intended behavior

The design promises that hiring markets and worker records expose the raw material of a crew. `lat.md/machinery-labor.md#Hiring, morale, and comp` describes `hireMarketCandidate`, `hireMarketPoolSize` and `hireSurgeMultiplier` as the source of hired skill; `lat.md/machinery-labor.md#Worker performance and coaching` says a compact `readiness` view reports each hand's role, skill, fatigue and certifications; `lat.md/tools#Observations` adds that `buildObservation` exposes that readiness view plus an `opportunities` list with enabling tools. `lat.md/environmental-systems.md#Worker safety` requires `get_safety_status` to publish required certifications and worker coverage.

## What works now

- `get_hire_market` is registered as a read-only `*` tool. Its handler at `src/farmbench/tools/registry/labor.ts:486-537` returns `poolSize`, `weekIndex`, `crewHint` and, for every candidate, `skill`, `reliabilityScore` and `wageAskCents` from `hireMarketCandidate` (`src/farmbench/engine/labour-management.ts:668`). Seed-1 probe: `poolSize: 12`, candidate 0 `skill: 0.95, reliabilityScore: 0.774, wageAskCents: 2070`.
- Passing a candidate `index` to `hire_worker` binds that candidate's skill and reliability (`labor.ts:120-140, 187-211, 309-322`), so orientation directly drives hiring quality.
- `get_observation` publishes a `readiness.crew` array with `workerId`, `role`, `skill`, `fatigue`, `managerId`, `morale`, `performance` (score/tier/moraleBand/resignationRisk), `certifications`, `spendLimitCents` and `qualifiedOperations` (`src/farmbench/engine/observe.ts:768-788`, confirmed by probe). `crewHint` names `hire_worker`, `get_org_chart` and `delegate_work_order` once hands exist.
- `get_safety_status` exposes required certifications and coverage (`lat.md/environmental-systems.md#Worker safety`), letting an agent discover that `spray` needs two certificates before assigning that work.

## What is broken or missing now

- **Specialty and reliability are not observable (CD-1/CD-6).** The readiness crew records built at `observe.ts:768-788` contain no `specialty` and no `reliabilityScore` field, even though both live on the worker seam (`src/farmbench/engine/state/foundation-seams.ts:307,339`). `get_worker_performance` returns work quality plus the **farm-wide** `delegationQuality` but no per-hand reliability (`src/farmbench/tools/registry/labor-performance.ts:101-124`). An agent cannot see the assigned specialty or the attendance-reliability score it is supposed to watch.
- `get_hire_market` does not expose a "gap" view — it lists candidates but does not compare their skills/certs against the work the farm actually needs; `crewHint` is a generic string. Gap analysis is left entirely to the agent.

## Exact fixes

1. Add `specialty: seam?.specialty ?? null` and `reliabilityScore: reliabilityScoreFor(state, worker.id)` to `CrewReadinessObservation` in `src/farmbench/engine/observe.ts:768-788` (import from `task-assignments.ts`), so orientation exposes what the persona manages.
2. Add per-worker `reviewedTasks` / `reliability` fields to the `get_worker_performance` payload in `src/farmbench/tools/registry/labor-performance.ts:111-121`, keeping `delegationQuality` as the separate farm-wide review-discipline metric.
3. Extend `crewStrategyHint` (used at `observe.ts:1155`) to name the specialty/certificate gaps for the next due work order, using `qualifiedOperations` already computed at `observe.ts:783-785`.
