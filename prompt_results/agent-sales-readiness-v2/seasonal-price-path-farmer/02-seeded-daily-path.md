# Stage 2 — Seeded daily path: is `stepMarketPrices` deterministic and mean-reverting?

## What the docs promise

`lat.md/events-markets.md#Markets and prices`: closing happens only on the
evening phase and is idempotent within a day via `lastClose`; mean-reverting log
deviations are driven by a common market shock, a per-crop shock and a seasonal
target. `lat.md/simulation.md#Determinism`: draws are addressed by seed, stream,
day, phase and index, and changing one domain never perturbs another.

## What the code does

`src/farmbench/engine/markets.ts#stepMarketPrices`:

- returns the input state unless `phase === 'evening'`;
- returns the input state when `lastClose` already equals `(yearIndex, day)`;
- draws a common shock on `('markets', day, rngPhaseCoordinate(yearIndex,
  'evening', 'market', 'crop-index'))` and a per-crop shock on the same stream
  with entity `('crop', crop)`;
- applies `deviation = 0.88 * priorDeviation + commonShock + cropShock` and
  prices `target * exp(deviation - stationaryVariance/2)` with
  `target = basePriceCents * seasonalMarketFactor(crop, day)`;
- writes both `pricesCents` and `basePricesCents`, plus `lastClose`.

The constants are `DAILY_MEAN_REVERSION = 0.12`, `COMMON_DAILY_VOLATILITY =
0.006`, `CROP_DAILY_VOLATILITY = 0.012` (private, `markets.ts:476-480`).
Live-caller chain: `systems.ts#createStandardSystems` → `createMarketSystem` →
`stepMarketPrices`; `facade.ts#endPhase` → `tick.ts#runTick` runs it every
phase, and the evening tick is the only one that steps.

## Probe result (`--seed 1`, corn base 460)

`probes/probe-market-path.ts`:

```
deterministic: true
idempotentSameDay: true
nonEveningReturnsSameState: true
deviation.stdPct: 2.897
deviation.stationaryStdPct: 2.825
deviation.lag1Autocorrelation: 0.8836
```

The measured lag-1 autocorrelation matches the published `1 - 0.12 = 0.88`,
and the measured dispersion matches the AR(1) stationary variance
`(0.006² + 0.012²) / (1 - 0.88²)`. Two independent 365-day runs are identical,
and a non-evening call returns the same object.

## Verdict

**Pass.** The path is deterministic, day-idempotent, evening-only and
mean-reverting under a fixed seed. The only defect is provenance, not
mechanics: the constants that set the amplitude are private literals with no
register or readout (see [04](04-price-profile-state.md) and finding F3).

## Note

`marketing-plan.ts#marketClosesForDay` is a second, non-live caller shape: it
replays `stepMarketPrices` from a bare `createMarketState()` (no catalog base
prices, no report steps, no spikes). It is reachable only with
`allowReplayFallback = true`, and no caller passes that flag, so the branch is
dead today. If it is ever enabled it will disagree with the run's actual
closes; keep it false or feed it the run's opening profile.
