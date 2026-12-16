# Stage 5 — Vet interplay

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `call_vet`, `pregnancy_check`, `assist_birth` and `treat` share ledger and withdrawal truth with routine procedures?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock` actions `call_vet`, `pregnancy_check`, `assist_birth`, `treat` |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`; `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` |
| Engine | `src/farmbench/engine/livestock-health.ts#recordTreatment` (single treatment writer), `#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` (species mismatch, vet script for restricted products, 1.5× withdrawal on overdose) |
| Cash | Fees post from `finance.cashCents` against the freshly posted ledger so the next tick's cash/ledger invariant holds |
| Withdrawal | Routine complication treatment and vet treatment both land in the same `herd.treatments` list, so the sale gate sees the longest outstanding course |
| Persisted state | treatments, health, ledger |
| Ledger/NAV | veterinary/cash entries
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
