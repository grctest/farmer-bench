# Stage 11 — History durability and invariants

**Verdict: Functional at source level with low-severity drift (runtime not re-probed).** The merge and idempotent writers are live, and `assertStateInvariants` rejects out-of-order, duplicate, over-cap or negative-yield history; it does not cross-check the field store against the zone merge.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Zone→field merge, dedup, cap | `field-history.ts#mergeFieldZoneHistoriesToField:371-391` (latest per year, sort, slice(-4)) | source-verified |
| Zone mirror | `field-history.ts#withFieldZoneHistories:617-646`; called `crop-zone-commit.ts:323,1555` and `field-zones.ts:502` | source-verified |
| One entry per harvest, no duplication | whole-field `withHarvestHistoryOncePerCropYear` (`crop-completion-harvest.ts:458-478`); zoned `appendZoneHistory` + `withFieldZoneHistories` dedup by `cropId:yearIndex` | source-verified |
| Invariant rejects out-of-order/duplicate/cap | `invariants-extra.ts#assertHistoryAndGradedLots:2635-2677` (field: year non-decreasing, unique, ≤4; zone: year non-decreasing, unique `cropId:yearIndex`, ≤4) | source-verified |
| Invariant is registered and called | `invariants.ts:154`; `assertStateInvariants` called `scheduler/index.ts:1601` and `runner/dispatcher.ts:1660` | source-verified |
| Field vs zone cross-consistency | not checked (each store validated independently) | source-verified (FH-08) |
| Named writers used by production | `withFieldAndZoneHistory` / `withZonedHistory` have no caller | source-verified (FH-09) |
| History survives tick/phase/year | arrays live on `FarmState.fields`; no reset on clock roll | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Writers | `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `withFieldZoneHistories`, `appendZoneHistory` |
| Invariant | `assertHistoryAndGradedLots` → `assertStateInvariants` |
| Persistence | `field.fieldHistory` (≤4), `field.zoneHistories[zoneId]` (≤4) |
| Durability | state snapshot across tick/phase/year; no clearing path |
| Findings | FH-08, FH-09, FH-11 |

## Notes

- Re-checked prompt notes: F-04 (zoned harvest mirrors `field.zoneHistories`) and F-06 (invariant checks zone-series order, dedup and cap) are both present.
- A history that changes only a report is not the case here: history feeds `seedQuality`, management quality and (whole-field only) continuous-corn yield.
