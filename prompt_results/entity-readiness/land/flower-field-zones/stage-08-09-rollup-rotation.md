# Stages 8–9: Heterogeneous rollup/observation and rotation memory

## Stage 8: Heterogeneous-field rollup and observation

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Rollup crop id | `crop-zones.ts:1270` `fieldRollupCropId` | source-verified |
| Heterogeneous | `crop-zones.ts:1286` `isHeterogeneousField` | source-verified |
| Seam description | `crop-zones.ts:1348` `describeManagementZoneSeam` | source-verified |
| Zone reader | `field-zones.ts:530` `describeFieldZones` → `advanced-systems.ts:2229` `get_zones` | source-verified |
| Zone briefing | `realism/zone-observation.ts:36` `zoneBriefingAlerts` → `observe-views.ts:3390` | source-verified |
| Rollup scalars | `field-zones.ts` `rollupZoneScalars` | source-verified |

Rollup preserves heterogeneity via `isHeterogeneousField`/`fieldRollupCropId`
and the zone reader is a real tool. Whether a lagging zone is always visible in
`buildObservation` was not exhaustively traced; the prompt's High concern (a
rollup that hides a lagging zone) is not proven either way.

Stage 8 verdict: **partially functional** (not fully verified).

## Stage 9: Rotation memory and repeat seasons

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Zone history append | `crop-zones.ts:1219-1236` `appendZoneHistory` (bounded 4) | source-verified |
| Zone→field merge | `crop-zone-commit.ts:502` `mirrorHarvestZoneHistories` → `withFieldZoneHistories` (`field-history.ts:593`) | source-verified |
| Zone rotation penalty | `crop-zones.ts:1239` `rotationPenaltyForZone` (uses `rotationAcceptance`) | source-verified |
| Legume N credit | `crop-zones.ts:1262` `legumeNCreditForCrop`, used `crop-completion-harvest.ts:623` | source-verified |
| Stand telemetry | `crop-zones.ts:1534` `withStandTelemetry` | source-verified |

Zone flower history is appended at each cut and mirrored to the field history.
A second season retains cut counters via `flowerCutCycleForYear` year rollover
(`crop-completion.ts:1809-1816`). `rotationPenaltyForZone` has no external caller
(the field-level `zonedRotationPenaltyFactor` is the live consumer), so the
zone-isolated penalty is advisory.

Stage 9 verdict: **partially functional**.
