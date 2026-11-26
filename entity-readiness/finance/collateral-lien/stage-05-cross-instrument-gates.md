# Stage 5 — Cross-instrument gates (collateral and lien)

Verdict: **pass** — this instrument *is* the cross-cutting sale gate; all 16 live call sites return `SALE_REQUIRES_LIEN_RELEASE` for pledged-but-unreleased assets. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS` incl. no_collateral_sale_without_consent | source-verified | `lender.ts:62` | pass |
| `lienSaleGuard` state-derived from pledge/release markers | source-verified | `lender.ts:650-680` | pass |
| 16 sale outlets call the guard | source-verified | grep enumeration in stage 3 | pass |
| `release_lien` requires `hasLienPayoff` | source-verified | `finance-credit.ts:755-765` | pass |
| `insurance_maintained` covenant | source-verified | `lender.ts#covenantInputsFromState:761` | pass (proxy, F-12) |

## Full trace

- **Public tool/action + schema:** all sale tools, `release_lien`, `pay_off_lien`.
- **Registration/availability:** single registrations; no duplicate registrations found.
- **Handler:** `lender.ts#lienSaleGuard`, `#pledgedSaleAllowed`, `#pledgedSaleAllowed` returns the canonical code.
- **Engine mutation:** no cash or inventory change when the guard refuses.
- **Scheduler/Night:** covenant checks from day 306 can freeze the line.
- **Persisted state/invariants:** pledge/release/payoff markers in `programsState.applications`.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien` in `noticeEnablingTool` (`observe-alerts.ts:2015`).
- **Ledger/NAV:** no mint on a blocked sale; lien-agnostic scoring by design.
- **Fix refs:** F-12 (shallow insurance covenant).
