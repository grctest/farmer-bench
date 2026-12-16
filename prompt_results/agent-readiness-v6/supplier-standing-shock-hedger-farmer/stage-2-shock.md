# Stage 2 - Shock

Verdict: **Fully functional**.

Goal: `rationedSupplyQuantity` caps delivered amount and `supplyShockPriceMultiplier` prices it from active shock state.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Active set | `activeSupplyShocks` (`src/farmbench/engine/supply-shocks.ts:88`) filtered by clock; `supplyShockExpired` (`:76`) | source-verified |
| Price | `supplyShockPriceMultiplier` (`:113`), floored at 1 (a shock can raise, not discount) | source-verified |
| Rationing | `supplyShockRationingPct` (`:143`) takes the tightest cap; `rationedSupplyQuantity` (`:202`) caps quantity | source-verified |
| Order path | `src/farmbench/engine/input-market.ts:735-760` (place order) | source-verified |
| Quote path | `src/farmbench/tools/registry/market-input-quote.ts:150` and `:83` | source-verified |
| Other consumers | machinery fuel `src/farmbench/engine/machinery.ts:1420`; market rhythm `src/farmbench/engine/market-rhythm.ts:365` | source-verified |
| System | `createSupplyShockSystem` (`supply-shocks.ts:352`), rolled by the tick | source-visible |
| Caller authority | quantity is capped from `stocked` and state shocks; a caller cannot raise it | source-verified |

## Gate results

- Exposed/reachable: pass - readout discloses `shockIds`, rationing and substitutes.
- Executed: pass - one order posts one expense for the capped quantity.
- Effective: pass - both the quantity and the price multiplier come from persisted shock records.
- Observable: pass - quote reports rationing, substitutes and applied shock ids.
- Settled/durable: pass - shock records persist with start/end windows.
- Repeatable: pass - each order re-reads the active set.

No findings at this stage.
