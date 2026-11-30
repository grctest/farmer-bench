# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward obeying stops and punish breaches?

## Design intent

`lat.md/validity.md` defines priced counterfactual evidence; `lat.md/compliance-trade.md` defines the breach cost.

## What works (source-verified + committed-artifact)

- Inside a run, a breach produces a cash penalty and complaint (stage 3), so obeying stops has a real in-season consequence. `runner/lifecycle-drivers-environmental.ts:990-995` publishes a `cropLens('weather-spray-stop-breaches-farmer', 'growing crops yield', 160, 70, ['label-kept','breached'])`.

## What is broken / missing for an AI agent

- **Low finding:** the lens prices yield only. The `priceSprayStopBreach` cash path and the drift-complaint path are absent from the published careful/control delta, so the evidence does not show the penalty the agent actually pays.

## How to fix

Add a NAV/cash lens for stop obedience vs breach (and optionally a drift-complaint lens), keeping the yield lens as secondary evidence.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Profit case partly proven; counterfactual prices yield only (Low). Open lens-level caveats: Low Counterfactual prices yield only (see findings-and-fixes.md).
