# Stage 7 - Service quality and gates

Verdict: **Partially functional.** The accuracy/bias draw is applied and a poor roll degrades quality, but only the price topic reaches a decision.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Noise scales with fidelity and staleness | `registry/info-advice.ts:552-590` (`stalenessMultiplier = 1 + lagDays*0.15`) | source-verified |
| Error band is published | `adviceObservation(...).errorBand` | source-verified |
| Price-spike truth is the live market price | `adviceTopicTruth` `price` branch (`marketPrice`) | source-verified |
| Supply-shock truth is grounded in the shock read context | `:281-292` |
| Basis/HTA/options truths are grounded in published fee bands | `:255-280` |
| Only price changes a sale | `adviceSalePriceMultiplier` (MA-01) | source-verified |
| Basis/HTA rails are documented but unwired | tool description (`info-advice.ts:266-272`); no caller | source-verified |
| Poor roll does not return a perfect forecast | noisy observation + bounded multiplier | source-verified |

## Trace

Source fidelity -> noise -> observation -> delivered signal -> sale basis (price only).

## Notes

- MA-01 and MA-02 cover the dead topics and the overstated description.
