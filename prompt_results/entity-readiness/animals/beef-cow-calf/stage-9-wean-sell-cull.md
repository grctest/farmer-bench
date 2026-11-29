# Stage 9 — When to wean, sell or cull, and price by quality

**Verdict: fully functional (source-verified).** Wean/market weights, open-cow cull and state-derived grades drive settlement.

| Claim | Evidence | Source |
|---|---|---|
| `cullClassForHerd` open_cow rule | source-verified | `livestock-cohorts.ts:1468-1479` (open / daysOpen>90 / BCS≤2) |
| Cull cow 140,000¢ | source-verified | `cullQuoteForHerd:2079-2111` |
| Price by grade/condition | source-verified | `grade-discounts.ts`, sale gate |
| Every outlet same truth | source-verified | `livestockSaleGate`, caller labels ignored |

Early calf sale forfeits value; late cull wastes feed at FCR 6. No runtime probe.
