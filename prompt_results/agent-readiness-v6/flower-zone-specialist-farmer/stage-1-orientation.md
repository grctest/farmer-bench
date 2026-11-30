# Stage 1 — Orientation (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated, `README.md:14`), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can enumerate zone ids/acres, soil/quality state, stands, and the next enabling tool.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| zone enumeration | `get_management_zones` (`tools/registry/advanced-systems.ts:1835`) | source-verified | supported (realism_v1) |
| zone detail | `get_zone_detail` (`tools/registry/observability.ts:1080`) | source-verified | supported (realism_v1) |
| zone alerts incl. flower | `get_zone_alerts`, `buildZoneAlerts` (`zone-observability.ts:619-641`) | source-verified | **ZO-05 fixed** |
| field stand | `get_field_status`, `observabilityToolEntries` | source-verified | supported |

**Trace:** read-only entries → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; availability via `availableToolsForState`; dispatch via `invokeTool` + validation/normalization; reachability gated by `realism_v1` (ZO-04).

**Verdict: supported (ZO-05 resolved; ZO-04 reachability qualifier).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
