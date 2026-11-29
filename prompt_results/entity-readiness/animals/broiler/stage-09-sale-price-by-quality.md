# Stage 9 — Sale and price by quality

**Verdict: fully functional (source-verified).** Sale is the value-realisation moment; grade and price are state-derived and caller overrides are rejected.

| Claim | Evidence | Source |
|---|---|---|
| `livestockSaleGate` / `cullClassForHerd` | source-verified | `livestock-sale-gate.ts:274-411`, `livestock-cohorts.ts:1387-1399` |
| Downgrade reduces price | source-verified | `grade-discounts.ts`, `livestock-processing.ts:738` |
| 130¢/lb graded, caller cannot override | source-verified | catalog + `markets.ts#spotQuoteForLot` |
| `live_sale_only` enforced | source-verified (source only) | no daily revenue units; proof B-F1 |

Withdrawal/disease blocks shipment; settlement posts cash once through the ledger. No runtime probe.
