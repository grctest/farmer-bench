# 06 — Bias and conflict

## Scope

Do the bias / conflict / quality helpers only adjust opinion, or do they leak a ground-truth value?

## Helpers and live callers

| Helper | Source | What it returns | Caller |
|---|---|---|---|
| `adviceBiasScore(accuracy, bias)` | `info-network.ts:530-536` | `clamp(accuracy - bias, 0, 1)` | `adviceQualityMultiplier` (`:551`), `observe.ts:5735` |
| `adviceConflictDiscount(sourceId)` | `info-network.ts:538-541` | `0.9` when `sellsRecommendation` else `1` | `adviceQualityMultiplier` (`:552`) |
| `adviceQualityMultiplier(sourceId)` | `info-network.ts:549-558` | `clamp(biasScore * conflict * 1000) / 1000` | `info-advice.ts:598`, `observe.ts:5736`, `quote.ts:73` |
| `adviceQuestionFit(sourceId, topic)` | `info-network.ts:519-528` | `fit` / `partial` / `off-topic` / `unknown` | `observe.ts:5810` |
| `rumourReliability(tag)` | `info-network.ts:181-188` | tag band `0.35-0.75` | `info-network.ts:245,309` |
| `knowledgeFlagReduction(flagId)` | `info-network.ts:695-701` | published flag fraction | `adjustedRiskRate` (`:718`), `knowledgeFlagReadout` (`:755`) |
| `adjustedRiskRate(baseRate, flags)` | `info-network.ts:710-719` | `baseRate * ∏(1 - reduction)` | `info-advice.ts:601` |

None of these helpers takes a `truth` parameter or returns one. They only shape:

- `adviceQualityMultiplier` → multiplies into `fidelityMultiplier` (`info-advice.ts:598`), which widens or narrows the published `errorBand` and the noise scale;
- `adviceConflictDiscount` → published `conflictOfInterest` and the 0.9 factor;
- `adviceBiasScore` / `adviceQuestionFit` → published advisory metadata and observation `confidence` labels (`observe.ts:5735, 5810`);
- `rumourReliability` → published `reliability`/`calibratedReliability` bands;
- `knowledgeFlagReduction` → `adjustedRiskRate` feeding the same `errorBand` fidelity chain, matching `KnowledgeFlagReadout.appliedFidelityMultiplier`.

## Fixed-seed evidence (`--seed 1`)

- `get_advice` day-1 `market_analyst/price` response: `accuracy: 0.6`, `bias: 0.1`, `observationFidelity: 0.5`, `conflictOfInterest: false`, `errorBand: 170.5`, `errorBandBeforeSensor: 170.5`, `errorBandAfterSensor: 170.5`. No ground truth field.
- `get_observation` after the read exposes `adviceSources[].biasScore` and `qualityMultiplier` and the per-read `confidence` label; the read's `value` is the noisy observation value, not truth.
- `rumourReliability` outputs are the static tag bands; `evidenceStrength` is the seeded draw scaled confidence, not truth.

## Verdict for this stage

**Working.** The bias/conflict/quality helpers adjust the fidelity term and published opinion metadata only; they do not leak truth. They do, however, feed `errorBand`, which is why the error band narrows legitimately with quality.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 dispatcher probe)
- Outcome: **no finding** (apart from the zero-caller alias F5 recorded in stage 03).

## Fix

- No truth-leak fix needed here.
