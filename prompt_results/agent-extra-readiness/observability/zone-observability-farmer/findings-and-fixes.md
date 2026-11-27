# Findings and fixes — zone-observability farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` direct probes. No dispatcher probe was run.

## F1 (High) — Zone cause-chain alerts are advisory-only: no enabling tool
`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 emits `{id, kind, message, severity}` only. The fan-in inference (`src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2916–2927) cannot derive a tool from the bracketed message. `--seed 1` realism probe: both critical zone/pen alerts had no `enablingTool`/`requires`. The agent sees a precise cause but no next action.
**Fix:** extend `ZoneAlert` (`src/farmbench/engine/zone-observability.ts` lines 470–481) with `enablingTool` and `requires` derived from `type`; propagate both through `zoneBriefingAlerts` (zone-observation.ts lines 37–47) and validate with `validateRegisteredToolReference`, mirroring `namedDeadlines` (`observe-alerts.ts` lines 422–434).

## F2 (Low) — "Standard byte-identical" claim is design-verified but not runtime-proven
`src/farmbench/engine/realism/zone-observation.ts` module header (lines 1–8) asserts byte identity; `#zoneWorkOrderSlice` (lines 22–32) omits absent keys and `buildZoneAlerts` (zone-observability.ts lines 484–612) iterates absent arrays. The `--seed 1` probe confirmed zero zone alerts in standard. I did not execute a with/without-module hash comparison, so no runtime claim is made.
**Fix:** add a targeted test that serialises `buildObservation` for a standard state with and without the realism barrel imported and asserts identical canonical bytes; link it from `lat.md/engine-support.md#Zones and spatial readers` once passing.

## F3 (Low) — Paged tools do not uniformly surface `pagingError`
`src/farmbench/engine/zone-observability.ts#pagingError` (lines 61–78) returns `BATCH_TOO_LARGE` for `limit > 25`, and `tools/registry/grid.ts` imports it (line 10), but `tools/registry/foundation.ts` imports only `paginate` (line 49) while enforcing the 25-item cap in prose/round-budget text (lines 792–809). The cap is enforced by `paginate`'s clamp, but an over-limit caller on that path receives a silently clamped page rather than an explicit error code.
**Fix:** call `pagingError(cursor, limit)` before `paginate` in the foundation herd/zone read handler, matching the grid tool.

## What works (source-verified + probe)
- `paginate` (zone-observability.ts lines 37–58), `OBS_PAGE_MAX = 25` (line 14), `pagingError` (lines 61–78) are correct; 60-row walk → 6 pages, 60 unique, stable order.
- `buildZoneAlerts` cause chains (three entries each in probe) and severity thresholds (stress ≥0.7, cohort health <40) are live.
- `zoneBriefingAlerts` maps critical→high, warn→medium; alerts reach `Observation.alerts` via `observe-views.ts#buildObservationTail` lines 2865/2871.
- Standard state produced zero zone-sourced observation alerts.
- No stale or missing symbols in the cited paths.
