# Stage 11 — Resale, auction and NAV

**Stage verdict:** Functional. All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `resaleValueAtCondition` prices from persisted condition and hours | `engine/machinery.ts#resaleValueAtCondition:266-278`, `#fullConditionValueCents:256-263`, `#realisticResaleValueCents:305-315` (hours/age depreciation + 0.25 haircut) | `source-verified` | Effective | Pass |
| Private sale consumes the same condition truth once | `tools/registry/machinery.ts#sell_machine:517-630` → `#machineSaleQuoteCents:1151-1153`; `auctionSettlement:1300-1313`; `sellMachine` removes the asset (`equipment-acquisition.ts:47-68`) | `source-verified` | Settled | Pass |
| Auction: 3% commission + 15,000¢ transport, 4%/yr depreciation with 0.4 floor, ±10% noise, 7,500¢ relist | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`; `#auctionRealisedGrossCents:1195-1248` | `source-verified` | Executed | Pass |
| Auction reserve failure is specific and non-destructive; relist works | `engine/machinery.ts#auctionMeetsReserve:1251-1265`, `#auctionHammerWithReserve:1271-1288`; `tools/registry/machinery-auction.ts:199-223,321-...` | `source-verified` | Recoverable | Pass |
| `postLedgerEntry` posts cash/inventory once | `tools/registry/machinery.ts:559-610`; `tools/registry/machinery-auction.ts:224-...` | `source-verified` | Settled | Pass |
| `scoreFarmRun` counts asset or proceeds, never both | `engine/scoring.ts:461-462` sums `resaleValueCents` of remaining machines; sold machines removed by `sellMachine`; cash posted separately | `source-verified` | Settled | Pass |
| Ledger/collateral and in-use guards on sale | `tools/registry/machinery.ts:526-547` (`lienSaleGuard`, `boundMachineIds`) | `source-verified` | Reachable | Pass |
| Leased set has zero resale basis (no owned asset to sell) | `tools/registry/machinery.ts:793-794` | `source-verified` | Effective | By design; see `BDL-011` for its repair-side effect |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (action `sell`, phase M/A/E, generated schema `machineId`, `dry_run`); `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` in `tools/registry/machinery-auction.ts` (generated schemas `machineId`, `reservePriceCents`, `listingId`).
- **Registration / availability predicate:** `auctionToolEntries` and `sell_machine` single registrations (`tools/registry/machinery.ts:510-633`); no ownership predicate hides a leased machine, but its resale basis is zero.
- **Handler:** `sell_machine.invoke` checks lien and in-use guards, derives gross from `machineSaleQuoteCents`, nets `auctionSettlement`, computes book gain/loss from the equipment ledger, posts one balanced entry, then removes the asset; auction listing/settlement uses engine-derived hammer with reserve.
- **Engine mutation:** one asset removed, `finance.cashCents` recomputed from ledger, `other_income`/`equipment_disposal_loss` posted, listing state updated (`open`/`not_sold`/`relisted`), relist fee posted.
- **Scheduler / Night caller:** none required for sale; auction day derives from state clock; no tick mutation of settled cash.
- **Persisted state + invariants:** unique machine ids (`invariants.ts:795`), bound machine uniqueness (`:842`), integer cents (`:896-904`), ledger cash equality (`:699`).
- **Observation / alert:** `get_machinery_status` reports resale and full-condition value basis; auction listing status and reserve failure reason returned in tool data.
- **Ledger / NAV settlement:** single posting; `scoreFarmRun` reads remaining machinery plus cash; forced-liquidation haircut applies to growing crops/machinery in `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:658`).
- **Callers / rollback / duplicates / units:** no caller-supplied proceeds (caller `price` keys are in `REJECTED_PRICE_ARG_KEYS` for sale paths); `UNKNOWN_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` (names `release_lien`), `MACHINE_IN_USE`, reserve failure return unchanged state. Source-only.

## Finding references

- `BDL-011` — leased machine zero repair/resale basis creates a 1¢ repair quote (Low).
