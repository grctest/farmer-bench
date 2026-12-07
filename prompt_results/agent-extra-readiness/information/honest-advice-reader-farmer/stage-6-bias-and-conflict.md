# Stage 6 — Bias and conflict

Do the bias/conflict/quality helpers only adjust opinion, or do they leak a ground-truth value?

## Evidence matrix

| Helper | Live caller | Leaks truth? | Evidence |
| --- | --- | --- | --- |
| `adviceBiasScore` | `adviceQualityMultiplier` | No | `info-network.ts:473-478`, `:492-500` |
| `adviceConflictDiscount` | `adviceQualityMultiplier` | No | `info-network.ts:481-484` |
| `adviceQualityMultiplier` | `info-advice.ts:564` and `src/farmbench/engine/quote.ts:72` | No | folds accuracy/bias/conflict into fidelity 0.15..1 |
| `adjustedRiskRate` | `info-advice.ts:565` | No | reduces fidelity from held knowledge flags; no truth |

## Trace

- Tool/schema: helpers take only published source metadata (`accuracy`, `bias`, `sellsRecommendation`).
- Handler: `fidelityMultiplier = sensor * subscription * quality * adjustedRiskRate(1, flags)` (`info-advice.ts:558-567`).
- Engine mutation: none.
- Observation/alert: published `accuracy`, `bias`, `conflictOfInterest` come straight from the catalog (`info-advice.ts:765-767`).
- Evidence class: source-verified.

Verdict: Stage functional. These helpers adjust the fidelity/opinion only; none reveals a ground-truth value.
