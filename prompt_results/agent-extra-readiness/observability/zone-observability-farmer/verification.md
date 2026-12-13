# Verification - zone-observability farmer

## Environment and mode

- Workspace: `/workspace/farmer-bench` only.
- Batch rules: `prompt_results/_rerun/RULES.md` - source-only audit, no
  permission requests, no full test suite or check chain, no dispatcher probes,
  no live model provider, no edits outside the target folder.
- Runtime behavior: **not re-probed**. No fixed-seed run was executed.
- Mount health: no Input/output error (EIO) was encountered. One broad `grep`
  across `src/` hit the 120 s tool timeout; the same read was retried with a
  narrower command and succeeded, so no path was skipped.

## What was verified (source reads)

| claim | method | result |
|---|---|---|
| Paged zone/grid/herd tools registered/routed | `tools/registry.ts:134-136,212`; registry files; inventory test | verified |
| `buildZoneAlerts` cause chains and severities | `zone-observability.ts:473-714` | verified |
| Briefing mapping preserves severity; chain only as text | `realism/zone-observation.ts:40-56`; `observe.ts:1692-1707` | verified |
| `OBS_PAGE_MAX` caps and `paginate` cursor math | `zone-observability.ts:16,39-80`; per-tool guards | cap verified; `paginate` sanitizes (ZO-11) |
| Cursor walk partitions a static list | reasoned over `paginate` | verified |
| Zone slices gated by data presence | `buildZoneAlerts` loops; module header | withdrawal slice not gated (ZO-02) |
| Zone stress pressure producers/consumers | `crop-zone-commit.ts:1674-1716`; all `pestLevel`/`diseaseLevel` writes | no seeding/reducing writer (ZO-20) |
| `zone.progress` / `zone.lastScouted*` writers | repo-wide symbol search | no production writer (ZO-04/ZO-05) |
| Sensor scope note reflects active sensors | `observability.ts:1181,1372`; `info-sensors.ts:156-169,185-202` | no (ZO-07) |
| Herd detail default limit | `foundation.ts:1053-1079`; `livestock-cohorts.ts:71` | default 50 rejected by 25 cap (ZO-06) |
| Alert enabling tools are registered | `zoneAlertGuidance`; `registry.ts:873` | verified |

## What was not verified

- The 365-day evidence chain, the spray -> zone-pressure clearing path, and the
  standard/realism byte comparison: no run was authorized. The fidelity split is
  argued from source and the documented single realism mode
  (`lat.md/spatial-realism.md:3-5`).
- Concurrent-run contamination of `get_grid_status` (ZO-16) is reasoned from the
  code (module-global fallback), not observed.
- The stale legacy-shape test (ZO-19) was not executed; it is a source-level
  contradiction with `scenario.ts:724-745`.

## Queries used (scoped to the workspace)

- `paginate|OBS_PAGE_MAX|pagingError`
- `buildZoneAlerts|zoneBriefingAlerts|criticalWakeAlerts|quietDayHint|shouldWakeEarlyForAlerts`
- `pestLevel|diseaseLevel|sprayDamage|zoneSpray`
- `zoneProgress|lastScoutedDay|lastScoutedYearIndex|zone.progress`
- `withdrawalUntilDay|withdrawalUntilYearIndex|checkAnimalSaleAllowed|herdWithdrawalActive`
- `zoneStripsForField|lastGridTickStats|boundToolResultData|MAX_TOOL_RESULT_BYTES`
