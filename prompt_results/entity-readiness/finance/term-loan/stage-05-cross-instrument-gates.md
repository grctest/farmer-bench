# Stage 5 — Cross-instrument gates (term loan)

Verdict: **pass** — collateral pledges, lien release, covenants and insurance maintenance gate term loans at every relevant outlet. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `recordPendingPledge` on request with `collateralId` | source-verified | `finance-credit.ts:364-386`, `lender.ts:504` | pass |
| Night pledge settlement requires real collateral | source-verified | `engine/finance.ts:661` (`isCollateralPledged`) | pass |
| `lienSaleGuard` blocks sale of pledged asset | source-verified | `lender.ts:650-680`; 16 live call sites | pass |
| Covenant thresholds + insurance covenant | source-verified | `lender.ts:69,55-63,741-767` | pass |
| `release_lien` requires `pay_off_lien` | source-verified | `finance-credit.ts:748-765` | pass |

## Full trace

- **Public tool/action + schema:** `request_credit` (collateralId), `pledge_collateral`, `pay_off_lien`, `release_lien`, all sale tools.
- **Registration/availability:** one registration each; no extra availability gate.
- **Handler:** `lender.ts#lienSaleGuard`, `#pledgedSaleAllowed`, `#checkLenderCovenants`.
- **Engine mutation:** pledge/payoff/release markers in `programsState.applications`; sale tools return `SALE_REQUIRES_LIEN_RELEASE` without posting.
- **Scheduler/Night:** `covenantsNight` evaluates each night from day 306.
- **Persisted state/invariants:** marker prefixes `collateral_pledge:`, `lien_release:`, `lender_payoff:`, `covenant_breach_open:`.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`, `PAYOFF_REQUIRED → pay_off_lien`, `COVENANT_* → get_lender_status`.
- **Ledger/NAV:** no cash movement on a blocked sale; scoring is lien-agnostic by design.
- **Fix refs:** F-12 (insurance covenant is a count proxy) — see operating-line pack.
