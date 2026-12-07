# Stage 2 - Source table

Does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag values?

**Verdict: Fully functional.** Values are real and explicit, though provisional.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Table | 8 sources, each with accuracy/bias/cost/lag/hours/conflict | `src/farmbench/engine/info-network.ts:54-135` |
| Ranges | accuracy 0.55-0.9, bias 0.01-0.2, lag 0-3 days | `info-network.ts:54-135` |
| Lookup | `adviceSource` throws on unknown id | `info-network.ts:138-146` |
| Bias score | `clamp(accuracy - bias, 0, 1)` | `info-network.ts:473-478` |
| Conflict discount | 0.9 for input-selling sources | `info-network.ts:481-484` |
| Quality multiplier | `clamp(biasScore * conflict, 0.15, 1)` | `info-network.ts:492-500` |
| Callers | read staging, observation, tool listing | `src/farmbench/engine/market-advice.ts:344`, `info-advice.ts:361`, `src/farmbench/engine/observe.ts:164` |

## Trace

Each source row is a concrete record. `adviceQualityMultiplier` folds accuracy,
bias and conflict into the fidelity multiplier used to narrow the published error
band. The market analyst (accuracy 0.6) and the crop consultant (0.86, conflicted)
behave differently because of these values.

## What works

- Real per-source values drive the error-band scale and conflict discount.
- Higher accuracy narrows the band; conflict widens relative to a clean source.

## What is broken

- Values are labelled provisional and unverified; there is no calibration artifact
  backing them (see AR-5).

## Fix

Bind these rows to a calibration report or mark them `provisional` in the tool payload.

## Evidence class

source-verified.
