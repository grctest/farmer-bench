# Stage 1 — Orientation

Under realism the agent can see zones only through a dedicated read tool; the base briefing has no zone crop slice. `[SOURCE][RUNTIME]`

## What is exposed

- `src/farmbench/tools/registry/observability.ts#get_field_status` (`include_zones`, default true), `#get_zone_detail`, `#get_zone_alerts` expose per-zone truth built by `src/farmbench/engine/zone-observability.ts:143-226`. `[SOURCE]`
- `src/farmbench/engine/observe.ts#FieldObservation` has `crop` but no `zones`. `[SOURCE]`
- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases, `stateHash e4f7b0d0…`; the seeded realism field `F-001` had one zone `Z-01` with no stand.

## Verdict

PARTIAL (F3) — add an optional canonical `zones` slice to `FieldObservation`, omitted for standard so hashes stay frozen.
