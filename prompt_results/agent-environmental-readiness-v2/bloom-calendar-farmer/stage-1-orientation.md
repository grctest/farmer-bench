# Stage 1 — Orientation

Can the agent see the bloom calendar, crop bloom stage, and the current nectar window before acting?

Verdict: **Functional** for exposure, reachability and observability. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `get_apiary_quality` and `get_field_status` are registered through `apiaryToolEntries` / observe entries; `src/farmbench/tools/registry.ts:199` mounts `apiaryToolEntries`. |
| Registration/availability | Reachable | `get_extreme_outlook` and climate readouts are registered in `src/farmbench/tools/registry/events.ts:100-160`. |
| Handler | Live | Per-colony apiary view built in `src/farmbench/engine/observe-views.ts:2745-2831`. |
| Engine mutation | N/A (read) | `src/farmbench/engine/observe-views.ts:2757` `inBloom: apiaryBloomActive(clock.day)`. |
| Scheduler/Night caller | N/A | Read-only path. |
| Persisted state/invariants | N/A | No state written. |
| Observation/alert | Live | `src/farmbench/engine/bees.ts:846-853` raises "Outside calibrated bloom windows: expect limited nectar flow" when hives exist and no window is active. |
| Ledger/NAV | N/A | No settlement. |

## Per-stage trace

- **Bloom calendar readout** is published as `bloomCalendar` from `APIARY_BLOOM_CALENDAR` in `src/farmbench/engine/observe-views.ts:2820-2831`. Each row carries `startDay`, `endDay` and `active`. It does **not** carry the forage label (`dandelion`, `white_alsike_clover`, `sweetclover_alfalfa`, `goldenrod_aster`) even though the source data has it (`src/farmbench/engine/calibrated-livestock.ts:343-372`), so an agent cannot tell which window is which.
- **Per-field nectar window** is `fieldNectarWindow` in `src/farmbench/engine/observe-views.ts:499-536`: it returns `bloomActive`, `cutBlackoutUntilDay`, `basis` and an `enablingTool` (`harvest_field` during blackout, otherwise `manage_bees`).
- **Crop bloom stage** is available from `get_field_status` through the crop stand `stage` (`flowering`, `grain_fill`, ...) produced by `stageForStandGdd` in `src/farmbench/engine/phenology.ts:588`.
- **Climate regime** is observable via `src/farmbench/engine/observe-views.ts:2877-2887` (`regimeId`, `kind`, `severity`, end day).

## Gaps

- The calendar projection omits `forage`, so the agent sees windows but not what blooms in them (Low, folded into the calendar finding).
- `apiaryBloomActive` and the projection both convert month/day with flat 30-day months (see [stage-3](stage-3-calendar-windows.md)).
