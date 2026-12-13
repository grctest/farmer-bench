# Stage 4 - Worst time to engage and freshness consequences

Verdict: **Functional.** A stale forecast cannot be relabelled fresh, and paid advice never clears an actual weather block.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Freshness is enforced on reads and signals | `activeAdviceReads`; `adviceSignalFresh` (`market-advice.ts:217-229`) | source-verified |
| A stale report is refused | `STALE_ADVICE` | source-verified |
| Actual weather state still gates the order | `workWindowGateForOrder` (`registry-work-orders.ts:650-675`) | source-verified |
| Paid advice can only add a block, not remove one | frost/storm branches return refusals before the window gate | source-verified |
| No backdating of the read | clock-derived | source-verified |
| A low-fidelity read is noisier | `fidelityMultiplier` and staleness multiplier (`info-advice.ts:552-590`) | source-verified |

## Trace

Read -> expiry; order -> advice gates -> actual window gate -> refusal or proceed.

## Notes

- Buying before a multi-day gap wastes the 2,000c fee; the read simply expires.
