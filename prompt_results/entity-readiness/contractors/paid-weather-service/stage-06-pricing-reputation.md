# Stage 6 - Pricing and reputation

Verdict: **Functional.** The fee is fixed by the source table, the multiplier chain is state-derived, and no standing band grants a free subscription.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee is 2,000c from the published row | `info-network.ts:126-134`; `advisedVisitCostCents` | source-verified |
| Fee is not caller-adjustable | no fee argument in the schema; `publishedCostCents` echoed | source-verified |
| Subscription waiver is state-derived | `advisedVisitCostCents` (`info-subscriptions.ts:176-186`) | source-verified |
| Premium subscription is 18,000c/365 days and cuts noise to 0.6 | `info-subscriptions.ts:48-60` | source-verified |
| Accuracy 0.82 / bias 0.01 shape the read | source row; `adviceObservation` | source-verified |
| Free alternatives are 0.78 / 0.55 | `info-network.ts:54-74` | source-verified |
| Multiplier chain from state | `registry/info-advice.ts:552-565` | source-verified |
| No standing band mints a free subscription | no reputation read in `advisedVisitCostCents`/`subscribe` | source-verified |

## Trace

`get_advice` -> fee (or waiver) -> subscription multiplier -> fidelity -> observation.

## Notes

- The prompt calls the 2,000c a subscription; the actual subscription is the 18,000c product (PW-02).
