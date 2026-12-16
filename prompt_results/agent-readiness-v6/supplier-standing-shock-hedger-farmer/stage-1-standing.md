# Stage 1 - Standing

Verdict: **Fully functional**.

Goal: input-supplier standing is derived from persisted settlement history, not a caller claim.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Score reader | `getInputSupplierReputationScore` (`src/farmbench/engine/reputation.ts:372`) |
| Single writer | `recordInputSupplierStanding` (`reputation.ts:390`) | source-verified |
| Settlement key | `inputSupplierSettlementKey(orderId)` (`src/farmbench/engine/input-supplier-standing.ts:9`) and `withSupplierSettlementStanding` (`:19`) | source-verified |
| Order/settlement callers | `src/farmbench/engine/input-market.ts:687` (quote) and `:980` (settlement) | source-verified |
| Quote caller | `src/farmbench/tools/registry/market-input-quote.ts:79` | source-verified |
| Price effect | `reputationServiceFeeMultiplier(supplierScore)` in `input-market.ts:690` and the quote | source-verified |
| Caller authority | no tool argument sets a supplier score; standing is read from `state.reputation` | source-visible |
| Persistence | counterparty reputation record, round-tripped by `invariants-standing-reload.ts` | source-verified |

## Gate results

- Exposed: pass - `get_input_market` publishes supplier multiplier.
- Reachable: pass - ordinary input orders move standing.
- Executed: pass - one standing write per settled order, keyed by order id.
- Effective: pass - the fee multiplier reads the persisted score.
- Observable: pass - quote reports the supplier multiplier and price-index fields.
- Settled/durable: pass - once per order, persists.
- Repeatable: pass - a cancellation docks once, a later order earns again.

No findings at this stage.
