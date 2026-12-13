# Stage 7 - Settlement check

Verdict: **works**. Settlement and notices consume the published observation,
never hidden truth.

## What the stage promises

Comparing advice against realized state at settlement must not disclose hidden
truth indirectly through a notice, alert or memo.

## What the code does

- Delayed resolution: `src/farmbench/engine/market-advice.ts#advanceAdviceNight`
  (358-485) is called from the nightly finance pipeline
  (`src/farmbench/engine/finance-system.ts:197`). It rebuilds the observation
  from truth + captured noise + fidelity (384-389) and stores a `PriceSignal`
  with only the observation, dates, cap, accuracy and standing effect
  (390-421). Delivered signals are bounded to 24
  (`MAX_DELIVERED_ADVICE_SIGNALS`, 58, 442-449).
- Sale gate: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697` applies
  `adviceSalePriceMultiplier` (market-advice.ts:526-536), which is capped by
  `ADVICE_SALE_PRICE_CAP_BPS` = 100 (68) and only applies to `topic === 'price'`.
  The memo (`adviceSaleMemo`, 514-516) prints the observation value and band,
  never truth.
- Contract rails: `adviceBasisLockDecision` (`src/farmbench/tools/registry/markets.ts:540`)
  and `adviceHtaDecision` (`src/farmbench/engine/marketing-contracts.ts:775`)
  resolve the same persisted signals; a caller-supplied price never enters
  (590-669).
- Alerts: `src/farmbench/engine/info-state.ts#adviceAlerts` (268-292) publishes
  only read id, source, topic, expiry and days-to-expiry, with
  `enablingTool: 'get_advice'`.
- Exposed signal view: `src/farmbench/engine/observe-views.ts:1539` uses
  `adviceSignalView` (market-advice.ts:697-744), which returns the observation,
  dates, cap and standing effect - no truth.

## What works

- A stale or unknown `signalRef` fails with `STALE_ADVICE`/`UNKNOWN_ID`
  (market-advice.ts:488-511); freshness uses `infoNotExpired`.
- No notice or alert carries a truth value; the only realized-outcome field in
  the observation projection (`outcomeToDate`) comes from the agent's own
  resolved forecasts (`src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes`,
  3181-3212), not from advice truth.
- The cap is server-owned (`capBps`, market-advice.ts:412, 737-740); a caller
  cannot widen it.

## Notes

- Runtime: **not re-probed**.
