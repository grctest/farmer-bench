# Stage 1 — Tool exposure

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: PASS — observe tool exposed and callable..

## What works
- `get_observation` registered at `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`; `--seed 1` `get_observation` OK.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`.
- runtime-probed: `--seed 1` `get_observation` OK with an `alerts` slice.

## Stage verdict
PASS — observe tool exposed and callable.
