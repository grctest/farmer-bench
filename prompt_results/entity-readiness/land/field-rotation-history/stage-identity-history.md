# Stages 1–2: identity/discovery and history write/bounding

## Stage 1: Identity, catalog and discovery

The entity is `FieldState.fieldHistory` / `FieldState.zoneHistories`, bounded to
four seasons. It is keyed by field id and zone id, not a caller label.

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field history field | `field-state.ts:142` `readonly fieldHistory?` | source-verified |
| Zone history map | `field-state.ts:148` `readonly zoneHistories?` keyed by zone id | source-verified |
| Append + bound to 4 | `field-history.ts:23-35` `withFieldHistory` `.slice(-4)` | source-verified |
| Read sequence | `field-history.ts:92-96` `cropHistorySequence` | source-verified |
| Years since crop | `field-history.ts:100-116` `yearsSinceHistoryCrop` | source-verified |
| Zone key | `field-history.ts:247-252` `zoneHistoryKey` `fieldId:zoneId` | source-verified |
| Status exposure | `observability.ts:1077-1083` `get_field_status` returns last-4 `fieldHistory` | source-verified |

The history is keyed by field identity (`FieldState.id`) and zone identity
(`zone.id` via `zoneHistoryKey`); harvest commits use `field.id`/`zoneId` from
persisted state, not a caller-supplied label (`crop-zone-commit.ts:488-490`).

Gap: `get_field_status` publishes `fieldHistory` but not `zoneHistories`, the
rotation penalty factor, or the next-crop acceptance verdict (see
[stage-observation.md](stage-observation.md), finding F-05).

Stage 1 verdict: **fully functional** for field-level memory; per-zone memory is
stored but only partially observable.

## Stage 2: History write and bounding

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field write at harvest | `crop-completion-harvest.ts:150-170` `withHarvestHistoryOncePerCropYear` | source-verified |
| Field write callers | `crop-completion-harvest.ts:199+`, `crop-operations.ts:1438`, `crop-completion.ts:1562` via `withFieldHistoryOncePerCropYear` | source-verified |
| Zone write at cut | `crop-zones.ts:1168` `appendZoneHistory`, bounded `.slice(-4)` at `1227-1234` | source-verified |
| Zone→field mirror | `crop-zone-commit.ts:502` `mirrorHarvestZoneHistories` → `withFieldZoneHistories` | source-verified |
| Zone roll-up merge | `field-history.ts:339-359` `mergeFieldZoneHistoriesToField` (latest per year, slice(-4)) | source-verified |
| Zone-keyed field write | `field-history.ts:408-436` `withFieldAndZoneHistory` | source-verified |

A fifth season is dropped: every store path ends in `.slice(-4)`
(`field-history.ts:33,306,335,358,621,1234`). The roll-up is de-duplicated by
year in `mergeFieldZoneHistoriesToField`.

Gap: `withFieldAndZoneHistory` and `withFieldAndZoneHistoryOncePerCropYear`
(`field-history.ts:408,444`) have no caller outside `field-history.ts`; the live
zone path is `appendZoneHistory` + `withFieldZoneHistories`. Recorded as F-03
(Low).

Stage 2 verdict: **fully functional** for the live paths.
