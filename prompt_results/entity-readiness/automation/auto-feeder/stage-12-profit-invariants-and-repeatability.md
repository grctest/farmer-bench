# Stage 12 — Profit, invariants and repeatability (auto feeder, rerun3)

Verified current: capital, service, power and nightly residual labour post through ledger/NAV; a second season preserves condition, service due and rule binding; guard paths fail safely. Verdict: partially functional because AF-01…AF-04 remain; economic viability not verifiable.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#automationCapitalCents` | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified | pass |
| Observation | `observe.ts#buildObservation` | source-verified | pass |
| Repeat season | asset condition/rule persisted in state | source-verified | pass |
| Guard paths | all purchase/rule/power/condition failures fail safely | source-verified | pass with AF-03/04 |
| Fixed-seed profitability | no dispatcher run | not re-probed | economic not verifiable |

## Full trace

- **Settlement:** capital/service/labour posted once; saved labour changes schedulable capacity, not cash (per `lat.md/scheduler.md`).
- **Durability:** asset records survive tick/phase/year; invariants hold.
- **Technical vs economic:** real 2 kg/head effect source-verified; no runtime profitability claim.

## Findings / now-fixed

- Carries AF-01…AF-04. Partial mitigation from `boundAssetIdsForRules` noted in README. No resolved finding this re-run.
