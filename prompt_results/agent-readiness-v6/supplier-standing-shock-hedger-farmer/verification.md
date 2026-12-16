# Verification - supplier-standing shock-hedger farmer

## Recorded inputs

Seed `119`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `rationedSupplyQuantity` / `supplyShockPriceMultiplier` | `src/farmbench/engine/supply-shocks.ts:202,113` |
| `activeSupplyShocks` / `supplyShockExpired` / `supplyShockSubstitutes` | `src/farmbench/engine/supply-shocks.ts:88,76,175` |
| `withSupplierSettlementStanding` / `inputSupplierSettlementKey` | `src/farmbench/engine/input-supplier-standing.ts:19,9` |
| `getInputSupplierReputationScore` / `recordInputSupplierStanding` | `src/farmbench/engine/reputation.ts:372,390` |
| Order and quote consumers | `src/farmbench/engine/input-market.ts:687,735,980`; `src/farmbench/tools/registry/market-input-quote.ts:79,83,150` |
| `supplierHoldOnRecord` / `clear_supplier_hold` | `src/farmbench/engine/credit.ts:920`; `src/farmbench/tools/registry/finance-credit.ts:1210` |

## What the source establishes

- Scarcity quantity and price are state-derived on both read and order paths; standing is a persisted single-writer record; the hold has a registered clearing action.

## What the source cannot establish

- Whether a standing-and-shock strategy is profitable over 365 days on a fixed seed.
- The realised economic value of a cleared hold or a substitute recovery.
