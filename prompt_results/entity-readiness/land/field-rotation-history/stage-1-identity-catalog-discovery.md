# Stage 1 — Identity and discovery (field history)

Verdict: **Fully functional** [source-verified].

- `fieldHistory` and `zoneHistories` are field state bounded to four seasons; `withFieldHistory` appends a dated entry, `cropHistorySequence`/`yearsSinceHistoryCrop` read it, and `get_field_status` exposes rotation memory and its quality consequence.
- Series are keyed by field and zone id (`zoneHistoryKey` = `fieldId:zoneId`), not a caller label.
- Trace: `field-history.ts`, `tools/registry/observability.ts`.
