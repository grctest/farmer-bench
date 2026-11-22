# Stage 5 — Nightly advance

This stage is the heart of the suspected seam and it **passes** for tool-driven runs: `advanceMarketRhythmNight` has one live production caller in the Night finance system, the finance system is always in the standard system set, and the function really mutates `state.market.pricesCents` once per report per year. The remaining weakness is that the caller is gated on an optional seam that engine-only runs never create, so the "off by default" concern is real outside the dispatcher.

## What works

- `advanceMarketRhythmNight` is imported and invoked by `createFinanceSystem` at `src/farmbench/engine/finance-system.ts:54,122`, after all other Night subsystems and before `settleStripTrialsNight`. The finance `run` gate ensures it executes only when `context.completedClock.phase === 'night'` (`:83-87`). [[lat.md/finance#Night settlement]]
- The finance system is unconditionally present: `standardSystemNames` lists `'finance'` (`:135`) and `createStandardSystems` always pushes `createFinanceSystem(...)` (`src/farmbench/engine/systems.ts:184-193`). `CANONICAL_SYSTEM_ORDER` places `markets` before `finance` (`src/farmbench/engine/tick.ts:18-35`), so the evening close is written first and the report step is applied on top of it.
- `runTick` advances the clock and passes the *pre-advance* phase as `completedClock` (`src/farmbench/engine/tick.ts:83-93`). At the night→morning tick, `completedClock` is `night` of day D, so the report due on day D is applied to the just-closed prices and is visible to the agent from the morning of D+1.
- Application is real and once-only: due reports are filtered by day and the `${id}@${yearIndex}` marker (`market-rhythm.ts:85-89`), bps are accumulated per crop (`:91-97`), prices are rewritten in `state.market.pricesCents` (`:98-104`), and the applied markers plus `MARKET_REPORT` notices are returned (`:105-128`). A committed test asserts price change, marker, next-year re-application, same-year idempotence, and invariant validity (`tests/unit/engine/market-rhythm.test.ts:41-75`). [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **F-05 — the live caller is gated on an optional seam.** `advanceMarketRhythmNight` starts with `if (state.extendedSystems?.marketRhythm === undefined) return state` (`market-rhythm.ts:83`). Only `createSession` supplies that seam in production (`src/farmbench/runner/dispatcher.ts:366-377`); `createRun`/`buildStartingState` do not (`src/farmbench/engine/scenario.ts:407-429`). An engine-only 365-day loop — or any future driver that bypasses the dispatcher — silently gets zero report steps and no notice. The documented "optional and off by default" seam is therefore still live at the engine layer.
- **F-01 (downstream) — one of the four applications is a no-op.** The day-210 report draws a step but `current === undefined` for `cattle`/`hog` causes `continue` (`market-rhythm.ts:100-102`), so only three reports actually move prices.
- The notice text is unconditional — `Scheduled ${report.id} moved prices` (`:125`) — even when no price key matched, so an agent reading notices cannot distinguish a real move from a no-op.

## How to fix

- Move `marketRhythm` initialisation into `createRun`/`buildStartingState` (or an always-on engine default), keeping `enableMarketRhythm` as the explicit no-op-safe tool; add a test that a 365-day engine tick loop without a dispatcher applies all crop report steps.
- Add a `movedProducts`/`skippedProducts` field to the `MARKET_REPORT` notice and tool data; suppress the "moved prices" wording when the step was discarded.
- Keep the finance-system call position fixed (it is hash-order sensitive; [[lat.md/finance-night#Night finance internals]]) and add an integration test that a `--seed 1` dispatcher year records four `appliedReports` markers and ≥3 distinct price-change events.

## Evidence

Source-verified: `finance-system.ts:54,83-87,122`; `systems.ts:119-137,184-193`; `tick.ts:18-35,83-93`; `market-rhythm.ts:83,85-128`; `dispatcher.ts:366-377`; `scenario.ts:407-429`; `tests/unit/engine/market-rhythm.test.ts:41-75`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
