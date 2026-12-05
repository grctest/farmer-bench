# 65 Stage 5 — Shocks (price shocks, strikes, rationing, revised ETAs)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | Shock state in `get_input_market`; order outcomes in `order_input`/`refuel` results | `markets.ts:1677`; `inputs.ts:429` |
| Registration | `catalogSystemOptions`: `shocksEnabled=true`, creates `createSupplyShockSystem({definitions, products})` whenever catalog carries shocks | `engine/systems.ts:72-110` |
| Handler | Order: strike draw 0.15 (flagged suppliers, seeded), price-shock draw 0.2/+25% (flagged), rationing via `rationedSupplyQuantity`, shock price multiplier in quote+order+diesel-quote | `input-market.ts:689-779`; `supply-shocks.ts:109-213` |
| Mutation | Night `advanceSupplyShocks` annual roll + expiry; `revalidateSupplyShockExposure` rewrites pending `input_delivery` **and** `fuel_delivery` quantities pro-rata with cash/prepaid refunds + notices | `supply-shocks.ts:260-355,370-480` |
| Night caller | `createStandardSystems` includes supplyShocks when option present; facade+dispatcher pass catalog options | `systems.ts:198-199`; `facade.ts:309`; `dispatcher.ts:459` |
| State | `supplyShocks.records`, scheduled items rewritten in place (same ids) | `supply-shocks.ts:403-480` |
| Observation | Quote: `activeShocks, rationingPct, substitutes, shockIds`; order: `INPUT_ETA_REVISED` on short fill; revalidation: `SUPPLY_SHOCK_ORDER_RATIONED`/`FUEL_RATIONED` notices | `market-input-quote.ts:136-142`; `inputs.ts:458-467`; `supply-shocks.ts:475` |
| Ledger/NAV | Refund posting cash debit/prepaid credit for rationed amount; no double delivery (quantity reduced before delivery) | `supply-shocks.ts:449-470` |
| Evidence class | source-verified. **IB-01 resolved confirmed** (same evidence as 64 M-64-1) | `systems.ts:89-104` |
| Gate verdict | **Functional** | below |

Inventory bridging: because caps are per-order (64-05) an agent can pre-buy
bulk before a shock and hold it; rationing only cuts *pending* orders, never
delivered stock. No caller-forged availability: `supplierStockUnits` ignored
(64-02 SS-04), shock draws seeded by session seed + supplier + year
(same-day retry caveat 64-L2 applies here too).

## Gates

- **Exposed/Reachable: Pass.** **Executed: Pass** (dispatcher-seeded draws;
  direct engine calls without seed skip strike/price draws — tool path covered).
- **Effective: Pass** — rationing, price multiplier, substitutes (50% recovery),
  pending-order refunds all mutate real state.
- **Observable/recoverable: Pass** — revised ETA messages name shock id when
  `activeRationingShock` finds one; retry = new order with new PO id.
- **Settled/durable: Pass** — refunds balanced; expired records stop applying.
- **Repeatable: Pass** — annual roll guarded by `lastUpdateYearIndex`.

No open shock finding beyond 64-L2 (shared) already recorded for prompt 64;
here as **65-L2** (same-day draw reuse) — fix owned by input-market draws.
