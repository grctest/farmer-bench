# Stage 2 - Source table

Does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag values?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Source table | accuracy 0.55-0.9, bias 0.02-0.12, lag 1-3 days, cost 0-25,000c, owner hours 0.25-1.5 | `src/farmbench/engine/info-network.ts:54-96` |
| Lookup | `adviceSource` throws on an unknown id | `src/farmbench/engine/info-network.ts:138-146` |
| Lag consumption | subscription-adjusted lag sets the signal `dueAt` and noise multiplier | `src/farmbench/tools/registry/info-advice.ts:538-579`, `src/farmbench/engine/market-advice.ts:317-355`, `src/farmbench/engine/info-subscriptions.ts:194-208` |
| Accuracy/bias consumption | spread and bias in `adviceObservation` | `src/farmbench/engine/info-network.ts:445-484` |

## Trace

The table is not decorative: `accuracy` sets the observation spread
(`1 - accuracy`), `bias` shifts the reported value (`truth * (1 + bias)` plus
noise), and `lagDays` is passed into `makePendingAdviceRequest` so the signal
is delivered at `current + lagDays` (reduced by an active subscription) and
also inflates the noise while stale. Cost and owner hours are charged on the
paid read.

## What works

- Every published field has a consumer in the read/delivery path.
- Unknown source ids fail loudly.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
