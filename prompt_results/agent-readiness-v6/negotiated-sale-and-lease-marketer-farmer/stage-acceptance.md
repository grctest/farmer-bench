# Stage 4 — Acceptance

An agreed price is supposed to settle the crop sale once; a negotiated rent is supposed to bind the lease with notices and a unique id.

Verdict: **Partially functional** (original: Fully functional; enhancement pass NEW-01 - the agreed price is session-bound but the sold lot and quantity are caller-selected at `advanced-systems.ts:601-620`).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Sale exposed | `settle_negotiated_sale` (`advanced-systems.ts:555-697`). | source-verified |
| Sale effective | Uses `negotiationAgreedPriceCents`, ignores caller price, checks engine-mark band, buyer standing, lot inventory (`advanced-systems.ts:585-662`). | source-verified |
| Sale once | `note: 'settled'` guard (`advanced-systems.ts:594-599`); posts via `sellSpotLot` + `recordBuyerSale` (`:651-667`). | source-verified |
| Lease exposed | `settle_negotiated_lease` (`src/farmbench/tools/registry/leases.ts:500-648`). | source-verified |
| Lease effective | Rent = session agreed price bounded by the published band; caller `parcelId` cannot override the session subject (`leases.ts:505-552`). | source-verified |
| Lease once / unique id | Session marked settled; lease id and field id materialized (`leases.ts:592-642`). | source-verified |

## Trace

- Tool/action: `settle_negotiated_sale`, `settle_negotiated_lease`.
- Engine mutation: crop-sale ledger + buyer reputation; lease agreement + leased parcel + plantable field.
- Scheduler/Night: lease rent installments via the finance obligations Night.
- Persisted state/invariants: session note `settled`; lease/parcel/field ids.
- Observation: agreed price, ignored caller price, session id.
- Ledger/NAV: sale revenue posts once; lease rent is a liability/obligation.
- Source symbols: `advanced-systems.ts#settle_negotiated_sale` entry, `leases.ts#settle_negotiated_lease` entry.
- Evidence class: source-verified.
