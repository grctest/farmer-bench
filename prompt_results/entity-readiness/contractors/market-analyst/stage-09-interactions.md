# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Advice touches the info network, cash and owner hours only.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| No field/herd/machine mutation | `get_advice` writes infoNetwork, ledger, cash, wellbeing hours only |
| Yield topic reads crop stands | `adviceTopicTruth` yield branch sums stands and acres |
| Buyer-reputation topic reads persisted standing | `reputationReport` (`:294-305`) |
| No hidden labour capacity | owner hours only (`chargeAdviceHours`) | source-verified |
| Reading advice does not mutate inventory | no inventory write in the handler | source-verified |
| Supply-shock topic reads persisted shock records | `supplyShockReadContext` (`market-rhythm.ts`) | source-verified |

## Trace

Advice read -> info network + cash + wellbeing; sale -> engine quote + bounded signal.

## Notes

- The advice is grounded in real state; it does not create or destroy physical assets.
