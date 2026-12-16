# Stage 1 — Orientation

Question: do `buildObservation` and the info reads surface available subscriptions and their enabling subscribe tool?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` publishes `availableSubscriptions` from `SUBSCRIPTION_CATALOG` with id, cost, noise multiplier, duration, covered source ids and `enablingTool: 'subscribe'` (info view, lines ~4130–4180, source-verified).
- It also publishes the active subscription ids, their combined `noiseMultiplier` and `coveredSourceIds`, and the expired-subscription renewal pointer (`inactiveOfferId`, `enablingTool: 'subscribe'`) in `get_advice` (source-verified `info-advice.ts` lines ~408–431).
- `get_subscriptions` (`src/farmbench/tools/registry/info-economy.ts` order 80.5) lists active records, coverage, the combined catalog multiplier and per-source fidelity multipliers.

## What is broken or missing

- The observation's `noiseMultiplier` is the product over every active subscription with no kind filter (`subscriptionNoiseMultiplier(records, current)`), while an actual advice read applies `adviceSubscriptionMultiplier`, which only counts subscriptions covering that source. The headline overstates the fidelity an agent gets on any single read (see F3).

## Evidence

- Source-verified: `observe.ts` line 4137; `info-subscriptions.ts` lines 162–173 and 256–296.
