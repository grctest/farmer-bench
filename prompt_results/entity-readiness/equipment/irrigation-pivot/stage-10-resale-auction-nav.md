# Stage 10 — Resale, auction and NAV value

**Stage verdict: Fully functional.** Direct sale and all three auction tools price from engine authorities, enforce the lien gate, check bound work orders, and post cash/equipment/gain-loss once; no buyer-supplied price is accepted [S].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| `sell_machine` through `resaleValueAtCondition`/`realisticResaleValueCents` | source-verified | `registry/machinery.ts#sell_machine:548-630`; `machinery.ts#machineSaleQuoteCents:1151-1153`, `#realisticResaleValueCents:305-315` | Pass |
| Auction 3% commission + 15,000¢ transport, 4%/yr age floor 0.4, ±10% noise, 7,500¢ relist | source-verified | `machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#auctionRealisedGrossCents:1195-1248` | Pass |
| Lien-release gate honoured | source-verified | `sell_machine` (`:526-540`); `settle_machine_auction` (`machinery-auction.ts:158-173`); `relist_machine_auction` (`:348-363`); `list_machine_auction` does **not** check (listing is not a transfer) | Pass |
| Cash/receivable/NAV post once | source-verified | single `applyEffects` in sale (`:597-606`) and auction settlement (`machinery-auction.ts:270-279`); `sellMachine(..., cashAlreadyPosted:true)` (`:608-610`) | Pass |
| No buyer price for an installed asset | source-verified | Handlers read `state`/catalog only; `reservePriceCents` is a seller-set gate, not a price feed (`machinery-auction.ts:76-92`) | Pass |
| NAV includes asset and liability | source-verified | `scoring.ts:461-462` machinery bucket, `:658` 0.75 forced-liquidation haircut, `:1176-1177` liquidation basis | Pass |

## Full trace

- **Public tool/action + schema.** `sell_machine` (`machinery`, `sell`, `M/A/E`, `registry/machinery.ts:509-517`), schema `#tools.sell_machine` (`machineId`). `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`machinery-auction.ts:25-35,112-121,318-327`), schemas `#tools.*` (`machineId`, `listingId`, `reservePriceCents`). All in `machineryToolEntries` once (`registry/machinery.ts:634`).
- **Registration/availability.** Phase `M/A/E`; no state predicate; `MACHINE_IN_USE` guard via `boundMachineIds(state.workOrders)`.
- **Handler.** `sell_machine`: lien guard, in-use guard, `machineSaleQuoteCents`, `auctionSettlement`, `machineBookValueCents`, gain/loss entries, one `applyEffects`, `sellMachine`. Auction: status checks (`open`/`relisted`, `not_sold`, closed), lien guard at settlement, `fullConditionValueCents` book basis, `auctionRealisedGrossCents` + `auctionHammerWithReserve` reserve gate, `auctionSettlement` net, one `applyEffects`, machine removal; relist requires `not_sold`, lien, 7,500¢ cash, posts `contractor_expense`/`cash`.
- **Engine mutation.** `state.machinery.machines` filtered; `state.machineAuctions` listing status/`realisedPriceCents`/`relistCostCents`; ledger; `finance.cashCents`.
- **Scheduler/Night caller.** None required for direct sale/auction; scoring reads persisted state at terminal (`season/attempt.ts#terminalSettlementPosting`).
- **Persisted state + invariants.** `MachineAuctionState` bounds in `FOUNDATION_BOUNDS.maxMachineAuctions`; `assertStateInvariants` unique machine ids (`:795-803`), non-negative money (`:896-903`).
- **Observation/alert.** `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`registry/machinery.ts:291-299`); `get_lender_status`/lien release via `enablingTool:'release_lien'` in sale rejections.
- **Ledger/NAV settlement.** One posting per sale; no receivable double count; forced-liquidation basis at terminal.
- **Exact source symbols.** `engine/machinery.ts#resaleValueAtCondition#realisticResaleValueCents#machineSaleQuoteCents#machineBookValueCents#auctionRealisedGrossCents#auctionMeetsReserve#auctionSettlement#machineAgeYears`; `tools/registry/machinery.ts#sell_machine`; `tools/registry/machinery-auction.ts#auctionToolEntries`; `engine/lender.ts#lienSaleGuard`; `engine/scoring.ts#scoreFarmRun#computeDetailedNav#forcedLiquidationNav`.

## Gate assessment

Exposed Pass · Reachable Pass (lien/in-use gates) · Executed Pass · Effective Pass · Observable Pass · Settled Pass · Repeatable Pass (id uniqueness). All **source-verified**.

## Finding links

`IP-09` (economics of the realised price, not the plumbing). All **source-verified**.
