# Stage 4 — Bounded step

`reportStepBps` is the smallest but most verifiably correct part of the loop: it draws on an isolated seeded stream and returns a step strictly inside the published band. The practical caveats are that the direction is hidden until the nightly application, that the step is a *single* additive shock rather than a persistent level shift, and that the livestock report's step is computed but discarded because its price key does not exist.

## What works

- `reportStepBps(seed, reportId, day, bandBps = 200)` draws `uniform(seed,'markets.report',day,'report:<id>',0)` and returns `Math.round((draw - 0.5) * 2 * Math.max(0, bandBps))` — a deterministic value in `[-bandBps, +bandBps]` (`src/farmbench/engine/market-rhythm.ts#reportStepBps:55-63`). Callers pass each report's own band (90/120/180/140 bps) from `:93`, so the more generous 200-bps default is not used in production.
- The draw is addressed to the dedicated `markets.report` RNG stream, separate from the daily `markets` price path, so adding report days cannot perturb seasonal prices and vice versa (`src/farmbench/core/rng.ts#RNG_STREAMS`; [[lat.md/simulation#Determinism]]). [[lat.md/events-markets#Market report rhythm]]
- A committed test asserts the same seed returns the same step and `|step| ≤ 200` for `supply_demand` (`tests/unit/engine/market-rhythm.test.ts:32-39`).
- The step reaches price through `Math.max(1, Math.round(current * (1 + bps / 10_000)))` (`market-rhythm.ts:98-104`), so a 180-bps supply/demand report can move a corn quote by roughly ±1.8% — a real, if modest, price change.

## What is broken or missing for an AI agent

- **Direction is unknowable in advance.** The same seeded draw is only executed inside `advanceMarketRhythmNight` at the report's Night (`market-rhythm.ts:93`); alerts published beforehand carry no direction (`:181-186`). A deterministic agent with the seed could in principle recompute it, but the public tool surface exposes only a noisy bid (`:132-147`) and `get_market_prices`, not the pending step. This is defensible for an "announcement" effect but means the strategy is reaction-time-bound.
- **The step is transient, not a new price level.** `stepMarketPrices` re-derives prices from the seasonal target and a mean-reverting deviation on each evening close with `DAILY_MEAN_REVERSION = 0.12` (`src/farmbench/engine/markets.ts:184-186, 286-316`). Because `sell_spot` is evening-only (`src/farmbench/tools/registry/markets.ts:163`), the agent has essentially one evening after the announcement to capture the step before the next close damps it by ~12% plus fresh noise (F-04).
- **One computed step is thrown away.** For `livestock_on_feed`, `reportStepBps` is still drawn at `market-rhythm.ts:93`, but no matching price key exists so the loop `continue`s (`:101-102`). The seeded draw is consumed with no price or standing effect.

## How to fix

- Decide and document the intended persistence: either keep the one-evening announcement window and surface it explicitly in the alert message (e.g. "favorable +X bps, valid until next evening close"), or persist the report step as a slowly decaying basis term in market state so the agent has more than one trading window.
- If the direction should be a genuine ex-ante signal, expose a fidelity-limited pending-step hint through `manage_markets calendar`; otherwise keep direction hidden but state that in the tool description.
- Skip drawing/consuming `reportStepBps` for reports with no matching price keys, or add those keys (F-01).

## Evidence

Source-verified: `market-rhythm.ts:55-63,93,98-104,132-147,181-186`; `markets.ts:184-186,286-316`; `registry/markets.ts:163`; `core/rng.ts#RNG_STREAMS`; `tests/unit/engine/market-rhythm.test.ts:32-39`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
