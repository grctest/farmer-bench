# Stage 10 - Settlement, ledger and NAV

Verdict: **Functional.** The visit fee and subscription cost post once through the ledger and flow into cash/NAV.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Visit fee posts to `professional_fees`/`cash` | `registry/info-advice.ts` ledger block |
| Cash recomputed from the ledger | `accountBalanceCents(ledger, 'cash')` |
| Fee once per request key | dedupe before the post (`:470-490`) | source-verified |
| Subscription cost posts once per term | `subscribe` handler (`registry/info-economy.ts:453-...`) | source-verified |
| No receivables created | cash/expense entries only | source-verified |
| Scoring sees the cash and expense | `computeNav` reads cash; expense closes to equity | source-verified |
| Persistence across ticks and years | infoNetwork and subscription records are ordinary state with absolute expiry | source-verified |

## Trace

`get_advice`/`subscribe` -> ledger -> cash -> NAV.

## Notes

- No second recharge path for the same read was found (request-key dedupe).
