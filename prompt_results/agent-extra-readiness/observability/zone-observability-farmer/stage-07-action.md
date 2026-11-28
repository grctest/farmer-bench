# Stage 7 — Action

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — alerts are actionable..

## What works
- Zone alerts carry validated enabling tools (`scout_field`, etc.); `get_zone_detail`, `get_field_status` and `get_zone_alerts` expose the underlying truth so the agent can act and settle.
- Zone work-order progress is read by `zoneWorkOrderSlice` (22–32) and surfaced on work-order observations.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/zone-observability.ts#zoneAlertGuidance`, `engine/realism/zone-observation.ts#zoneWorkOrderSlice`.
- runtime-probed: stressed alert carried `enablingTool: scout_field`.

## Stage verdict
PASS — alerts are actionable.
