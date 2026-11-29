# Stage 9 — Sell, cull and price by quality

**Verdict: mostly functional (source-verified); SH-07/SH-08.** Market-weight lamb, `lame_ewe` cull, graded pricing; no aged-ewe cull at 2190 days.

| Claim | Evidence | Source |
|---|---|---|
| `cullClassForHerd` lame_ewe | source-verified | `livestock-cohorts.ts:1468-1479` (condition≤2 / health<75 / disease) |
| Aged-ewe cull at 2190 d | **gap** | SH-08 (lifespan advisory) |
| Lamb/wool graded lb pricing | source-verified | `animal-enterprises.ts`, `markets.ts#spotQuoteForLot` |
| Caller grade/price override | source-verified rejected | `markets.ts:1284-1287`, `registry-livestock.ts:2240-2260` |
| Copper/withdrawal sale blocked | source-verified | `livestock-health.ts#withdrawalTicksRemaining`, sale gate |

No runtime probe.
