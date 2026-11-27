# Stage 4 — Nightly life and deadlines (collateral and lien)

Verdict: **pass** — covenants and pending-pledge settlement run at Night with a non-destructive default path; covenant days are not named in observation. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `covenantsNight` live from day 306 | source-verified | `lending-night.ts#covenantsNight:147-193` | pass |
| Pending pledge honored by Night disbursement | source-verified | `finance.ts:661` (`isCollateralPledged`) | pass |
| Uncured breach → default marker + notice | source-verified | `lender.ts:876-906` | pass |
| `COVENANT_CHECK_DAY`/line due day in `namedDeadlines` | source-verified | `observe-alerts.ts:378` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** none for the Night pass; `get_lender_status` is the read path.
- **Registration/availability:** `createFinanceSystem` composes the lending Night passes.
- **Handler:** `covenantsNight`, `checkLenderCovenants`, `settleDueCreditDisbursements`.
- **Engine mutation:** breach/waiver/default markers, waiver fee posting, spread step-up.
- **Scheduler/Night:** `runTick` night phase each of 365 days.
- **Persisted state/invariants:** `programsState.applications/funds`, `finance.defaultedLoanId`.
- **Observation/alert:** `COVENANT_DEFAULT → get_lender_status`; no named day-275/306 deadline (F-09).
- **Ledger/NAV:** waiver fee to `professional_fees`; bankruptcy gate on default.
- **Fix refs:** F-09.
