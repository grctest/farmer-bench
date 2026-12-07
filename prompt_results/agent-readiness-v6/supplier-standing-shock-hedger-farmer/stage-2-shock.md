# Stage 2 - Shock

`rationedSupplyQuantity` must cap delivered amount and `supplyShockPriceMultiplier` must price from active shock state.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | Input quote exposes `rationingPct`, `substitutes`, `priceMultiplier`, `shockIds` (`market-input-quote.ts:182-221`). | source-verified |
| Reachable | Pass | Standard-run shocks are enabled through `runConfig.shockFrequencyMultiplier` (`src/farmbench/engine/supply-shocks.ts:288-300`). | source-verified |
| Executed | Pass | `activeSupplyShocks` filters active/unexpired records (`supply-shocks.ts:87-96`); order path computes rationing and price (`input-market.ts:727-758`). | source-verified |
| Effective | Pass | `rationedSupplyQuantity` caps `fulfillable` (`input-market.ts:734-739`); `supplyShockPriceMultiplier` scales the quote (`:751-758`). | source-verified |
| Observable/recoverable | Pass | Quote publishes shock ids, rationing and substitutes; start/expiry notices at `supply-shocks.ts:617-653`. | source-verified |
| Settled/durable | Pass | Shock records persist in `state.supplyShocks.records`; pending orders are revalidated at `supply-shocks.ts:391-615`. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `get_input_market_quote`/input quote and `order_input`.
- Registration/availability: markets tick system `createSupplyShockSystem` (`supply-shocks.ts:351`).
- Handler: `advanceSupplyShocks` (`supply-shocks.ts:278`) and `placeInputOrder` (`input-market.ts:595`).
- Engine mutation: shock records, scheduled order quantities and refunds (`supply-shocks.ts:425-525`).
- Scheduler/Night caller: markets tick system (`supply-shocks.ts:357-374`).
- Persisted state/invariants: `SupplyShockRecordState[]`; `inputMarket.stock`.
- Observation/alert: shock notices and quote fields.
- Ledger/NAV: rationed delivery refund posts cash debit / prepaid credit (`supply-shocks.ts:474-489`).
- Source symbol: `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level for shock cap and price.** The substitute recovery inside the cap is assessed at stage 4. Runtime not re-probed.
