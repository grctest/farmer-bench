# Stage 3 — Readiness in observation

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: FAIL — reasons reach the agent; exact chore/day/tool do not..

## What works
- `Observation.readiness` is typed at `src/farmbench/engine/observe.ts` (2146–2149) and rebuilt every round by `buildObservation` (2377).
- `HerdCareObservation` (observe.ts 1172–1185) publishes `due`, `neglected`, `withdrawalTicks`, `disease`, `housingHeadroom`, `beddingAgeDays`.
- `lat.md/tools.md#Observations` promises per-herd care-due reasons and a `readiness` view — both present.

## What is broken / missing for an AI agent
- `HerdCareObservation` has no `dueDay` and no `enablingTool`; `observe-views.ts#buildObservationContext` (2687–2709) copies `status.reasons` straight into `due`.
- An agent told `feed_reserve_empty` cannot tell when it became due or which tool resolves it.

## How to fix
- Extend `HerdCareObservation` with `dueDay` and `enablingTool`, populated in `observe-views.ts#buildObservationContext#herdCare`; validate the tool with `validateRegisteredToolReference` as in `profit-opportunities.ts#visibleProfitOpportunities` (793).

## Evidence
- source-verified: `engine/observe.ts#HerdCareObservation`, `engine/observe-views.ts#buildObservationContext` (live producer of `Observation.readiness`).
- committed-artifact: `lat.md/tools.md#Observations` (documented readiness contract).
- runtime-probed: `--seed 1` observation `readiness.herdCare[0]` keys = `herdId,due,beddingAgeDays,neglected,withdrawalTicks,housingHeadroom`.

## Stage verdict
FAIL — reasons reach the agent; exact chore/day/tool do not.
