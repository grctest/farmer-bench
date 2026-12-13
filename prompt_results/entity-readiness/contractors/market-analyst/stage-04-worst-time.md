# Stage 4 - Worst time to engage and lag consequences

Verdict: **Functional.** A late or stale purchase cannot be backdated and cannot mint a guaranteed profit.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| One-day lag means the signal arrives after the request | `makePendingAdviceRequest` due date | source-verified |
| Signal expires after three days | `ADVICE_SIGNAL_FRESHNESS_DAYS`; `adviceSignalFresh:217-229` | source-verified |
| Sale multiplier is bounded to ±1% | `adviceBoundedMultiplier:546-563` | source-verified |
| A poor draw is noisy | `adviceObservation` with `fidelity` and error band | source-verified |
| Low accuracy does not guarantee profit | bounded multiplier + noisy observation | source-verified |
| No backdating of the request | clock-derived request date | source-verified |
| A wrong or stale ref changes nothing | `UNKNOWN_ID`/`STALE_ADVICE` return before pricing (`markets-tool-sell-spot.ts:154-190`) | source-verified |

## Trace

Request -> fee -> wait -> delivered signal -> sale ref -> bounded multiplier or refusal.

## Notes

- The worst case is paying 50,000c just before the information expires or the market moves; the engine caps the upside but does not refund.
