# Stage 1 — Orientation (bloom-calendar farmer)

**Purpose.** Can the agent see the bloom calendar, the crop bloom stage and the current nectar window before committing hives?

## What works

`ApiaryObservation` (`src/farmbench/engine/observe.ts:1005-1046`) publishes `inBloom`, `bloomCalendar` (start/end/active per forage window), `forageIndex`, `placement`, `miteDynamics`, `splitReady`, `winterRisk` and storage fields. `projectApiaryBlocks` (`observe-views.ts:2012-2114`) fills them from `apiaryBloomActive`, `APIARY_BLOOM_CALENDAR`, live weather and state seams. `forageIndex` there includes smoke and drought inputs (`:2072-2085`). `apiaryAlerts` (`bees.ts:733-851`) adds an `apiary:bloom` "outside calibrated bloom windows" notice. Fallback tool args for `manage_bees` are widened by `input-schema-fallbacks.ts` (`action`, `tempC`, `humidityPct`, `smokeTaintPct`, `moisturePct`) — `source-verified`.

Field bloom is separately derivable: `get_field_status` exposes `cropStand.stage`, and `stageForGdd(gdd, target)` (`phenology.ts:433`) labels flowering at 0.5–0.7 of maturity thermal time. Design intent: `lat.md/livestock.md#Apiary` and `lat.md/crops.md#Crop development`.

## What is broken / missing

**OPEN F2 (MEDIUM) — cut blackout not observed.** `ApiaryObservation` has no `lastForageCutDay`, `cutBlackoutUntilDay` or blackout basis field (`observe.ts:1005-1046`; `observe-views.ts:2018-2114`). An agent sees low `forageIndex`/nectar but not the causal mowing signal, so it cannot distinguish a cut blackout from a weather dearth. `source-verified`.

**OPEN F4 (LOW) — calendar day conversion drift.** Both `apiaryBloomActive` (`bees.ts:570-571`) and the published `bloomCalendar` (`observe-views.ts:2087-2088`) compute `(month-1)*30 + day`. Runtime probe: goldenrod/aster "Oct 15" publishes as day 285, while the real day-of-year is 288; `apiaryBloomActive(288) === false`. The engine season (`nectar_season_start_day=60`, `end=240`) uses real day-of-year, so windows drift from the rest of the clock. `runtime-probed` + `source-verified`.

`get_apiary_quality` (`tools/registry/foundation.ts:609-663`) still omits many observation fields (see `findings-and-fixes.md`), but bloom/nectar basics are visible via the observation tool.

## How to fix

- Publish `nectarWindow: { bloomActive, cutBlackoutUntilDay: lastForageCutDay + FORAGE_CUT_NECTAR_WINDOW_DAYS, basis }` in `projectApiaryBlocks` and extend `ApiaryObservation`.
- Replace `(month-1)*30 + day` in both sites with the real month-offset table from `core/calendar.ts` (or a shared `monthDayToOrdinal` helper) so the bloom calendar agrees with the season clock.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Bloom calendar, `inBloom`, `forageIndex` observed; cut window not. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
