# Stage 7 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Zone alerts carry `enablingTool` through `zoneAlertGuidance` when one exists
  (`buildZoneAlerts`, zone-observability.ts:547-...), and the briefing mapping
  preserves it (zone-observation.ts:48-50).
- The enabling tool is registry-validated before publication in the observation,
  so the agent cannot be pointed at a phantom tool (enabling-tool-integrity).
- Acting on the underlying condition changes the source state (scouting reduces
  stress reads, spraying reduces disease/pest, treating a herd clears
  withdrawal), so the alert disappears on the next rebuild.
- Pond/zone alerts that need a paid service name the service tool.

## What is broken or missing

- For alerts without a guidance tool, the row gives no path.
- The `requires` field names a capability, but the alternatives for a blocked capability are not listed for zone alerts.

## Fix

- Ensure every non-info zone alert has an enabling tool or an explicit unavailable reason with the nearest alternative.
