# Stage 4 — Downstream reads (Partially functional)

Procedure records feed welfare and an observation multiplier, but no sale outlet consumes the multiplier.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Effective | Partial | source-verified | `husbandryProcedureScore` → `herdWelfare` (`livestock-welfare.ts:190`) and `procedureSaleMultiplier` (`:230`) |
| Settled | Fail | source-verified | `procedureSaleMultiplier` sole consumer `observe.ts:492`; absent from `livestockSaleGate` and processing pricing |
| Observable | Pass | source-verified | `observe.ts:486,492` publishes the multiplier |

## Trace

`livestock-welfare.ts` imports `husbandryProcedureScore` (`:15`) and uses it in `herdWelfare` and `procedureSaleMultiplier`. `observe.ts` imports both (`:54`) and publishes `procedureSaleMultiplier` in a cull/sales slice. Repo-wide search finds no other consumer of the multiplier; `engine/livestock-sale-gate.ts` and `engine/livestock-processing.ts` do not import it.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Score feeds welfare | source-verified | `livestock-welfare.ts:15,190` |
| Score feeds sale multiplier | source-verified | `livestock-welfare.ts:226,230` |
| Multiplier only observed, never settled | source-verified | `observe.ts:54,486,492` only |

Finding RP-01 (high). No runtime probe.
