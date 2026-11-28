# Stage 1 — Tool exposure

**Lens audit stage** of the fidelity-level-farmer operational loop. Verdict: PASS — observe tool exposed and level parsed..

## What works
- `get_observation` registered at `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`; `--seed 1` `get_observation` OK.
- `--observability <full|noisy|delayed|missing>` parsed by `parseObservabilityLevel` (`runner/observability.ts#parseObservabilityLevel`, 63–70) and carried on the run/session (`dispatcher.ts` 451).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/observe.ts#observeToolEntries`, `runner/observability.ts#parseObservabilityLevel`, `runner/dispatcher.ts` (451).
- runtime-probed: `--seed 1` `get_observation` OK.

## Stage verdict
PASS — observe tool exposed and level parsed.
