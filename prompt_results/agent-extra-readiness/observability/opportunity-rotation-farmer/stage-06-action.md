# Stage 6 — Action

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — surfaced levers carry actionable tools..

## What works
- Each observation entry carries a validated `tool`/`enablingTool`; `get_profit_levers` exposes the full list for action.
- Acting on a lever settles through the normal registered tool path (`invokeTool`).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe.ts#buildObservation` (2523–2537) and `tools/registry.ts#TOOL_REGISTRY`.
- runtime-probed: sampled entries (`sell_cull -> send_to_processing`, `poultry -> manage_poultry`, `crop -> plant_field`) all named registered tools.

## Stage verdict
PASS — surfaced levers carry actionable tools.
