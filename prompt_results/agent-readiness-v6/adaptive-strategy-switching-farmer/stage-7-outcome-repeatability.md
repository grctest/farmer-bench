# Stage 7 - Outcome and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: plan variance, mixed-domain invariants, cash/NAV and a second pivot through day 365 - a changed plan record is not proof the enterprise ran or the year is profitable.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Plan variance | `farmPlanVariance` compares the year's `buildFinancialReport` window, upcoming obligations and balance-sheet equity against the plan (`src/farmbench/engine/farm-plan.ts`) | source-verified |
| Mixed-domain invariants | `assertStateInvariants` hub + per-domain modules runs at Night close; `assertDomainCapabilities` prevents a system running without its domain | source-verified |
| Cash/NAV | one ledger; `scoreFarmRun` folds both bases; `assessNavAcrossStates` compares bases | source-verified |
| Second pivot | structural - all pivots are ordinary tools; state seams are additive | source-verified |
| Profit | requires a fixed-seed run; the committed reference shows all three published seeds unprofitable (`docs/reference/scripted-year-baseline.json`) | committed-artifact |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. A plan record changing is explicitly not evidence of a profitable pivot.

No findings at this stage.
