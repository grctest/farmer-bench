# Stage 2 — View application

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — both helpers have live callers..

## What works
- `src/farmbench/runner/observability.ts#applyObservability` (185–273) handles the four levels; `#applyAgentObservability` (340–357) projects arbitrary read-tool data via `projectValue` (367–423).
- Live callers: `providers/prompt.ts` (373) for observations and `runner/dispatcher-transcript.ts#observationWithSessionContext` (72/88) for dispatcher read results. Both helpers are therefore live, not published-only.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/observability.ts#applyObservability` / `#applyAgentObservability` with two live call chains.
- committed-artifact: `lat.md/providers.md#Fidelity and perturbation`, `lat.md/tools.md#Observations`.

## Stage verdict
PASS — both helpers have live callers.
