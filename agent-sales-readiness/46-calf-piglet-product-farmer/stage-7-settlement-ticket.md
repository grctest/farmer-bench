# Stage 7 — Settlement ticket

The agent needs the sale to produce a real, observable settlement: cash or receivables, inventory/livestock ledger balance, NAV effect and a buyer-standing change. For the beef-calf path this is verified end-to-end on seed 1: the spot sale posted a balanced ledger and moved cash by exactly the net revenue, and processor sales post a receivable that the night system collects. The main defect is that the success-time buyer-standing write lands in a seam no sale gate reads; the gate-relevant standing is only changed on rejection.

## What works

- **Spot sale → cash.** The ledger debits `cash` (or `receivables` for processor pickup) for `revenueCents`, credits `inventory` for `bookValueCents`, and credits/debits `livestock_sales` for the margin (`src/farmbench/tools/livestock/registry-livestock-sales.ts:724-756`). `finance.cashCents` is refreshed from the ledger for spot sales (`:761-767`). Probe: cash `9,331,888 → 9,488,994`, exactly `netRevenueCents:157106` after `frictionCents:394` debited by `markets.ts:1144-1159`.
- **Processor sale → receivable → night cash.** `schedulePickup`/`channel:'processor'` produces a `kind:'processing'` scheduled item via `processorPickupFromSale` (`src/farmbench/engine/livestock-processing.ts:35-56`), posted as a `receivables` debit (registry-livestock-sales.ts:724-730). `settleDueProcessing` and `settleProcessingItems` collect due items into cash at night (`src/farmbench/engine/market-system.ts:641-660,664-680`), with weather-driven pickup misses and payment cuts applied in the livestock tick (`src/farmbench/engine/livestock.ts:548-592`; [[lat.md/events-markets#Contracts and futures]]).
- **NAV effect is real.** Selling a lot removes its `bookValueCents` from inventory and adds `revenueCents` to cash, so the margin (here 7,500¢ before friction) is a genuine asset swing; the herd value was already reduced at processing (`animal-care.ts:931-947`). [[lat.md/enterprise-economics#Chains and sale paths]]
- **Success buyer standing mutates.** `sellLivestockProduct` calls `recordSaleReputation(state,'processor',revenueCents)` (`registry-livestock-sales.ts:758-777`), which adds +2 for ≥50,000¢ sales and writes `state.reputation.counterparties.processor` (`src/farmbench/engine/reputation.ts:154-161`). Probe: `processor.score 50 → 52`, `lastReason:'sale settled'`. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Rejection standing also mutates.** A failed residue test decrements `marketSalePaths.counterpartyStanding.livestock_buyer` by 10 and posts a real fine to `cash`/`fines` (`registry-livestock-sales.ts:308-373`). Probe pork sale: `RESIDUE_REJECTED {fineCents:30000,finePosted:true,buyerStanding:60}`.

## What is broken or missing for an AI agent

- **F-06 — the success buyer-standing write is cosmetic for sales.** `recordSaleReputation` writes `state.reputation.counterparties`, which is read only by observation (`src/farmbench/engine/observe.ts:1896-1898`) and stewardship (`src/farmbench/runner/stewardship.ts:31`); no sale gate or channel gate reads it. The gate-relevant seam is `extendedSystems.marketSalePaths.counterpartyStanding` (`src/farmbench/tools/registry/market-channels.ts:365,466,528,605`), which successful livestock-product sales never touch. A profitable sales history therefore cannot improve the terms of future calf/piglet sales.
- **Receivable is not cash until the night close.** A processor-pickup sale intentionally leaves `finance.cashCents` unchanged (`registry-livestock-sales.ts:764-766`), and the agent gets no explicit "receivable pending" signal in the result beyond `scheduledId`/`dueDay` (`:821-830`). An agent optimizing near the 365-day horizon can book a sale that never converts to cash within the season if the pickup lands late.
- **F-01 — no piglet settlement to reconcile.** The only piglet-adjacent product is `pork` at 75¢/lb; probe lot value was 3,300¢ for two young pigs versus 300,000¢ for two beef calves, and that pork sale was `RESIDUE_REJECTED`, so the persona's piglet half contributes no reliable cash, receivable, NAV or positive buyer standing.
- Probe detail: rejected sales still return `state` with the fine posted, but the caller must inspect `finePosted`/`buyerStanding` in `data` to notice — there is no observation alert for a buyer-standing drop ([[lat.md/tools#Observations]]).

## How to fix

- Have successful `sellLivestockProduct` sales also update `extendedSystems.marketSalePaths.counterpartyStanding` for the product buyer (mirroring the residue path at `registry-livestock-sales.ts:355-358`), and read that standing in the direct-channel/standing gates so reputation actually changes terms.
- Add `receivableCents`, `dueDay` and an explicit `settlement:'cash'|'receivable'` field to the `sell_product` result and to `buildObservation`, so an agent can plan around the night collection.
- Emit a `BUYER_STANDING_DROP` notice/alert when `recordSaleReputation` or the residue path lowers standing, with an enabling tool for remediation ([[lat.md/marketing-channels#Direct channels]]).

## Evidence

Source-verified: `registry-livestock-sales.ts:308-373,724-777,821-830`; `reputation.ts:154-161`; `livestock-processing.ts:35-56`; `market-system.ts:641-680`; `livestock.ts:548-592`; `market-channels.ts:365,466,528,605`; `observe.ts:1896-1898`; `stewardship.ts:31`. Seed-1 probe: spot calf sale cash `+157,106¢`, reputation `50→52`; pork sale `RESIDUE_REJECTED`, fine `30,000¢`, buyer standing `70→60`. See folder README.
