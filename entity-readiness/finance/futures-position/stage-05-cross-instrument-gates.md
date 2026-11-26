# Stage 5 — Cross-instrument gates (futures position)

Verdict: **pass** — covenants/lien/insurance gates are live at sale outlets and futures margin cannot be caller-supplied. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `LENDER_COVENANTS`, thresholds, day 306 | source-verified | `lender.ts:55,69,77` | pass |
| `lienSaleGuard` at 16 live sale call sites | source-verified | `lender.ts:650`; grep | pass |
| Futures entry price from engine, no caller price | source-verified | `markets.ts:821-830` | pass |
| Insurance-maintained covenant | source-verified | `lender.ts#covenantInputsFromState:761` | pass (proxy, F-12) |

## Full trace

- **Public tool/action + schema:** `buy_futures`, `close_position`, sale tools, `release_lien`.
- **Registration/availability:** single registrations.
- **Handler:** `lender.ts#lienSaleGuard/#checkLenderCovenants`; market handlers use engine quotes.
- **Engine mutation:** covenant markers; futures positions/ledger.
- **Scheduler/Night:** `covenantsNight` from day 306; market Night marks.
- **Persisted state/invariants:** market/ledger/covenant seams validated.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`; `COVENANT_* → get_lender_status`.
- **Ledger/NAV:** no cash on blocked sale; margin liabilities in NAV.
- **Fix refs:** F-12 (cross-cutting).
