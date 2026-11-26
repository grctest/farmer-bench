# Stage 11 — Resale, auction and NAV

**Status: Fully functional (source-verified).** Private sale, auction and relist all
read the same persisted condition/hours basis, post cash/inventory once, and remove
the asset so NAV cannot count both asset and proceeds.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition and stable basis | source-verified | `machinery.ts#resaleValueAtCondition` 266-278, `#fullConditionValueCents` 255-263, `#realisticResaleValueCents` 305-315 | pass |
| Auction: 3% + 15,000¢ transport, 4%/yr with 0.4 floor, ±10% noise, 7,500¢ relist | source-verified | `machinery.ts:1107-1123` constants; `#auctionRealisedGrossCents` 1195-1248; `#auctionSettlement` 1300-1319; `machinery-auction.ts:381-404` relist fee | pass |
| Private / auction / relist consume the same condition truth | source-verified | `sell_machine` uses `machineSaleQuoteCents` (`machinery.ts:550`); auction uses `fullConditionValueCents` + `machine.condition` + `engineHours` (`machinery-auction.ts:179-198`); relist keeps the machine unchanged | pass |
| `postLedgerEntry` posts cash/inventory once | source-verified | `machinery.ts:559-606` and `machinery-auction.ts:232-279`; `applyEffects` single `post` effect | pass |
| `scoreFarmRun` counts asset **or** proceeds, never both | source-verified | `scoring.ts:461-462` sums live `machine.resaleValueCents`; both sale paths filter the machine out of `machinery.machines` (`equipment-acquisition.ts:53-67`, `machinery-auction.ts:288-293`); cash proceeds appear once via ledger | pass |
| Leased machine cannot be auctioned | source-verified | `machinery-auction.ts:44-50` checks `machine.leased === true`, but the lease path never stamps `leased` | **fail (SP-03, cross-stage)** |

## Full trace

- **Public tool/action + exact schema.** `sell_machine` (action `sell`, phase `M/A/E`,
  key `machineId`), `list_machine_auction` (`machineId`, `reservePriceCents`),
  `settle_machine_auction` (`listingId`), `relist_machine_auction` (`listingId`,
  optional new `reservePriceCents`). Fallback schemas include these keys.
- **Registration/availability.** `sell_machine` at `machinery.ts:508-633`;
  `...auctionToolEntries` at `machinery.ts:634`; single entries asserted at
  `registry.ts:431-441`; phase `M/A/E`.
- **Handler.** `sell_machine` checks lien and in-use guards (`machinery.ts:526-547`),
  computes `grossCents = machineSaleQuoteCents`, `auctionSettlement(gross)` net,
  books cash/equipment/gain/loss and removes the machine. Auction tools list with
  optional reserve, draw seeded hammer via `machinery.auction` stream, fail visibly
  on reserve (`not_sold`), settle net of commission/transport, or relist for 7,500¢.
- **Engine mutation.** `sellMachine` filters the machine from the fleet; auction
  settle does the same and marks the listing `sold`; relist marks `relisted` and
  accrues `relistCostCents`.
- **Scheduler/Night caller.** none — sale is an interactive tool mutation; no Night
  settlement depends on it.
- **Persisted state + invariants.** `machineAuctions[]` listing status,
  `realisedPriceCents`, `reservePriceCents`, `relistCostCents`; machine removed.
  `assertUniqueIds` over auctions and machines (`invariants.ts:789-845`), ledger cash
  equality (`invariants.ts:697-700`).
- **Observation/alert.** `get_machinery_status` reports `resaleValueCents`,
  `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`
  (`machinery.ts:291-299`); failed reserve returns `reason: 'reserve_not_met'` with
  `relistFeeCents` and the enabling tool is `relist_machine_auction`.
- **Ledger/NAV settlement.** single balanced posting per sale; gain to
  `other_income`, loss to `equipment_disposal_loss`, equipment book credited
  (`machinery.ts:559-606`, `machinery-auction.ts:232-279`). NAV machinery bucket
  excludes sold assets (`scoring.ts:461`).
- **Exact source symbols.** `tools/registry/machinery.ts#sell_machine`;
  `tools/registry/machinery-auction.ts#auctionToolEntries`;
  `engine/machinery.ts#resaleValueAtCondition`, `#machineSaleQuoteCents`,
  `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionMeetsReserve`,
  `#machineBookValueCents`, `#AUCTION_COMMISSION_RATE`, `#AUCTION_TRANSPORT_CENTS`,
  `#AUCTION_RELIST_COST_CENTS`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR`, `#AUCTION_MIN_AGE_FACTOR`;
  `engine/scoring.ts#scoreFarmRun`.
- **Evidence class.** source-verified; no runtime probe.
