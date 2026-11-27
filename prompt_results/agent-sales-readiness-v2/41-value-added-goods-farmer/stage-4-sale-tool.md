# Stage 4 — Sale tool

The persona names `sellFinishedGoodLot`, but that symbol is a private helper, not an invokable tool. The equivalent public tools are `sell_product` and `sell_direct`, both of which are live, routed and posted to cash. Settlement now also enforces provenance and the food-safety gate that were dead in v1.

## What works

- `sellFinishedGoodLot` (`src/farmbench/tools/registry/markets.ts:77-178`) derives the price from the engine helper (`:91`), finds a matching positive-quantity lot (`:98-103`), checks liens (`:104-107`), rejects spoiled batches with `EXPIRED_PRODUCT` (`:108-112`), requires an origin batch and consistent `processedFromLotId` for `processed_*` lots (`:113-134`), calls `finishedGoodSaleBlock` with withdrawal/traceability state (`:135-152`), then posts via `sellSpotLot` and recomputes cash from the ledger (`:153-177`).
- `sell_product` registers at `markets.ts:527-574` and routes finished goods into that helper at `:544-550`; `sell_direct` registers at `src/farmbench/tools/registry/market-channels.ts:243-245` and has its own finished-good branch (`:373-388,545-685`). Both are assembled into the registry (`src/farmbench/tools/registry.ts:147`).
- `sellSpotLot` posts a balanced `cash`/`crop_sales` entry and reduces inventory; the finished-good branch refreshes `finance.cashCents` from `accountBalanceCents` (`markets.ts:164-173`). [[lat.md/events-markets#Markets and prices]]
- `sell_direct` updates `counterpartyStanding[channelId]` on a successful sale (`market-channels.ts:638-661`).

## What is broken or missing for an AI agent

- `sellFinishedGoodLot` has no `export` and no `OrderedToolDefinition` entry (`markets.ts:77`); an agent following the prompt literally gets `UNKNOWN_TOOL`. This is a naming/discoverability gap, not a settlement failure.
- `sell_product`'s finished-good branch never calls `recordSaleReputation`, although `markets.ts:10` imports `finishedGoodSaleBlock` and the spot path calls `recordSaleReputation` elsewhere. Buyer standing is therefore route-dependent: `sell_direct` moves it, `sell_product` does not. [[lat.md/community-welfare#Counterparty reputation]]
- `sell_direct`'s finished-good branch checks `EXPIRED_PRODUCT` (`:373-388`) but does **not** call `finishedGoodSaleBlock`; the withdrawal/traceability gate applies only on the `sell_product` route. The two public routes enforce different gates for the same lot.

## How to fix

- Export a thin `sell_finished_good_lot` tool (or update the persona/docs to name `sell_product`/`sell_direct` explicitly) rather than leaving the prompt's symbol private.
- Call `recordSaleReputation` on the finished-good branch of `sell_product`, mirroring `sell_spot`.
- Route `sell_direct` finished lots through `finishedGoodSaleBlock` as well so both outlets share one gate.

## Evidence

- `src/farmbench/tools/registry/markets.ts:77-178,527-574`; `src/farmbench/tools/registry/market-channels.ts:243-245,373-388,545-685`; `src/farmbench/tools/registry.ts:147`; `src/farmbench/engine/food-safety.ts:213-223`. [[lat.md/compliance-trade#Food safety]] [[lat.md/tool-catalog#Markets and logistics]]
- Probe availability: `--seed 1` blocked by EIO; caller chains are source-verified, no cash figure is claimed from a probe.
