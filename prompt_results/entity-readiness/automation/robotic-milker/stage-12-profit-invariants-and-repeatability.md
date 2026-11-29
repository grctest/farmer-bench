# Stage 12 — Profit, invariants and repeatability (robotic milker, rerun3)

Verified current: capital, service, power and residual labour post through ledger/NAV; a second season preserves condition, service due and rule binding; guard paths fail safely. Verdict: partially functional because RM-02…RM-05 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#automationCapitalCents` | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat season | asset condition/rule persisted | source-verified | pass |
| Guard paths | all purchase/rule/power/condition failures fail safely | source-verified | pass with RM-03 |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** capital/service/labour posted once; actual milk value comes from the gated collect path, not the stamp.
- **Durability:** asset records survive tick/phase/year; invariants hold.
- **Technical vs economic:** stamp source-verified; no runtime profitability claim.

## Findings / now-fixed

- Carries RM-02…RM-05. **RM-01 resolved** (stage 3). No 18,000,000¢ asset direct-milk mint exists.
