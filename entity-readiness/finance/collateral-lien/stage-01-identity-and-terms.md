# Stage 1 — Identity and terms (collateral and lien)

Verdict: **pass** — lender terms and thresholds are published constants exposed by `get_lender_status`; the cited tool aliases are the only drift. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS` | source-verified | `engine/lender.ts:55-63` | pass |
| `COVENANT_THRESHOLDS` 500,000¢/0.6/1.2/200,000¢ | source-verified | `lender.ts:69-74` | pass |
| `COVENANT_CHECK_DAY = 306` | source-verified | `lender.ts:77` | pass |
| `GUARANTEE_FEE_BPS = 150` | source-verified | `lender.ts:965` | pass |
| `get_lender_status` single entry, phase `*` | source-verified | `tools/registry/finance.ts:933` | pass |
| Cited tool names `record_collateral_pledge`/`record_lien_release` | source-verified | 0 hits each | **fail (F-15)** |

## Full trace

- **Public tool/action + schema:** `get_lender_status` / `get_lender`; real mutation tools `pledge_collateral`, `pay_off_lien`, `release_lien` (`finance-credit.ts:640,808,730`).
- **Registration/availability:** one entry each; no availability predicate.
- **Handler:** `finance.ts#getLenderStatus:938-1081` returns borrowing base, covenants, line limit, persisted spread, term loans, defaultedLoanId.
- **Engine mutation:** none on the read.
- **Scheduler/Night:** `covenantsNight` evaluates the thresholds from day 306.
- **Persisted state/invariants:** marker prefixes in `programsState.applications`; invariant hub validates loan/default state.
- **Observation/alert:** `COVENANT_*`, `LIEN_RELEASED`, `SALE_REQUIRES_LIEN_RELEASE` all name enabling tools.
- **Ledger/NAV:** guarantee fee priced by `guaranteePricingCents` using `GUARANTEE_FEE_BPS`; scoring is lien-agnostic by design.
- **Fix refs:** F-15.
