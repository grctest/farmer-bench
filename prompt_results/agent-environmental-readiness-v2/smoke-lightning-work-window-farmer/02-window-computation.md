# Stage 2 - Window computation

**Contract:** is the work window a real consolidated verdict per day from weather flags rather than
a static label?

**Result:** yes. Two seeded flags are derived per day and combined with field trafficability into
three separate operation assessments with canonical codes. No runtime probe was run.

## Source chain

- `workWindowForDay` (`src/farmbench/engine/work-windows.ts:94-125`):
  - `coordinate = rngPhaseCoordinate(yearIndex, 'work-window', 'day', String(day))`
    (`work-windows.ts:99-104`);
  - `smoke = uniform(seed, 'weather.ops', day, coordinate, 0)` (`work-windows.ts:105`);
  - `lightning = bernoulli(LIGHTNING_BASE_PROBABILITY * (summer ? 2 : 0.4), seed, 'weather.ops',
    day, coordinate, 0)` (`work-windows.ts:106-113`);
  - returns `{ yearIndex, day, smokeIndex: round(smoke*100), lightningWindow, restartDelayHours:
    lightning ? 2 : 0 }` (`work-windows.ts:114-124`).
- `LIGHTNING_BASE_PROBABILITY = 0.06` (`work-windows.ts:16`), `SMOKE_RESTRICT_INDEX = 55`
  (`work-windows.ts:12`).
- `assessWorkWindow` (`work-windows.ts:189-303`): reads the cached `today` (`:203`), resolves
  options (`:204-216`), raises event smoke to 80 when a `wildfire_smoke` event is active and a
  completed tick is supplied (`:216-227`), derives `smokeStatus` closed/marginal/open at 55/35
  (`:228-233`), then builds spray (`:234-259`), harvest (`:260-280`) and outdoor (`:281-301`)
  assessments with codes `LIGHTNING_WINDOW` > `TRAFFICABILITY` > `SMOKE_RESTRICTED` > `OK`.
- `workWindowGate` (`work-windows.ts:304-330`) returns `code`, `enablingTool`, cached `day` and
  `restartDelayHours`; `workWindowGateForOrder` (`work-windows.ts:340-352`) maps an operation
  through `workWindowOperationForOrder` (`work-windows.ts:331-338`).

## What works

- The verdict is derived, not static: it changes with the seeded day flags and with field
  trafficability, and it is recomputed on every read.
- Smoke and lightning come from different RNG domains: smoke uses the `weather.ops` stream, while
  `bernoulli` internally uses `weather.ops/bernoulli` (`src/farmbench/core/rng.ts:307-322`), so the
  two flags are independent draws rather than correlated by a shared uniform.
- Spray, harvest and outdoor are assessed separately with distinct reason lists; harvest does not
  reuse the spray verdict.
- An absent seam returns neutral reads (`smokeIndex` 0, no lightning) instead of crashing
  (`work-windows.ts:203`, `:402-404`).

## What is weak or missing

1. **P18-M1 - the smoke draw is uniform.** `smokeIndex` is a flat 0-100 draw, so ~45% of days are
   closed (>= 55) and another ~20% are marginal (35-54). Smoke restrictions dominate the calendar,
   the lightning driver (12% in summer, 2.4% otherwise) is comparatively rare, and the wildfire bump
   to 80 is hard to distinguish from an ordinary smoky day. This is a calibration choice, not a
   wiring failure.
2. **Marginal is advisory only.** At smoke 35-54 the status is `marginal` but the code is `OK`
   (`work-windows.ts:228-233`, `:244-252`), and every gate checks `code !== 'OK'`, so marginal days
   pass without a signal beyond the status field.
3. **Lightning is a boolean, not a probability.** The agent sees `lightningWindow` only after the
   Night cache; the tool read does not publish the underlying probability, and `restartDelayHours`
   is a fixed 2 h with no variation by intensity.
4. **Event smoke needs a completed tick.** `assessWorkWindow(...{activeEvents})` without
   `completedTick` silently ignores the wildfire bump (`work-windows.ts:216-227`); callers in
   `observe-views.ts` pass no events at all.
5. The tool read does not publish `smokeIndex`/`lightningWindow` (see `01-orientation.md`,
   P18-M2).

## Fix

- P18-M1: map the draw through a skewed profile, e.g. `smokeIndex = round(100 * u ** 3)` or a
  seasonal AQI distribution, keeping the same 55/35 thresholds and RNG stream, so restricted days
  are a minority and events stand out.
- Publish the smoke index, lightning flag and restart delay in the tool read; add a marginal
  advisory alert.

## Regression scenarios

- **Positive:** for a fixed seed year the share of smoke-closed days is a documented small
  minority, and a `wildfire_smoke` event still raises the index to 80 and closes the window.
- **Negative:** thresholds, codes and the day+1 caching are unchanged; a lightning day still closes
  spray, harvest and outdoor.
