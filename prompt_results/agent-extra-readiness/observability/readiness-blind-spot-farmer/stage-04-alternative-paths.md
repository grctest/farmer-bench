# Stage 4 — Alternative paths

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: FAIL — alternatives live for owner capability, absent from readiness..

## What works
- `Observation.owner` publishes `blockedCapabilities`/`alternatives` (observe.ts 2168–2169; produced at observe-views.ts 2717–2740) and the dispatcher enforces `OWNER_CAPABILITY_TOOLS` with `assign_task`/`delegate_work_order`/`hire_worker` alternatives.
- `lat.md/community-welfare.md#Owner work capacity` documents that single authority.

## What is broken / missing for an AI agent
- `HerdCareObservation` and `CrewReadinessObservation` carry no blocked-capability or alternative fields; `observe-views.ts#herdCare` performs no capability check.
- A blocked chore (e.g. owner injury preventing feed hauling) is not mirrored in readiness, so the agent sees a dead end.

## How to fix
- Reuse the owner-view alternatives helper when building `herdCare`/`crew`, adding `blockedCapabilities` and `alternatives` (with enabling tools) to each readiness row.

## Evidence
- source-verified: `engine/observe.ts#Observation.owner` vs `#HerdCareObservation`; `engine/observe-views.ts` (2717–2740 vs 2666–2711).
- committed-artifact: `lat.md/community-welfare.md#Owner work capacity`.

## Stage verdict
FAIL — alternatives live for owner capability, absent from readiness.
