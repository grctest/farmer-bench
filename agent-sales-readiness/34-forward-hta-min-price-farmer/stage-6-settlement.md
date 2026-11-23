# Stage 6 — Settlement

Settlement is the load-bearing claim of this lens: do contract proceeds actually land in cash or receivables? They do. `settleDueForwardContracts` is called from the live market tick system, consumes graded inventory through `sellSpotLot`, and posts balanced ledger entries; deferred-pay receivables are collected on their payment day.

## What works

- **Live caller chain.** `createMarketSystem` calls `settleDueForwardContracts(next, clock, grainHandling)` (`src/farmbench/engine/market-system.ts:184`) on every phase; `markets` is a fixed slot in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:18-35`, `:29`) and `runTick` runs every system then checks invariants ([[lat.md/simulation#Tick ordering]]). The tools-only/test callers found by grep do not replace this production path.
- **Real inventory and ledger mutation.** Due contracts are those `open`, with matching `deliverySlot`, past delivery date (`marketing-contracts.ts:655-662`). For each graded lot the loop calls `sellSpotLot(..., settlementAccount = 'cash' | 'receivables')` (`:788-799`); `sellSpotLot` validates and decrements inventory (`src/farmbench/engine/markets.ts:409-444`) and posts debit cash/receivables with the balancing credit (`markets.ts:445-463`), updating `finance.cashCents` from `accountBalanceCents` (`marketing-contracts.ts:852-858` via the same helper pattern used at `:540-545`). [[lat.md/finance#Ledger]]
- **Variants post to the right account.** Plain `forward`, HTA and basis settle to `cash`; `deferred_pay` settles to `receivables` (`:798`), stores `receivableCents` and becomes `pending_payment` (`:926-941`).
- **Deferred collection is real.** On the payment evening, due payments are selected (`:490-502`), and a `cash`/`receivables` posting pays `receivableCents` minus any buyer-default haircut (`:503-539`), then clears the receivable and marks `settled` (`:547-560`). Haircut defaults are themselves collected 30 days later by `settleDueCollections` (`:563-654`, helper definition `:81-129`) with `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`:51`). Contract-delivery and contract-payment deadlines appear in observation (`src/farmbench/engine/observe.ts:1711-1736`).
- Price reaching the ledger is the variant price multiplied by grade (`qualityAdjustedPriceCents`, `:784-787`) and reputation (`:687-691`), so locked/spread/floor differences and grades are not cosmetic.

## What is broken or missing for an AI agent

- **No settlement receipt tool.** Settlement writes `deliveredQuantity`, `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents`, `shortfallQuantity` and `settlementCents` onto the contract (`marketing-contracts.ts:926-941`), but `get_observation` does not surface them; only raw `market.contracts` via `get_market_offers` (`registry/observe.ts:1362-1368`) shows them. The agent cannot cheaply verify that cash moved for a specific variant.
- **Settlement is fire-and-forget for the agent.** There is no `settle_contract` enabling tool and no `enablingTool` hint on the delivery deadline (`observe.ts:1716-1722` passes no enabling tool), so an agent that wants to confirm settlement must poll state.
- **Shrink-induced shortfall corrupts this accounting (F-04).** Because `remaining` uses paid rather than gross quantity (`:801,805`), a conforming wet load can be reported `defaulted` with a `settlementCents` that debits cash for a buyback it does not owe.

## How to fix

- Add a `get_contract_settlement` read tool returning the `:926-941` fields plus the ledger entry ids and posting account for each settled/pending contract, and attach `enablingTool: 'get_contract_settlement'` to `contract_delivery`/`contract_payment` deadlines.
- Add a `COOKED`-style settlement notice with per-variant `effectiveBasePrice`, grade haircut, drying/shrink and final cash so the agent can reconcile a sale in one observation.
- Fix the gross-vs-paid shortfall basis (F-04) and add a seeded test asserting `shortfallQuantity === 0` for a fully delivered above-dry-gate lot.

## Evidence

Source-verified: `market-system.ts:184`; `tick.ts:18-35`; `marketing-contracts.ts:490-560,563-654,655-662,788-799,801-805,926-941`; `markets.ts:376-463`; `observe.ts:1711-1736`; `registry/observe.ts:1362-1368`. [[lat.md/finance#Ledger]] [[lat.md/simulation#Tick ordering]]. The `--seed 1` probe completed a 1460-step `noop_loop` and settled no contract; see folder README.
