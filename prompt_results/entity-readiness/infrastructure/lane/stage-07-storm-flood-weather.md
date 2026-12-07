# Stage 7 - Storm, flood and weather damage

Verdict: **fully functional** (source-verified).

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| Event set | `STRUCTURE_DAMAGE_EVENT_IDS = fire,hail,derecho,blizzard,winter_storm` - infrastructure-assets.ts:113-119 | source-verified | pass |
| Event caller | `events.ts` loops triggered events, passes `assetIds` - events.ts:1171-1196 | source-verified | pass |
| Storm cap | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, applied to assets - infrastructure-assets.ts:122,1315-1320 | source-verified | pass |
| Per-event dedupe | `lastStormDamageEventId` guard - infrastructure-assets.ts:1303 | source-verified | pass |
| Same condition book | asset `conditionPct` reduced, then `applyInfrastructureServiceDerates` - infrastructure-assets.ts:1321-1345 | source-verified | pass |
| Flood cap | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` - infrastructure-assets.ts:125,1652-1657 | source-verified | pass |
| Flood caller | Night flood exposure - events.ts:1197-1218 | source-verified | pass |
| Flood applies to assets | asset loop reduces `conditionPct` - infrastructure-assets.ts:1756-1787 | source-verified | pass |
| Flood protection | `protect_flood_assets` stamps assets, exposure clears stamp - infrastructure-assets.ts:1569-1634,1758-1774 | source-verified | pass |
| Notice | `STRUCTURE_STORM_DAMAGE` names repair tools - infrastructure-assets.ts:1356-1358 | source-verified | pass |

## Trace

Weather events reach the infrastructure book through the same `conditionPct`
field the inspection/Night path mutates. Storm damage is `round(min(40, severity*40))`
per asset per event, deduped by event id. Flood exposure on an overdue flood
night charges `min(15, severity*15)` (plus a bounded runoff bonus), consumed once
per event, and is waived for flood-protected assets. Because all paths write the
single `conditionPct`, downstream service factors and NAV see one book.

## Notes

- `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` is technically exceeded by the runoff bonus up
  to `+10` (`FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT`, infrastructure-assets.ts:128,1661).
  This is a documented extra budget, not a cap violation.
