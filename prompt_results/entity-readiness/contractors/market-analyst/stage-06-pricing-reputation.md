# Stage 6 - Pricing and reputation

Verdict: **Functional.** The fee is fixed by the source table, accuracy/bias shape the read, and no standing band can override a channel price.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee is 50,000c from the published source | `PUBLISHED_ADVICE_SOURCES` analyst row; `visitCostCents` from `source.costCents` | source-verified |
| Fee is not caller-adjustable | no fee argument in the schema; `costCents` is echoed as `publishedCostCents` | source-verified |
| Accuracy/bias applied through the shared observation | `adviceObservation(source.id, truth, noise, fidelity)` | source-verified |
| Subscription waiver is state-derived | `adviceSubscriptionMultiplier`; `contracts`/`subscriptionRecords` in info state | source-verified |
| Buyer-reputation guidance cannot override a channel price | `buyer_reputation` is a topic value only; `sell_spot` price comes from the engine quote |
| A failed request mints no cash | failure branches return the original state | source-verified |
| Owner hours are deducted | `chargeAdviceHours` | source-verified |

## Trace

`get_advice` -> source row -> fee/owner hours -> ledger -> staged request. Sale -> engine quote -> bounded multiplier.

## Notes

- The fee is the dominant cost; only the `price` topic can return any settlement value (capped at 1%).
