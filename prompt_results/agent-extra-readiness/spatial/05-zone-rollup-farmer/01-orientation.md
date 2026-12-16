# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see per-zone soil/crop state, zone acreage, field quality and the NAV breakdown before it acts?

## What works

- **source-verified** `get_zone_detail` publishes zone acres, crop id/stage, yield potential,
  pest/disease levels, prescriptions and grid geometry (`observability.ts:1290-1370`), and
  `get_field_status` publishes whole-field soil, stand and quality.
- **source-verified** NAV is available through the run's NAV snapshot (`facade.navSnapshot`) and
  the scoring breakdown; `scoreFarmRun` returns both bases and the component breakdown
  (`scoring.ts`).
- **source-verified** zone crop values feed `cropAssetValues` in NAV (scoring.ts:1460-1490).

## Gaps

- Per-zone quality (`qDayByZone`) is not in any tool view; the agent sees zone progress and pest levels, not the quality that prices the zone stand.
- The NAV breakdown is not exposed as a tool result in the agent surface (only through scoring output).

## Fix

- Add `qDayByZone` and a `zoneValueCents` per zone to `get_zone_detail`, and expose the NAV breakdown (growing/perennial/land/... totals) through a read tool.
