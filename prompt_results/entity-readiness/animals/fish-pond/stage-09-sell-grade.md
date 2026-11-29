# Stage 9 — When to sell and price by grade (fish pond, rerun3)

Verified current: `sellFish` uses persisted grade/weight/health at 500¢/lb × multiplier, with a hard stop for unsellable fish; no 180¢/lb path. Verdict: mostly functional (FP-03 doc note).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 500¢/lb authoritative | `FISH_CENTS_PER_LB=500`, `fishProvisionalPrice`, `provisional.ts` | source-verified | pass |
| Grade multiplier at sale | `sellFish` reads lot grade/multiplier | source-verified | pass |
| No buyer override | no price/grade input accepted | source-verified | pass |
| Unsellable hard stop | rejected sale posts nothing | source-verified | pass |
| Invariants | `assertStateInvariants` prevents double sale | source-verified | pass |

## Full trace

- **Tool/action:** `sell_fish`.
- **Handler:** consumes persisted lot grade/weight/health; low-grade uses the 0.85 multiplier; unsellable stops.
- **Ledger:** one posting; no cash mint.

## Findings / now-fixed

- FP-03 (Low): legacy 180¢/lb doc claim is stale; current source is 500¢/lb catalog-authoritative (no High finding triggered).
- Now-fixed: grade gate uniform across outlets.
