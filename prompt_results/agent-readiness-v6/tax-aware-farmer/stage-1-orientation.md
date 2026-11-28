# Stage 1 — Orientation — tax-aware farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_tax_status`, `get_finance`, `get_upcoming_obligations` | phase `*`, read-only | observe + finance registries | reads ledger-derived income, basis and obligations | none | same state-derived position as filing | source-verified |
| `get_tax_forms`, `get_nav_breakdown` | phase `*`, read-only | finance-filings + observability registries | what-if validation readout; NAV components | none | ignoredArgs disclosed | source-verified |

## Complete trace

All five reads are registered and state-derived; measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments and filing state are observable through the same position used by filing. No orientation defect.
