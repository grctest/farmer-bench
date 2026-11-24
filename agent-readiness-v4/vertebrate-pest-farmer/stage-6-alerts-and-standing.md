# Stage 6 — Alerts and standing

High-pressure alerts and crop-damage complaints must affect neighbour standing.

## Intended behavior

`lat.md/community-welfare.md#Community standing` describes crop-damage complaints.

## What works now (source-verified)

- **WF-01 FIXED (residual):** `wildlifeAlerts` emits a high-severity `crop_damage` alert with `requires:'file_complaint'` (`src/farmbench/engine/wildlife.ts:568-577`), and `complaintKindForEvent` handles the kind (`src/farmbench/engine/community.ts:354-371`).
- Alerts are wired into observations (`src/farmbench/engine/observe-views.ts:1761`).

## What is broken or missing now

- Standing loss requires the agent to call `file_complaint`; there is no automatic capped filing.

## Exact fixes

1. Optionally auto-file in the Night community pass with a deduplicated notice id.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
