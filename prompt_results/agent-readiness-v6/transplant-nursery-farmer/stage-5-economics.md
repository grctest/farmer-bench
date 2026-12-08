# Stage 5 - Economics

Reconcile plug cost, labour and lost-batch risk against the established crop's sale over two cycles under schema parity.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | Costs: `TRANSPLANT_CROPS[*].costPerCellCents` (`transplants.ts:18-67`). Revenue: normal crop sale path after settlement. |
| Reachable | pass | Raising requires cash >= cells*cost (`transplants.ts:286-289`). |
| Executed | pass | Cost is posted to the ledger at raise (`transplants.ts:313-321`). |
| Effective | partial | Establishment bonus is consumed at settlement (`crop-completion.ts:996-1000`; zone path `crop-zone-commit.ts:280-288`). See F102-N1: a persisted `establishmentBonusPct = 0` masks `transplantBonusPct` because of the `??` chain. |
| Observable | pass | `costCents` and `establishmentBonusPct` reported to the agent. |
| Settled | pass | Cash balance is recomputed from the ledger, not decremented ad hoc (`transplants.ts:331`). |
| Repeatable | partial | Second-cycle bonus loss (F102-N1) undercuts repeatability/economics; the zone path also under-applies the bonus 100x (NEW-01). |

## Full trace

- Public tool / action: `raise_transplants` cost; `plant_transplants` bonus; sale via crop marketing.
- Handler: `crop-animal-expansion.ts:854` / `:905`.
- Engine mutation: `raiseTransplants` ledger post (`transplants.ts:313`); `establishmentBonusPct` combine (`yield.ts:499-514`).
- Scheduler / Night caller: none for economics.
- Persisted state / invariants: `field.transplantBonusPct` (0..0.05), `field.establishmentBonusPct` (consumed to 0 at harvest, `crop-completion.ts:1233`).
- Observation / alert: population-bonus readout (`observe-views.ts:578-589`).
- Ledger / NAV: seed expense at raise; harvest posts crop revenue through the ordinary settlement; no separate transplant asset on NAV.
- Source symbol: `src/farmbench/engine/yield.ts#establishmentBonusPct`, `src/farmbench/engine/crop-completion.ts` (line 999).
- Evidence class: source-verified.

## Economic result

Not verified by a run. Source arithmetic: per-cell cost 8-15 cents and a bonus ceiling of 1.5-2.5% on seed quality. The margin is thin and the second-cycle defect can erase the bonus entirely, so profitability is unproven.
