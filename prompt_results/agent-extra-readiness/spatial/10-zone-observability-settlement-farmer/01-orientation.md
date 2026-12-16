# Stage 1 — Orientation

Question: under realism, does the agent see the field's zones and their crop state before it acts?

## What works

- **source-verified** `get_zone_detail` publishes per-zone acres, crop id/stage, yield potential,
  pest/disease levels, prescriptions, progress and grid geometry (`observability.ts:1290-1370`),
  and the field record carries `zones` with `cropStand`/`standStatus`/`zoneProgress`.
- **source-verified** zone tools (`plant`, `harvest`, `terminate` via `zoneIds`/scope) return
  per-zone result lines (`zoneResults`) and notices.

## Gaps

- The cell listing in `get_zone_detail` labels every field cell with the requested zone id
  (observability.ts:1310-1324), so the per-zone geometry read is wrong.
- Per-zone `qDay`/quality is not published.

## Fix

- Fix the cell listing to the zone's real cells and add per-zone quality.
