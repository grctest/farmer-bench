# Stage 2 — Zone setup (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Zone creation enforces count bounds, acre tolerance, unique ids, and parent-field acre totals.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| create zones | `engine/field-zones.ts#createFieldZones` | source-verified | supported (realism_v1) |
| count bounds | `FIELD_ZONES_MIN`, `FIELD_ZONES_MAX` | source-verified | supported |
| acre tolerance / total | `ZONE_ACRES_TOLERANCE`, `zoneAcresTotal` | source-verified | supported |
| yield factor / invariant | `fieldZonesYieldFactor`, `assertFieldZones` | source-verified | supported |

**Trace:** `createFieldZones` → validate count/acres → persist zone records → `assertFieldZones` invariant → observation. Guard paths (too many zones, acre mismatch) reject non-destructively.

**Verdict: supported (ZO-04 reachability qualifier).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: ZO-04 open — zone tools are `realism_v1`-gated under the recorded `standard` control. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
