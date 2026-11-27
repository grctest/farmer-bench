# Stage 5 — Cross-instrument gates (option position)

Verdict: **pass** — covenants, lien release and insurance-maintained requirements gate sale/payment outlets; option premium itself has no counterparty gate but cannot be caller-forged. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS` + thresholds + day 306 | source-verified | `lender.ts:55,69,77` | pass |
| `lienSaleGuard` at 16 live sale call sites | source-verified | `lender.ts:650`; grep | pass |
| `open_option`/`settle_option` ignore caller price args | source-verified | `advanced-systems.ts:710-712,856-...` | pass |
| Insurance-maintained covenant | source-verified | `lender.ts#covenantInputsFromState:761` | pass (proxy, F-12) |

## Full trace

- **Public tool/action + schema:** `open_option`, `settle_option`, sale tools, `release_lien`.
- **Registration/availability:** one registration each.
- **Handler:** `lender.ts#lienSaleGuard/#checkLenderCovenants`; option handlers use engine mark.
- **Engine mutation:** covenant markers; option position state.
- **Scheduler/Night:** `covenantsNight` from day 306; `advanceFinancialLifecycles` for options.
- **Persisted state/invariants:** advanced-systems + invariant hub.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`; `COVENANT_* → get_lender_status`.
- **Ledger/NAV:** no cash on blocked sale; option settlement posts to marketing/cash.
- **Fix refs:** F-12 (cross-cutting).
