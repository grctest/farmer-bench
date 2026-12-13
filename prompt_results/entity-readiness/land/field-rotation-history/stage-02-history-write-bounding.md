# Stage 2 - History write and bounding

**Stage question:** Do harvest writers record a crop, does the zone-to-field merge avoid duplication, and does a fifth season drop the oldest entry?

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
| Whole-field harvest records once per crop-year, updating the yield on a repeat record instead of appending | `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear` (154-172) | source-verified | confirmed |
| Planting/other completion also records once per crop-year | `src/farmbench/engine/crop-completion.ts` (1559); `src/farmbench/engine/crop-operations.ts` (1490); `field-history.ts#withFieldHistoryOncePerCropYear` (98-105) | source-verified | confirmed |
| Same year replaces (latest crop wins), never duplicates; series sliced to four | `#withFieldHistory` (35-48) | source-verified | confirmed |
| Zone harvest mirrors per-zone series and refreshes the field merge | `src/farmbench/engine/crop-zone-commit.ts` (1104-1108), `#mirrorHarvestZoneHistories` (238-252); `field-history.ts#withFieldZoneHistories` (604-645) | source-verified | confirmed |
| Merge keeps latest per year, sorts and caps at four | `#withFieldZoneHistories` (611-643), `#mergeFieldZoneHistoriesToField` | source-verified | confirmed |
| Zone series are deduped by `cropId:yearIndex` on write | `#withFieldZoneHistories` (620-631) | source-verified | confirmed |
| The named `withFieldAndZoneHistory` writer is test-only | `#withFieldAndZoneHistory` (424-455), `#withFieldAndZoneHistoryOncePerCropYear` (460-490); callers only in `tests/unit/engine/zone-persistence.test.ts` | source-verified | **FH-02** |

## Trace

Harvest (whole field or zone) → once-per-crop-year writer → replace-or-append → slice(-4) → persisted. Zone harvest additionally mirrors `priorCropHistory` into `zoneHistories` and refreshes `fieldHistory` from the merged store.

## Gaps

- **FH-02:** the exported zone+field writer is not on the live path.
