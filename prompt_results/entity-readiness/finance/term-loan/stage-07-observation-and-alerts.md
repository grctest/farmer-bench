# Stage 7 — Observation and alerts (term loan)

Verdict: **partial** — balances and due dates are visible through `get_lender_status` and the payable wall, but the status tool omits rate/collateral and observation omits covenant/line days. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `get_lender_status` returns termLoans + defaultedLoanId | source-verified | `tools/registry/finance.ts:1071-1079` | pass |
| Payable wall lists term loans with due day | source-verified | `finance/obligations-night.ts:133-145` | pass |
| `cashFlow` in observation uses same items | source-verified | `finance.md:35`; `observe.ts:1697` | pass |
| Notice enabling tools | source-verified | `observe-alerts.ts:2015,2031-2056` | pass |
| Rate/prime/collateral in status | source-verified | `finance.ts:1040-1080` | **fail (F-03)** |
| Covenant/line days in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_observation`.
- **Registration/availability:** phase `*` reads; obligation items recomputed each round.
- **Handler:** `buildObservation` and `upcomingObligationItems`.
- **Engine mutation:** none.
- **Scheduler/Night:** Night writes the balances the reads show.
- **Persisted state/invariants:** persisted reads re-run `assertStateInvariants`.
- **Observation/alert:** specific codes with enabling tools; no standing/rate disclosure beyond `rating`/`standingBand`.
- **Ledger/NAV:** same postings as NAV; no divergence found.
- **Fix refs:** F-03, F-09.
