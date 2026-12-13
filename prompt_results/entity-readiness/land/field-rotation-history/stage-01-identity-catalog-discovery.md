# Stage 1 - Identity, catalog and discovery

**Stage question:** Is the entity exactly the field's `fieldHistory`/`zoneHistories` durable state, keyed by field/zone id, and does `get_field_status` expose the memory and its quality consequence?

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
| History lives on `FieldState` as `fieldHistory` and `zoneHistories` | `src/farmbench/engine/state/field-state.ts` (`fieldHistory`, `zoneHistories` ~140-180) | source-verified | confirmed |
| A harvest appends a dated entry | `src/farmbench/engine/field-history.ts#withFieldHistory` (27-49); `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (154-172) | source-verified | confirmed |
| Sequence and years-since readers | `#cropHistorySequence` (108-112), `#yearsSinceHistoryCrop` (116-132) | source-verified | confirmed |
| History is keyed by field id and `fieldId:zoneId`, never a caller label | `#zoneHistoryKey`; `#historyForFieldZone` (285-292) | source-verified | confirmed |
| `get_field_history`-style readout reaches status/observation with rotation pressure | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (690-698 rotation pathogen pressure); `src/farmbench/engine/observe-views.ts#rotationDiversityAdvisory` (`field-history.ts` 231-250) | source-verified | confirmed |
| The bounded memory is four seasons | `#withFieldHistory` (48) | source-verified | confirmed |

## Trace

Harvest → `withHarvestHistoryOncePerCropYear` → `withFieldHistory` (year-keyed replace, slice(-4)) → persisted on the field → next season's `yearsSinceHistoryCrop`/`rotationAcceptance`/`refinedRotationQualityFactor` read it → `get_field_status` publishes derived pressure.

## Gaps

- None source-verified.
