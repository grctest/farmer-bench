# Stage 9 — When to sell and price by quality

**Verdict: fully functional (source-verified).** Readiness gate, grade-discounted price and single settlement are live.

| Claim | Evidence | Source |
|---|---|---|
| `livestockSaleGate` / `cullClassForHerd` ready branch | source-verified | `livestock-sale-gate.ts:274-411`, `livestock-cohorts.ts:1400-1423` |
| Lower grade / withdrawal reduces or blocks price | source-verified | `grade-discounts.ts`, withdrawal gate |
| 210¢/lb graded, no caller override | source-verified | catalog + `markets.ts#spotQuoteForLot` |
| Cash posts once | source-verified | `ledger.ts#postLedgerEntry` |

No runtime probe.
