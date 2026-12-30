# Stage 2 — History write and bounding

**Verdict: Partially functional (source-verified).** Harvest writes one dated entry per crop-year and the store is bounded to four seasons, but the prompt's named writers (`withFieldAndZoneHistory` / `withZonedHistory`) have no production caller; the live zoned path is `withFieldZoneHistories`.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Whole-field harvest writes history once per crop-year | `crop-completion-harvest.ts:458-478` (`withHarvestHistoryOncePerCropYear` → `withFieldHistory`), called for perennial and annual completion | source-verified |
| Cover termination / perennial completion writes history | `crop-operations.ts:1549`; `crop-completion.ts:1621` | source-verified |
| Zoned harvest appends to the zone series | `crop-zones.ts#harvestZone:1554-1558` (`appendZoneHistory`, slice(-4)) | source-verified |
| Zone history mirrors into `field.zoneHistories` | `crop-zone-commit.ts:314-327,1483-1559` → `withFieldZoneHistories` (`field-history.ts:617-646`) | source-verified |
| Roll-up dedupes by year and bounds to four | `field-history.ts#mergeFieldZoneHistoriesToField:371-391` (latest per year, sort, slice(-4)) | source-verified |
| A fifth season drops the oldest | slice(-4) in `withFieldHistory`, `mergeFieldZoneHistoriesToField`, `withFieldZoneHistories` | source-verified |
| Persisted cap/uniqueness/order | `invariants-extra.ts#assertHistoryAndGradedLots:2619-2677` | source-verified |
| `withFieldAndZoneHistory` / `withZonedHistory` used by production | none in `src/` (only declarations) | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public write | `plant_field` (order) → `harvest_crop` / completion scheduler → history write |
| Engine | `withFieldHistory`, `withFieldHistoryOncePerCropYear`, `appendZoneHistory`, `withFieldZoneHistories`, `mergeFieldZoneHistoriesToField` |
| Scheduler/Night | `scheduler/index.ts` completion path; `applyZoneDECommit` for zoned harvest |
| Persisted state | `field.fieldHistory`, `field.zoneHistories` |
| Invariants | 4-entry cap, non-decreasing year, unique field year, unique zone `cropId:yearIndex`, non-negative yield |
| Observation | `get_field_status.fieldHistory`; `observation.fields[].zones[].history` |
| Ledger/NAV | none directly; history feeds rotation quality |
| Findings | FH-09 (unused named writers), FH-11 (literal cap) |

## Notes

- `withFieldAndZoneHistory` and `withFieldAndZoneHistoryOncePerCropYear` are exported pure helpers; the live zoned write path is `harvestZone` → `withFieldZoneHistories`, which keeps both stores consistent. The capability is present, the named helper is not the live path.
