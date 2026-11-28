# Stage 1 — Tool exposure

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — observe tool exposed and callable..

## What works
- `get_observation` registered at `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`; `--seed 1` `get_observation` returned `code: OK`.
- `get_profit_levers` publishes the full validated lever list as documented in `lat.md/tools.md#Observations`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`.
- runtime-probed: `--seed 1` `get_observation` OK.

## Stage verdict
PASS — observe tool exposed and callable.
