# Stage 1 — Tool exposure

**Lens audit stage** of the readiness-blind-spot-farmer operational loop. Verdict: PASS — observe tool exposed, routed and callable..

## What works
- `get_observation` is registered at `src/farmbench/tools/registry/observe.ts#observeToolEntries` (line 298) and spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (line 125).
- Fixed-seed probe: `invokeTool(session, 'get_observation', {})` returned `code: OK` with a `readiness` slice carrying `crew` and `herdCare`.

## What is broken / missing for an AI agent
- No exposure defect at this stage.

## How to fix
- None.

## Evidence
- source-verified: `tools/registry/observe.ts#observeToolEntries` -> `tools/registry.ts#TOOL_REGISTRY`.
- runtime-probed: `--seed 1` `get_observation` OK, `readiness` present with 1 `herdCare` row.

## Stage verdict
PASS — observe tool exposed, routed and callable.
