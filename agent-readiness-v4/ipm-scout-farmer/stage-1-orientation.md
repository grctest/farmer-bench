# Stage 1 — Orientation

The agent must see scouting history and pest-pressure reads with honest cost and bounded history.

## Intended behavior

`lat.md/precision-agronomy#Scouting`, `#Pest pressure` describe visible history, pressure reads and bounded records.

## What works now (source-verified)

- `get_scouting_history` and `get_field_status` are exposed with a 12-record history cap (`SCOUTING_HISTORY_LIMIT`) and priced reads (v3 probe-confirmed).
- `get_field_status` now exposes `sprayApplications` (`src/farmbench/tools/registry/observability.ts:230`) and weed state (`:228-229`).

## What is broken or missing now

- **IPM-9:** `buildObservation` has no IPM alert or opportunity and the slice never rotates to pest domains.
- **IPM-14:** only one pest profile per scout is evaluated, hiding other guilds.

## Exact fixes

1. Add IPM opportunities/alerts with enabling tools; return ranked per-guild decisions.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
