# Stage 7 - Outcome and repeatability

Verdict: **Technically supported**; **economic survival not established**.

Goal: run the defensive loop through day 365 including a denied/late claim and an unmitigated incident, verify solvency, code reachability, invariant durability and a second policy/claim cycle.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Denied/late claim | `CLAIM_LATE`, `CLAIM_DENIED`, `INSURANCE_CLAIM_FILED` codes; appeal outcomes typed (`insuranceAppealDecision`) | source-verified |
| Unmitigated incident | one loss per missed deadline, capped at 4, with escalation notices (`advanceIncidentsNight`) | source-verified |
| Solvency read | `get_insolvency_status` publishes `bankruptcyReason`, liquidation order, recovery, discharge, remaining debt; neutral while solvent | source-verified |
| Terminal | `scoreFarmRun` returns both bases; bankrupt resolves to the forced basis | source-verified |
| Invariants | `assertStateInvariants` at Night close and on snapshot reads | source-verified |
| Second cycle | policies are year-scoped and renewable; a second claim cycle is structurally available | source-verified |
| Economics | requires a fixed-seed run; the committed reference shows all three published seeds unprofitable | committed-artifact |

## Gate results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. A defensive loop can survive on paper but no 365-day run was produced.

No findings at this stage.
