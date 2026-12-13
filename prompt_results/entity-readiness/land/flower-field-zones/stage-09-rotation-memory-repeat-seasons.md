# Stage 9 - Rotation memory and repeat seasons

**Stage question:** Do zone flower histories carry into the next crop or season, retain cut parity and soil state, and does stand telemetry expose per-zone state across cuts?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Zone history append is capped to four seasons | `src/farmbench/engine/crop-zones.ts#appendZoneHistory` (1504-1522); `src/farmbench/engine/field-zones.ts#appendZonedHistory` (413-426) | source-verified | confirmed |
| Zone histories merge to the field series | `src/farmbench/engine/field-history.ts#mergeZonedHistoryToField` (354-...), `#mergeFieldZoneHistoriesToField` | source-verified | confirmed |
| Per-zone rotation penalty reads the zone series | `#rotationPenaltyForZone` (`crop-zones.ts` 1524-1545); `field-history.ts#rotationAcceptance` | source-verified | confirmed |
| Flower crops have no legume N credit (empty table entry) | `crop-zones.ts#legumeNCreditForCrop` (1547-1553); `#LEGUME_N_CREDIT_LB_AC` (191-196) | source-verified | confirmed |
| Stand telemetry exposes per-zone state | `#withStandTelemetry` (1817-...); `src/farmbench/engine/observe.ts#CropStandTelemetry` (1150) | source-verified | confirmed |
| Cut counter and cycle year persist across the year boundary | `phenology.ts#flowerCutCycleForYear` (314-328); `flower-contract.ts#FlowerCuttingState` (145-160) | source-verified | confirmed |
| Zone soils persist and are invariant-bounded | `src/farmbench/engine/state/invariants-extra.ts` (2150-2200) | source-verified | confirmed |

## Trace

Zone cut → `appendZoneHistory` → `zoneHistoryContributionsFromZones` → `withFieldZoneHistories` at harvest → field merge → next season's `rotationPenaltyForZone` → penalty. Cut cycle persists on the stand and resets from its persisted cycle year.

## Gaps

- None source-verified. Note that flowers carry no legume N credit, which is correct for ornamentals.
