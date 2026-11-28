# Stage 7 — Action and settlement

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — acting under any fidelity settles against the same underlying state..

## What works
- Perturbation is applied to the agent-facing copy only: `applyObservability` spreads the observation (`{...observation}`) and never touches `FarmState`; `observationWithSessionContext` operates on completed tool data.
- Settlement and state mutation go through `invokeTool` on the run state, independent of the projection level.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/observability.ts#applyObservability` / `#applyAgentObservability` (read-only), `runner/dispatcher-transcript.ts#observationWithSessionContext`.

## Stage verdict
PASS — acting under any fidelity settles against the same underlying state.
