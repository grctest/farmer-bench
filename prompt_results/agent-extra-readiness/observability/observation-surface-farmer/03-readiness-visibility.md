# Stage 3 — Readiness visibility

Persona step: confirm herd and crew readiness values reach the observation rather than staying only in state.

## Source-verified

- `Observation.readiness` (`observe.ts:2115-2119`) is `{crew: CrewReadinessObservation[], herdCare: HerdCareObservation[]}`. `CrewReadinessObservation` (1005–…) reports role, skill, fatigue and certifications per employed hand; `HerdCareObservation` (1154–…) reports per-herd care-due reasons.
- `buildObservation` destructures `crewReadiness` and `herdCare` from `buildObservationContext` (2320–2329) and assigns `readiness: {crew: crewReadiness, herdCare}` at 2588.
- `src/farmbench/engine/observe-views.ts` builds these from `state.labour.workers` and herd care state; `lat.md/tools.md#Observations` documents that "a compact readiness view reports each employed hand's role, skill, fatigue and certifications alongside per-herd care-due reasons".
- `Observation.owner` (2130–2147) reports owner availability/fatigue/capability multiplier.

## Runtime probe (seed 1)

`get_observation` reported `readiness.crew` length 0 at opening (seed-1 farm has no employed hands; `crewHired` 0), `herdCare` present as a slice. No hired-worker or care-due scenario was probed, so the populated content is **source-verified** rather than probe-observed.

## What works / what is broken

- **Works**: readiness is a first-class observation slice with a live builder; owner capability is also visible.
- **Broken / missing**: readiness entries have no per-item `enablingTool` (e.g. `hire_worker`, `husbandry_task`), so an agent sees "tired worker" or "care due" without a named action. `crewHint` exists at the top level for the no-hands case.
- **Fix**: add optional `enablingTool` to `CrewReadinessObservation` and `HerdCareObservation` (`observe.ts:1005`, `:1154`) and populate from the existing alert mappings in `observe-alerts.ts#NOTICE_TOOL_BY_CODE`/`salesAlertEnablingTool` patterns.
