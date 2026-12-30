# Gate 07 — Repeatable and economical

Pass criteria: a second cycle or equivalent season path works, guard paths fail safely, and
a fixed-seed 365-day run can reach terminal state without harness faults.

| Item | Result |
|---|---|
| Second-season durability | not verified — no fixed-seed 365-day run |
| Guard paths fail safely | source-verified: `WAGE_OUT_OF_BAND`, `HEADCOUNT_EXCEEDED`, `DUPLICATE_WORKER`, `INVALID_ROLE`, `INSUFFICIENT_FUNDS`, `OPERATOR_EXHAUSTED`, `CATALOG_REQUIRED` all reject non-destructively (no ledger post) |
| Ramp completion | source-verified arithmetic: skill ≥0.8 short-circuits ramp; elapsed days from `hiredYearIndex/hiredDay` |
| Onboarding inefficiency visibility | source-verified: `effectiveCrewHoursFactor` = `1/1.25 = 0.8` while ramping; 1.5× vague instruction surcharge |
| Economic viability | not established — one seed or the reference run cannot prove field-worker profitability |
| Technical support | implemented; 6 findings open (FW-01..FW-06) |

Verdict: **not verified** (technical support implemented; economic result not probed).
