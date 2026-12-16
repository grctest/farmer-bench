# Stage 2 - Fly pressure

## What works (source-verified)

- `isFlySeason(tMaxC)` opens at `FLY_SEASON_MIN_TEMP_C` (27 C), and `flyWindowId(yearIndex, tMaxC)` keys the season window, so the hazard is weather-driven, hot-month-only.
- `programmePenalties` charges a species welfare-band health penalty plus mortality during fly season when control is not fresh (`FLY_WINDOW_DAYS` = 90 window), with a reduced penalty for shorn sheep and a specific notice.
- Fly control is an agent action (`fly_control` in the parasite tool) that stamps `flyControlDay`/`flyControlWindowId`.
- The unmanaged branch applies the same penalties when a herd has no programme at all.

## Gaps for an agent

- The `flyWindowId` comparison is by id and `currentDay - flyControlDay < 90` - a control applied on the last day of the window is stale the next day even though the fly season may continue; there is no renewal notice (Low).
- Fly pressure is a single band per species, not scaled by rainfall or herd hygiene (Medium).
- Fly control suppression via any programme: when `herd.parasiteProgramme !== undefined` the unmanaged branch is never taken, and `programmeActive` excludes footbath-only programmes, so a herd with only a footbath record receives neither the managed fly penalty nor the unmanaged one (High - see stage 3/findings H1).

## Verdict

**Functional for managed herds**, with a suppression hole.
