# Stage 7 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Repeatable filings | pass | annual uniqueness is keyed on `yearIndex`, so a second year can file again | source-verified |
| Repeatable PPE/payroll | pass | PPE stock persists and merges; payroll cycles clear and re-accrue each Night | source-verified |
| Guard paths fail safely | pass | `ALREADY_FILED`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS` return the original state | source-verified |
| Penalties reach cash | pass | `fines` debits and `cash` credits posted by Night and by filing | source-verified |
| Never-filed economics | exploit | the marker freezes the obligation after one day of penalty (LC-1) | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no runtime evidence; source shows compliance costs are small relative to payroll | not verifiable |

## Trace

- Costs: filing penalties (capped 45,000/50,000/60,000 cents), PPE (900-12,000 cents per unit), workers-comp premium (`workersCompPremiumCents`), payroll late penalties (`payrollPenaltyCents`).
- Benefits: PPE lowers injury rolls; injury avoidance removes absence and `serious` 4-day injuries; clean filings avoid markers and fines.
- NAV: cash decreases for penalties and PPE; PPE is booked to `equipment`.
- Symbols: `LABOUR_FILING_REQUIREMENTS`, `PPE_PROFILES`, `payrollPenaltyCents`.

## Notes

On-time compliance is cheap: three filings, a few PPE lines and payroll premiums. The persona's edge is real but thin; no seed establishes profitability. The never-file exploit currently dominates honest late filing for cash, which inverts the intended incentive.
