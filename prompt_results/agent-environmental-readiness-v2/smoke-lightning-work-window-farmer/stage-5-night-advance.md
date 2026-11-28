# Stage 5 — Night advance: does the window advance correctly each night?

Purpose: confirm cached flags track the season and roll into the next year. **Verdict: correct.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:55 states that Night caching stores the *upcoming* day (day+1, rolling into the next year) because the clock advances before systems run. `lat.md/cli-and-operations.md#Command surface`:9 covers the night-advance entry point.

## Source verification

- `work-windows.ts:104-119` `advanceWorkWindowNight` reads `clock.day`/`clock.yearIndex`, computes `{ yearIndex+1, day:1 }` at day 365, and recaches `workWindowForDay(seed, upcoming.yearIndex, upcoming.day)` `[source-verified]`.
- `work-windows.ts:83-97` `enableWorkWindows` seeds the first cached day from the session seed; `engine/weather.ts:1081` calls it on the seeded climate tick unless `workWindows: false` `[source-verified]`.
- `work-windows.ts:87` keeps an existing seam idempotent, so advance is not overwritten mid-day `[source-verified]`.

## What works

The morning read sees the day about to be worked, not the day just closed; year rollover is handled; the seam is default-enabled with the run seed and can be disabled by option. No finding at this stage.

## What is broken or missing for an AI agent

None source-verified. The only adjacent caveat is **H2**: the cached `restartDelayHours` advances with the day but has no timer consumer (see stage 4 and `findings-and-fixes.md`).

## How to fix

No fix required for the nightly cache. If restart timing is to become real, add the `resumeAfter` consumer described in `findings-and-fixes.md` H2.

## Evidence

All statements `[source-verified]` from the cited symbols. No `[runtime-probed]` evidence.
