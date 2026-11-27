# Stage 6 — Settlement

The agent expects cash or a receivable to post at settlement and wants a receipt to verify which variant produced what. **Partly ready:** cash/receivable postings and line-item reconciliation are real, but no tool returns a contract settlement receipt and deadlines carry no enabling tool.

## What works

- `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:713-1248`) calls `sellSpotLot` with the graded, reputation-adjusted price (`:1036-1051`) and writes `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents`, `shortfallQuantity` and `settlementCents` onto the contract (`:1223-1238`). It is invoked every phase by the live markets tick (`src/farmbench/engine/market-system.ts:247`). [[lat.md/finance#Ledger]]
- `deferred_pay` contracts book receivables at delivery (`:1059-1061`) which `settleDueForwardContracts` then collects into cash (`:735-794`) via `settleDueCollections` (`:903`, `:269-317`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **F-05:** no tool returns the per-contract settlement fields as a receipt; only raw `...market` via `get_market_offers` (`src/farmbench/tools/registry/observe.ts:1324`) exposes them, and `contract_delivery` deadlines in `buildObservation` carry no `enablingTool`.
- Grade haircut, drying, shrink and fee lines are reconciled into the ticket but not surfaced beside the posted cash.

## How to fix

1. Add `get_contract_settlement` returning per-contract `pricingVariant`, price, grade, drying/shrink, fees, shortfall, posting account and ledger id, and attach it as `enablingTool` on contract deadlines and `CONTRACT_DEFAULT` notices.
2. Add a test that the returned `settlementCents` reconciles to the ledger cash delta.

## Evidence

Source-verified: `marketing-contracts.ts:713-1248,269-317,1036-1051,1059-1061,1223-1238`; `market-system.ts:247`; `observe.ts:1324`. Fixed-seed probe unavailable (F-07). [[lat.md/tool-catalog#Markets and logistics]]
