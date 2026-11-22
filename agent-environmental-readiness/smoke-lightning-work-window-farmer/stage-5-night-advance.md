# Stage 5 — Night advance

The nightly cache pass is the one part of this tech tree that is unambiguously wired into the running simulation for every farm shape. It does mutate real state — but it stamps the *just-finished* day onto a seam that the next morning reads as *today*, and it switches RNG seed between enabling and advancing. Restrictions therefore do not track the season correctly.

## What works

- `advanceWorkWindowNight(state, clock, seed)` is a genuine state mutation: for an opted-in farm it recomputes `workWindowForDay(seed, clock.yearIndex, clock.day)` and returns a new state with `extendedSystems.workWindow.today` replaced (`src/farmbench/engine/work-windows.ts:87-98`). It is a no-op only when the seam is absent.
- The night pass is registered in the canonical nightly domain sequence: `runNightDomainPasses` calls it at `src/farmbench/engine/labor-system.ts:553`, and that helper runs on **both** branches — owner-only farms (`:598`) and farms with hired labour (`:943`). This reflects [[lat.md/machinery-labor#Machinery, labor, and stores#Labor]].
- `createLaborSystem` detects Night from `context.completedClock.phase === 'night'` and threads the run seed into the pass (`:566-569`), so flag generation uses the actual `--seed` after the first advance.
- Because `workWindowAlerts` reads the cached seam (`engine/work-windows.ts:147-155`), alerts do advance along with the cache whenever the seam exists; the `work-windows.test.ts:47-58` test verifies the night pass changes state, the cached day matches the clock passed in, and `buildObservation` still succeeds. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **Off-by-one day.** `runTick` advances the clock *before* running systems (`src/farmbench/engine/tick.ts:85,89`: `completedClock: state.clock`, then `clock: advancePhase(state.clock)`), and `createLaborSystem` deliberately uses `context.completedClock` (`labor-system.ts:567`). At the Night tick the completed clock is day *N*, night; the live state clock is day *N+1*, morning. `advanceWorkWindowNight` therefore writes flags for day *N* (`:93`), and the morning of *N+1* reads them as `today` (`:105`). Every smoke/lightning verdict and alert is one day stale. The test at `tests/unit/engine/work-windows.test.ts:48-53` passes `state.clock` directly and asserts `today.day === state.clock.day`, encoding the lag as expected behaviour rather than catching it.
- **Seed discontinuity.** `enableWorkWindows` hard-codes `'farmbench'` (`engine/work-windows.ts:77`), but the first night advance uses the run seed (`:93`, `labor-system.ts:568-569`). With `--seed 1`, the day the agent opts in shows flags from the wrong seed, then silently flips to seed-1 flags after Night — the same calendar day can be open then closed.
- **Year index is not an RNG coordinate.** `clock.yearIndex` is passed into `workWindowForDay` but ignored by the draw (`:45-58`), so a `--years 2` run replays day-for-day identical smoke and lightning in year two. [[lat.md/core-primitives#Calendar]]
- **No audit of the seam.** `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#assertStateInvariants`) has no work-window validator; a stale or internally inconsistent `WorkWindowDay` is not rejected. [[lat.md/invariants#Invariant hub]]
- **Nothing consumes the advance for work.** Even a perfectly-timed cache would only feed the read tool and alerts (stages 1–4); no scheduler or work-order path is triggered by a newly-closed window.

## How to fix

- Pass the *completed* day plus one, or use the live state clock, when caching: e.g. in `runNightDomainPasses` call `advanceWorkWindowNight(next, { ...clock, day: clock.day + 1 }, seed)` (with a calendar-safe increment from `src/farmbench/core/calendar.ts`), or change `createLaborSystem` to use `state.clock` for this pass only. Update `tests/unit/engine/work-windows.test.ts:48-53` to assert the cached day equals the next morning's day.
- Thread the run seed into `enableWorkWindows` (change the `tools/registry/work-windows.ts:34` call to pass a seed from state/context, matching `advanceWorkWindowNight`), and remove the `'farmbench'` literal at `engine/work-windows.ts:77`.
- Include `yearIndex` in the `uniform`/`bernoulli` phase coordinate (reuse `rngPhaseCoordinate` from `src/farmbench/core/rng.ts`).
- Add a bounded work-window validator to `assertStateInvariants` (`engine/state/invariants.ts`) checking `smokeIndex` 0–100, non-negative `restartDelayHours` and day/year agreement, and add a seeded 5-day test that alerts change on the correct mornings.

## Evidence

Source-verified: `engine/work-windows.ts:45-65,77,87-98,105,141-172`; `engine/labor-system.ts:67,536-557,566-569,598,943`; `engine/tick.ts:78-89`; `engine/state/invariants.ts#assertStateInvariants`; `tests/unit/engine/work-windows.test.ts:47-58`. Runtime multi-day probe unavailable (environment EIO), see folder README.
