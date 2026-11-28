# Stage 1 — Tool exposure

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — paged read tools exposed and callable..

## What works
- Paged read tools are registered: `get_field_status` (`tools/registry/observability.ts` 441), `get_zone_detail` (1080), `get_zone_alerts` (1332), `get_grid_status` (`tools/registry/grid.ts` 82).
- Runtime probe on a realism seed: `get_zone_alerts`, `get_zone_detail` and `get_field_status` all returned `code: OK` with `total`/`nextCursor` fields.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `tools/registry/observability.ts#get_field_status/#get_zone_detail/#get_zone_alerts`, `tools/registry/grid.ts#get_grid_status`.
- runtime-probed: realism seed tool invocations OK.

## Stage verdict
PASS — paged read tools exposed and callable.
