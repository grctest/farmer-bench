# Stage 5 — Night advance

**Question:** does the window and its alerts advance correctly each night so restrictions track the season?

## Source-verified mechanics

- `advanceWorkWindowNight(state, clock, seed)` (`src/farmbench/engine/work-windows.ts:104-119`) is a no-op when the seam is absent; otherwise it caches the **upcoming** day: `day+1`, or `{yearIndex+1, day: 1}` when `clock.day >= DAYS_PER_CROP_YEAR` (365). It calls `workWindowForDay(seed, upcoming.yearIndex, upcoming.day)` and writes `extendedSystems.workWindow.today`.
- The "upcoming day" rule matches the engine contract that `runTick` advances the clock before systems run (`lat.md/architecture#Run lifecycle`, `src/farmbench/engine/tick.ts#runTick`); morning reads therefore see the day about to be worked.
- Wiring: `createClimateSystem` (`src/farmbench/engine/weather.ts:1065-1101`) default-enables the seam; the nightly refresh is called from `src/farmbench/engine/labor-system.ts:697` (`next = advanceWorkWindowNight(next, clock, seed)`), i.e. the labor/night system, not the climate system. This split is **source-verified** and not stated in `lat.md/weather#Work windows`.
- Wildfire smoke raises the cached index in place at Night (`src/farmbench/engine/events.ts:476-487`), so alerts recomputed the next morning reflect `smokeIndex = 80`.
- `workWindowAlerts` is derived from the cached `today` on every observation (`work-windows.ts:221-256`, `observe-views.ts:2893`), so alerts follow the refreshed day.

## Gaps / broken

- Prompt-cited `advanceWorkWindowNight` signature requires the caller to pass the seed explicitly; if a caller passes a different seed from `enableWorkWindows`, the cached day and the initially enabled day come from different streams. Engine callers use `systemSeed(context)` (`system-seed.ts:3-5`), so the canonical path is consistent.
- No dedicated work-window tick-system name appears in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26`); the refresh lives inside the climate/weather system rather than a separately assertable slot.

**Verdict:** works — upcoming-day caching is correct and rolls the year. **Runtime-probed: none.**
