# Stage 1 — Tool exposure

**Lens audit stage** of the stale-observation-farmer operational loop. Verdict: PASS — imagery order and prescription tools exposed..

## What works
- `order_imagery` (registry/imagery.ts 26), `apply_imagery_prescription` (57) and `get_imagery_status` (75) are registered via `TOOL_REGISTRY`.
- Runtime probe: `order_imagery` on F-001 with `satellite_ndvi` returned `code: OK`, order `IMG-F-001-0-1-1`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/imagery.ts#imageryToolEntries`.
- runtime-probed: `--seed 1` `order_imagery` OK.

## Stage verdict
PASS — imagery order and prescription tools exposed.
