# Stage 4 — Downstream reads (partially functional)

Procedure records now feed the welfare index and an observation multiplier; the prior audit's "no live consumer" claim is stale. The multiplier is not consumed by any sale outlet.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_welfare_report`, `get_observation` |
| Reachable | Pass | source-verified | read-only tools available in all phases |
| Executed | Pass | source-verified | `herdWelfare` `src/farmbench/engine/livestock-welfare.ts:190` |
| Effective | Partial | source-verified | welfare index includes `procedurePoints`; sale gate `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` has **no** procedure term |
| Observable | Pass | source-verified | `observe.ts:482` publishes `procedureSaleMultiplier` |
| Settled | Pass | source-verified | welfare and premium read persisted `herd.procedures` |
| Repeatable | Pass | source-verified | pure derivation over records |

## Trace

`husbandryProcedureScore(records, day)` = clamp(`0.5 + clean*0.05 - complications*0.12`, 0..1) over records with `day - record.day <= 365` (`routine-husbandry.ts:174`). `herdWelfare` adds `round((score-0.5)*6)` points to the 0..100 welfare index. `procedureSaleMultiplier(records,day) = 0.97 + score*0.06` (`livestock-welfare.ts:226`) is imported only by `observe.ts:48` and emitted at :482. Repo-wide search found no other consumer, including none in `livestock-sale-gate.ts`, `livestock-processing.ts` or the sale handler.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Procedure score feeds welfare | source-verified | `livestock-welfare.ts:15,190,226` |
| Buyer multiplier published but dead | source-verified | `observe.ts:48,482`; absent from sale paths |
| Vet treatment shared with withdrawal | source-verified | `routine-husbandry.ts:255` → `recordTreatment` |

Finding: RP-01. No runtime probe.
