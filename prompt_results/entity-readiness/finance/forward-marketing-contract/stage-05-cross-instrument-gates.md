# Stage 5 — Cross-instrument gates (forward contract)

Verdict: **pass** — covenant, lien and insurance gates apply at every sale/delivery outlet; caller floors are clamped. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS`, thresholds, day 306 | source-verified | `lender.ts:55,69,77` | pass |
| `lienSaleGuard` at 16 live sale call sites | source-verified | `lender.ts:650`; grep | pass |
| Contract floors/basis clamped to `FORWARD_TERM_BANDS` | source-verified | `marketing-contracts.ts#signForwardContract`; `calibrated-finance.ts#FORWARD_TERM_BANDS` | pass |
| Insurance-maintained covenant | source-verified | `lender.ts#covenantInputsFromState:761` | pass (proxy, F-12) |

## Full trace

- **Public tool/action + schema:** `sign_marketing_contract`, delivery/sale tools, `release_lien`.
- **Registration/availability:** single registrations.
- **Handler:** `lender.ts#lienSaleGuard/#checkLenderCovenants`; `marketing-contracts.ts#signForwardContract`.
- **Engine mutation:** covenant markers; contract state; no cash on blocked sale.
- **Scheduler/Night:** `covenantsNight` from day 306; market settlement nightly.
- **Persisted state/invariants:** contract/facility seams validated.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`; `COVENANT_* → get_lender_status`.
- **Ledger/NAV:** no cash on a blocked delivery.
- **Fix refs:** F-12 (cross-cutting).
