# Stage 2 - Window computation

## What works (source-verified)

- `src/farmbench/engine/work-windows.ts#workWindowForDay(seed, yearIndex, day)`
  is a pure seeded computation on the isolated `weather.ops` stream
  (`work-windows.ts:94-121`). The coordinate is
  `rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))`, so the same
  seed/year/day is stable and year-to-year draws differ.
- Smoke and lightning are independent draws: smoke uses `weather.ops`, while
  `bernoulli` internally addresses `weather.ops/bernoulli`
  (`src/farmbench/core/rng.ts:309-325`), so the shared coordinate and index do
  not correlate the two flags.
- `assessWorkWindow` consolidates one verdict per day: spray, harvest and
  outdoor each carry `status` (open/marginal/closed), `reasons`, a canonical
  `code` (`LIGHTNING_WINDOW`, `TRAFFICABILITY`, `SMOKE_RESTRICTED`, `OK`) and an
  `enablingTool` (`manage_work_windows`, or `install_tile` for trafficability)
  (`work-windows.ts:189-297`).
- A `wildfire_smoke` event raises the index to 80 via `isEventActive` when the
  caller supplies events and a tick (`work-windows.ts:203-212`), and the event
  system also bumps the cached index at trigger (`src/farmbench/engine/events.ts:1003-1018`).

## Gaps for an agent

- **The smoke index is a uniform random draw, not a smoke model** (P18-M1,
  Medium). `work-windows.ts:105` has no relationship to weather, wind, fire
  events (unless one is active) or season: 45 % of days are closed at
  `SMOKE_RESTRICT_INDEX = 55` before lightning is counted. Closures are random
  rather than environmentally driven, so there is nothing to learn.
- **Lightning is one Bernoulli per day** (old M3, Medium): no convective cell,
  precipitation or distance input, and a single draw closes all three windows
  for the whole day.
- The marginal threshold (35) is an inline literal duplicated at
  `work-windows.ts:217-220`, with no exported constant.

## Fix

Derive smoke from drought regime, wind, fire events and season with a bounded
seeded residual; tie lightning to the day's convective cell intensity and
precipitation; export the marginal threshold.
