# 64 Stage 4 — Shocks (supplier shocks, strikes, rationing)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | No shock tool; shocks surface in `get_input_market` (`activeShocks, rationingPct, substitutes, shockIds, strikeExposure, priceShockEvents`) and in `order_input` result/notice | `markets.ts:1677`; `inputs.ts:429-471` |
| Registration | `catalogSystemOptions` always creates shock system when catalog has `supplyShocks` (`shocksEnabled=true` literal; frequency multiplier is a roll input, not enablement) | `engine/systems.ts#catalogSystemOptions:72-110` |
| Handler | Order: seeded strike draw (`SUPPLIER_STRIKE_PROBABILITY=0.15`, only if `supplier.strike_exposure` and session seed present) → `STOCK_OUT{strike:true}`; seeded price-shock draw (`0.2`, +25%, only if `price_shock_events` and seed) reprices via `supplierQuotedUnitPriceCents` | `input-market.ts:689-779` |
| Mutation | Night: `advanceSupplyShocks` rolls annual shocks once per year (`lastUpdateYearIndex`), expires records, `revalidateSupplyShockExposure` reduces/refunds pending `input_delivery`+`fuel_delivery`, delays some, notices | `engine/supply-shocks.ts#advanceSupplyShocks:260`, `#revalidateSupplyShockExposure:370`, `#createSupplyShockSystem:330` |
| Night caller | `createStandardSystems` includes `supplyShocks` iff option present; facade/dispatcher pass `catalogSystemOptions(...)` | `engine/systems.ts#createStandardSystems:198`; `engine/facade.ts:309`; `runner/dispatcher.ts:459` |
| State | `state.supplyShocks.records[]`, `lastUpdateYearIndex/Day` | `supply-shocks.ts:308-315` |
| Observation | Quote fields above; `INPUT_ETA_REVISED` notice (unique id per year/day) on short fill in `order_input`; `FUEL_RATIONED`/`SUPPLY_SHOCK_ORDER_RATIONED` notices from revalidation | `inputs.ts:440-470`; `supply-shocks.ts:475` |
| Ledger/NAV | Rationed pending orders: pro-rata `amountCents` reduction with cash/prepaid refund posting; new orders: prepaid at shocked/macro price | `supply-shocks.ts:441-470`; `input-market.ts:903-915` |
| Evidence class | source-verified. **M-64-1 resolved confirmed**: shocks enabled under every standard session via `shocksEnabled=true`, not gated on `realism_v1`/multiplier | `systems.ts:89-104` |
| Gate verdict | **Functional** (with seed caveat) | below |

Rationing math: `supplyShockPriceMultiplier` stacks active multipliers floored
at 1 (`supply-shocks.ts:109`); `supplyShockRationingPct` takes tightest cap;
`rationedSupplyQuantity` gives `desired × min(1, rationing% + 50% recovery if
substitutes)` (`:180`). Both quote (`market-input-quote.ts:78-88`) and order
(`input-market.ts:715-722`) use the same helpers — price/rationing parity holds
for catalog shocks (standing fill is the exception, see 01/02).

## Gate verdicts

- **Exposed: Pass.** Shock state is provider-visible in quotes; no separate tool needed.
- **Reachable: Pass.** Agent needs no enabling tool; shocks arrive via Night.
- **Executed: Pass.** Live Night caller in standard system set; order-path
  strike/shock draws execute when session seed is supplied by dispatcher
  (`context.seed` → `placeInputOrder` options.seed, `inputs.ts:413-415`).
  Caveat: direct engine calls without seed silently skip strike/price-shock
  draws — public dispatcher path is seeded, so persona path is covered.
- **Effective: Pass.** Rationing cuts fulfillable quantity, price multiplier
  raises quote+order price, substitutes recover 50% of shortfall, pending
  orders are revalidated with refunds (no duplicate delivery: scheduled item
  quantity/amount are rewritten once, item id unchanged).
- **Observable/recoverable: Pass.** `STOCK_OUT{strike:true,reason}`,
  `PARTIAL_FILL` with `requested/fulfilled`, revised-ETA notice, shock ids in
  quote. Retry is a new order (new PO id) — no duplicate-order guard beyond
  idempotency key in dispatcher; agent must not retry blindly (documented by codes).
- **Settled/durable: Pass.** Refunds post balanced cash/prepaid entries;
  expired shock records stop taxing quotes (`expireSupplyShocks`).
- **Repeatable: Pass source-verified** — annual roll keyed by `lastUpdateYearIndex`
  guards double-roll within a year; expired→rerolled next year.

No open finding on M-64-1. Residual Low: `supplierOrderFill` seeded cap/strike
constants (`SUPPLIER_PRICE_SHOCK_PROBABILITY=0.2` etc.) are per-order draws
keyed by supplier+year (not per order id), so repeated same-supplier orders on
the same day re-use the same draw coordinate — retrying a strike does not
reroll. Source-verified at `input-market.ts:690-696,763-769`. Recorded as
**64-L2**.
