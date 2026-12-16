# Stage 1 - Orientation (welfare report, herd status, inspect)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect` each registered once. |
| Reachable | pass | Read-only, phase `*`. |
| Executed | pass | `src/farmbench/engine/livestock-welfare.ts#farmWelfare` and `#herdWelfare` derive scores from persisted care, housing and health state. |
| Effective | pass | `#welfareBand` and `#welfarePremiumMultiplier` are published in the same readout, so the band and premium come from one score. |
| Observable / recoverable | pass | The report lists care ages, neglect reasons, housing and transport readiness. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic. |

## Trace

- Tools: `get_welfare_report`, `get_herd_status`, `manage_livestock {action:'inspect'}`.
- Registration: livestock depth registry.
- Engine reads: `farmWelfare`, `herdWelfare`, `welfareBand`, `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD`.
- Night caller: n/a.
- Persisted state: care ledgers, herd health, housing.
- Observation/alert: welfare report.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
