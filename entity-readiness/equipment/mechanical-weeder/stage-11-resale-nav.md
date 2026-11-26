# Stage 11 — Resale, auction and NAV

**Gate result: Fully functional** (source-verified), with one Low reporting inconsistency (MW-25-15). All three outlets consume the same persisted condition/hours truth and NAV counts asset-or-proceeds once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `resaleValueAtCondition` prices from persisted condition and hours | `resaleValueAtCondition` (`engine/machinery.ts#resaleValueAtCondition`, 266-278) uses `fullConditionValueCents` and clamped condition; `realisticResaleValueCents` (`#realisticResaleValueCents`, 305-315) adds hours/age depreciation and the 0.25 haircut via `appraisalResaleCents` (`engine/transaction-friction.ts:127-146`); `machineSaleQuoteCents` (`#machineSaleQuoteCents`, 1151-1153) is the handler's gross. | SV |
| Auction: 3% + 15000¢ transport, 4%/yr with 0.4 floor, ±10% noise, 7500¢ relist | `AUCTION_COMMISSION_RATE = 0.03` (`machinery.ts:1107`), `AUCTION_TRANSPORT_CENTS = 15000` (`1109`), `auctionSettlement` (`#auctionSettlement`, 1300-1319); `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4` (`1121-1123`), `auctionRealisedGrossCents` (`#auctionRealisedGrossCents`, 1195-1248) with `AUCTION_MARKET_NOISE_PCT = 0.1` (`1112`) on the `machinery.auction` RNG stream; `AUCTION_RELIST_COST_CENTS = 7500` (`1115`, posted at `tools/registry/machinery-auction.ts:388-400`). | SV |
| Private sale, auction and relist share condition truth | `sell_machine.invoke` uses `machineSaleQuoteCents(machine)` (`tools/registry/machinery.ts:550-552`); `settle_machine_auction.invoke` uses `fullConditionValueCents(machine)` + `machine.condition`/`engineHours` (`machinery-auction.ts:179-198`); `relist_machine_auction` preserves the listing's machine and reserve (`364-380`). | SV |
| Cash and inventory/asset posted once | `applyEffects` equipment/cash/gain/loss entries (`machinery.ts:559-606`); auction equivalent (`machinery-auction.ts:232-279`); `sellMachine` removes the asset with `cashAlreadyPosted: true` (`equipment-acquisition.ts:47-68`); ledger/cash equality checked by `assertStateInvariants`. | SV |
| NAV counts asset or proceeds, never both | `scoreFarmRun` sums surviving `machine.resaleValueCents` (`scoring.ts:461-464`) and cash from the ledger; after sale the machine is removed, so no double count. Forced-liquidation machinery haircut 0.75 (`scoring.ts:656-678`); `terminalSettlementPayout` posts forced-liquidation payouts (`lat.md/scoring.md`). | SV |
| **Reporting inconsistency** | `settle_machine_auction` gates on `auctionHammerWithReserve` (gross vs reserve, `machinery-auction.ts:189-222`) but returns `reserveMet: auctionMeetsReserve(settlement.grossCents, listing.reservePriceCents)` at `304-306`, i.e. net-of-fee proceeds vs reserve → MW-25-15. | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `sell_machine` (action `sell`, keys `machineId`/`machine_id`); `list_machine_auction` (`reservePriceCents`/`reserve_price_cents`); `settle_machine_auction` (`listingId`/`listing_id`/`id`); `relist_machine_auction` (same plus optional new reserve); all phase `M/A/E`, domain `machinery`, closed generated schemas from `input-schema-fallbacks.json`. |
| Registration / availability predicate | Auction entries spread into `machineryToolEntries` (`tools/registry/machinery.ts:634`); guards: `LEASED_MACHINE`, `MACHINE_IN_USE`, `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED`, `SALE_REQUIRES_LIEN_RELEASE`, listing-state checks. |
| Handler | `sell_machine.invoke` (`machinery.ts:517-631`); `list/settle/relist` (`registry/machinery-auction.ts:35-428`). |
| Engine mutation | Remove machine from `state.machinery.machines`; append/update `machineAuctions` listing with status `open`/`not_sold`/`sold`/`relisted`; post ledger entries and update `finance.cashCents`. |
| Scheduler / Night caller | No Night system settles auctions; all four are synchronous tool calls. This is intentional (agent-driven disposal). |
| Persisted state / invariants | Auction listing ids `MA-${machineId}-${clock.ticks}`; unique listing/machine ids and non-negative cash/values checked by `assertStateInvariants`. |
| Observation / alert | `get_machinery_status` publishes `saleQuoteCents`, `conditionAppliedCents`, `bookValueCents`, `fullConditionValueCents`, `estimatedAgeYears` (`machinery.ts:291-299`); `get_nav_breakdown` exposes machinery NAV (`tools/registry/observability.ts:558+`). |
| Ledger / NAV settlement | Balanced `cash`/`equipment`/`other_income`/`equipment_disposal_loss` postings; NAV machinery bucket after sale is zero for that asset. |
| Source symbols | `machinery.ts#resaleValueAtCondition`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#machineSaleQuoteCents`; `registry/machinery.ts#sell_machine`; `registry/machinery-auction.ts#auctionToolEntries`; `scoring.ts#scoreFarmRun`, `#FORCED_LIQUIDATION_HAIRCUTS`. |

## Gate assessment

- All seven gates pass at source level for the disposal loop; the only defect is a misleading `reserveMet` data field (Low), not state corruption.
- No fixed-seed outlet comparison was run; the verdict is about wiring and state truth, not realized price profitability.

**Evidence class: source-verified.**
