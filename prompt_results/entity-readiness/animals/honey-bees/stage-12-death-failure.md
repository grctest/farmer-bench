# Stage 12 - Death, disposal and disease failure

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | colony death, `disposeColony`, `sellHiveColony` | source-verified | pass |
| Reachable | Winter settlement, starvation, queenlessness, varroa, spray/drift all feed health | source-verified | pass |
| Executed | Dead colonies removed from the apiary; contracts naming removed colonies are cancelled with deposit reversal and `APIARY_CONTRACT_CANCELLED` | source-verified | pass |
| Effective | Dead hives stop counting in `effectiveHives` | source-verified | pass |
| Observable | `APIARY_WINTER_LOSS`, cancellation notice | source-verified | pass |
| Settled | Disposal and replacement cost real money | source-verified | partial |

**Verdict.** Partial: contract reconciliation on colony loss is a strong source-level guarantee; the annual loss rate outcome was not re-probed.
