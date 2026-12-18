# Stage 10: Resale, auction and NAV value

**Stage verdict: Partially functional** (source-verified; runtime not re-probed). The sale/auction machinery is fully wired; the used-acquisition NAV basis defect (RT1-USED-NAV) propagates here.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `sell_machine`, `list/settle/relist_machine_auction` single entries |
| Reachable | PASS | lien, in-use, leased and listing-state gates read persisted state |
| Executed | PASS | engine quote → settlement → ledger + fleet removal + listing close |
| Effective | PASS | only engine-derived gross/net; caller prices ignored and echoed |
| Observable and recoverable | PASS | `NEEDS_RELIST`, `SALE_REQUIRES_LIEN_RELEASE`, `ALREADY_LISTED` with hints |
| Settled and durable | PASS | one balanced cash/equipment/gain-loss posting; NAV bucket from resale |
| Repeatable and economical | PARTIAL | used basis understates asset by ~2.15M¢ (RT1-USED-NAV); no run |

## Trace

`auctionToolEntries` (`src/farmbench/tools/registry/machinery-auction.ts:27`) list/settle/relist. `auctionRealisedGrossCents` (`src/farmbench/engine/machinery.ts:1954`) = `bookCents × condition/100 × 1/(1+hours/4000) × max(0.4, 1−age×0.04) × (1±10% noise)` on the `machinery.auction` seed stream (`AUCTION_MARKET_NOISE_PCT = 0.1`, `:1826`, `AUCTION_HOURS_SCALE = 4000`, `:1832`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `:1837`, 4%/yr, `:1835`). `settle_machine_auction` passes `bookCents = fullConditionValueCents(machine)` (tool `:213`), gates the reserve on gross (`auctionMeetsReserve`, machinery.ts:2013), and on failure posts the 7,500¢ fee once (`AUCTION_RELIST_COST_CENTS`, `:1829`; tool `:234-266`) and stamps `not_sold`; relist is free (tool `:489-508`). `auctionSettlement` (`machinery.ts:2106`) nets 3% commission (`AUCTION_COMMISSION_RATE = 0.03`, `:1820`) plus 15,000¢ transport (`AUCTION_TRANSPORT_CENTS`, `:1823`). `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1460`) uses `machineSaleQuoteCents`/`auctionSettlement`, ignores caller price keys (`IGNORED_SELL_MACHINE_PRICE_KEYS:619`), enforces lien release (`lienSaleGuard`) and in-use refusal, and posts cash/equipment/gain-loss once. Scoring's machinery bucket sums `resaleValueCents` (`src/farmbench/engine/scoring.ts:780`), which `withRecomputedResale` keeps consistent with condition. Evidence class: source-verified.

## Entity-specific checks

- Opening tractor recorded resale 3,800,000¢; a new purchase at 7,000,000¢ posts one equipment debit and a matching resale basis.
- A used purchase's 1,522,500¢ basis (RT1-USED-NAV) is the root of the resale/NAV gap; outlets consistently quote from that understated basis.
- Auction cannot realize above book: a caller-supplied reserve/hammer/price never changes the engine gross; the observation auction mark uses `machineBookValueCents`, which can differ from the settled hammer (documented in `lat.md/machinery-labor.md#Acquisition and auctions`).

## Findings

- RT1-USED-NAV (Medium) and RT1-AUCTION-LOG (Low) - see `findings-and-fixes.md`.

Back to the [pack index](README.md).
