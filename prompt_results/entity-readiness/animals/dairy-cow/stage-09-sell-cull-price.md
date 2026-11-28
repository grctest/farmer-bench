# Stage 9 — When to sell or cull, and price by grade

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding DC-03 (no dairy cull class).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `cullClassForHerd` dairy falls through to default `open_cow`/`prime` | `livestock-cohorts.ts:1383-1491` (`:1480-1490`) | source-verified |
| No SCC/mastitis/production/2190-age based cull class | `livestock-cohorts.ts:1480-1490` vs `livestock-growth.ts:121` | source-verified |
| `livestockSaleGate` applies `saleBlocked` reasons on every outlet | `livestock-sale-gate.ts:274`, `milkAndBlock` `dairy-operations.ts:487` | source-verified |
| Beef-calf/cull-cow prices distinct from milk; buyer cannot override grade | `engine/markets.ts:1284-1287`, `CULL_PRODUCT_BY_SPECIES.dairy_cow` | source-verified |

## Full trace

- **Public tool/schema:** `ship_livestock`/`sell_product` (milk, calf, cull cow); `cull_class` read.
- **Registration/availability:** all outlets require sale-gate pass; milk additionally requires `blockReason==='OK'`.
- **Handler:** `cullClassForHerd` default branch (`:1480`); `saleGateForHerd` (`:1493`); `livestockSaleGate` (`:274`).
- **Engine mutation:** cull removes head; sale posts cash/receivable once; no grade override.
- **Scheduler/Night:** settlement at Night (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot grade/components, head; `state/invariants.ts:104`.
- **Observation/alert:** cull-ready/withdrawal notices in `observe-alerts.ts`.
- **Ledger/NAV:** graded milk and distinct calf/cull prices; `transportWelfare` on hauls (`livestock-welfare.ts`).
- **Exact symbols:** `cullClassForHerd` `livestock-cohorts.ts:1383`; `livestockSaleGate` `livestock-sale-gate.ts:274`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Cull derived from persisted truth — but no dairy-specific class (DC-03, Medium). All outlets share the gate (pass). Withdrawal/SCC/temperature block sales (pass). Buyer cannot override grade/price (pass).
