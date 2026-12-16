# Stage 4 — Downstream reads

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do procedure records and scores feed welfare, health, sale gates or observations, and which helpers are live?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore` (line 184), `src/farmbench/engine/livestock-welfare.ts#welfareIndex` and `#procedureSaleMultiplier` (`0.97 + score*0.06`), `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` |
| Live consumers | `src/farmbench/tools/livestock/registry-livestock.ts` lines 2605 and 2785 apply `procedureAdjustedSaleCents(..., procedureSaleMultiplier(herd.procedures, day))`; `src/farmbench/engine/observe.ts:565` publishes `procedureSaleMultiplier` in the welfare read |
| Welfare | `welfareIndex` includes the procedure component; `WELFARE_MINIMUM_STANDARD` (50) gates processor acceptance (`src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`) |
| Sale gate | `livestockSaleGate` (withdrawal/quarantine) plus procedure-adjusted price |
| Observation | welfare band, procedure multiplier |
| Ledger/NAV | sale proceeds differ by the multiplier
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (a clean history raises realized price; complications lower the score); Observable pass; Settled pass; Repeatable pass.

## Distinction
`husbandryProcedureScore` and `procedureSaleMultiplier` are live consumers; `followUpDueDay` is a written field with no consumer (stage 6).
