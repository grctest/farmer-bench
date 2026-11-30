# Stage 7 — Repeat-cut parity (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A second cut per zone is supported by the per-zone cut counter and bounded cut cycle.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| cut-cycle bound / renewal | `crop-zones.ts:1033,1071`, `phenology.ts#flowerCutCycleForYear` | source-verified | supported (realism_v1) |
| per-zone parity readout | `zone-observability.ts:488-490,639` (cutCount) | source-verified | **ZO-05 fixed** |
| unique lot per cut | `crop-completion.ts:1306` | source-verified | supported |
| scheduler/second cut | `runScheduler`, `planHarvestFanout` | source-verified | supported |

**Trace:** schedule second cut → zone fanout → completion increments `cutsThisYear` and mints a new `FL-` lot → zone alert cut count rises → parity readable from zone observations. No first-cut-only implementation remains in source; a runtime parity comparison was not performed.

**Verdict: supported (ZO-05 resolved; ZO-04 qualifier).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `zoneStandPlanterParity` (0 callers), `zone-observability.ts#cutCount/flowerGrade`, `buildZoneAlerts`, `get_zone_detail`. Historical stage analysis above is retained.
