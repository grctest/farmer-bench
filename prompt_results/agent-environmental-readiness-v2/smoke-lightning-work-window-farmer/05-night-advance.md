# Stage 5 - Night advance

**Contract:** does the window and its alerts advance correctly each night so restrictions track the
season?

**Result:** yes for the cached flags. `advanceWorkWindowNight` runs in the Night labour pass and caches the upcoming day, rolling into the next year, with wildfire smoke held while the event is active. Alerts are recomputed on read rather than advanced. The cached day is not labeled in the tool or observation. No runtime probe was run.

## Source chain

- Call site: `src/farmbench/engine/labor-system.ts:553-556` inside the Night domain passes:
  `advanceWorkWindowNight(next, clock, seed, { activeEvents: next.events, completedTick: clock.ticks })`.
- `advanceWorkWindowNight` (`src/farmbench/engine/work-windows.ts:148-186`):
  - computes `upcoming = clock.day >= DAYS_PER_CROP_YEAR ? { yearIndex+1, day: 1 } : { yearIndex, day+1 }`
    (`work-windows.ts:159-163`);
  - regenerates flags with `workWindowForDay(seed, upcoming.yearIndex, upcoming.day)`
    (`work-windows.ts:165`);
  - while a `wildfire_smoke` event is active, holds
    `smokeIndex: Math.max(today.smokeIndex, previous.smokeIndex)` (`work-windows.ts:166-184`).
- The seam is enabled by default by `createClimateSystem` (`src/farmbench/engine/weather.ts:1307-1313`)
  and is an optional `ExtendedSystemsState` member (`work-windows.ts:66-79`); an absent seam means
  neutral reads.
- Event-open bump: `events.ts:1009-1019` raises the cached index to `WILDFIRE_SMOKE_INDEX` (80).
- Alerts: `workWindowAlerts` (`work-windows.ts:374-408`) is evaluated on each observation/read
  (`observe-views.ts:4416`), not cached.

## What works

- The day+1 advance is deliberate and documented: the clock advances before systems run, so morning reads must see the day about to be worked (`work-windows.ts:143-146`).
- The year rollover is handled (`work-windows.ts:159-163`), so day 365 caches year+1 day 1.
- Wildfire smoke is held for the event duration instead of being overwritten by the next random draw.
- An absent seam short-circuits without error (`work-windows.ts:156`).

## What is weak or missing

1. **P18-M2 - no day label.** The cached `today.day`/`today.yearIndex` are not published by the work-window tool (`registry/work-windows.ts:48-56`) or the observation weather view (`observe-views.ts:1829-1846`); only `get_labour_status` publishes them (`workforce.ts:1243-1286`).
2. **Alerts do not advance with the window.** Because alerts are computed from the cached day on read, they change abruptly at the Night boundary; there is no alert expiry, no "clears tomorrow" statement and no event source (`work-windows.ts:390-408`).
3. **Advance depends on the labour system.** If a run registers the climate system but not the labour Night pass, the seam is enabled once with the enable-day flags and never advances. Standard runs register both.
4. **Wildfire hold is a max of two draws.** While the event is active the cached index cannot fall, but it also cannot rise above the larger of the previous cache and the new draw; the 80 value comes from the event-open bump, not from this function. If a run loads state mid-event without the bump, the hold may not reflect the event.

## Fix

- Publish `windowDay`/`windowYearIndex` (P18-M2).
- Make the wildfire hold set `Math.max(today.smokeIndex, WILDFIRE_SMOKE_INDEX)` explicitly rather than comparing to the previous cache.
- Add alert expiry/source fields.

## Regression scenarios

- **Positive:** on day 365 the cached window is year+1 day 1; during a wildfire the cached index stays at 80 until the event expires.
- **Negative:** with no event and a fresh seed, the cached index equals `workWindowForDay` for the upcoming day, and an absent seam still returns neutral reads.
