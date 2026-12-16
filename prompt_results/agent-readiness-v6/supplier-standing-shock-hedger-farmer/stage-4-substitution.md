# Stage 4 - Substitution

Verdict: **Fully functional** (substitution raises the rationed cap; it does not swap SKUs).

Goal: an alternate product restores the capped shortfall once and cannot mint extra inventory.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Substitute list | `supplyShockSubstitutes(activeShocks, category)` (`src/farmbench/engine/supply-shocks.ts:175`) - union of declared substitutes | source-verified |
| Recovery | `rationedSupplyQuantity` (`:202`) adds `substituteRecoveryPct` default 50, capped by `Math.min(1, rationingPct/100 + recovery/100)` |
| No mint | available quantity can never exceed desired quantity (min with 1) | source-verified |
| Consumers | order `src/farmbench/engine/input-market.ts:734`; quote `src/farmbench/tools/registry/market-input-quote.ts:135` | source-verified |
| Disclosure | quote returns substitutes and `substituteUsed` |

## Gate results

- Exposed/reachable: pass.
- Executed: pass - recovery applied at order time.
- Effective: pass - raises the deliverable quantity only when a listed substitute exists.
- No-mint: pass - bound is the desired quantity.
- Observable: pass - substitutes published.
- Settled/durable: pass - no new state minted; the order settles normally.
- Repeatable: pass - each order re-derives.

Note: the mechanism is a quantity recovery on the same product, not a literal alternate-product transfer; inventory stays bounded by the order.

No findings at this stage.
