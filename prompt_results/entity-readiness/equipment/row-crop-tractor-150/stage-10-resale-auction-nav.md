# Stage 10 — Resale, auction and NAV value

**Stage verdict:** Functional for both sale outlets and NAV settlement. Evidence `source-verified` / `committed-artifact`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` uses engine quote, nets 3% + 15000¢, lien gate, no buyer price | `tools/registry/machinery.ts#sell_machine:511-632` (lien `:526-540`, quote `:550-552`, settlement data `:617-619`); `engine/machinery.ts#machineSaleQuoteCents:1151-1153`, `#auctionSettlement:1300-1319` | `source-verified` | Effective | Pass |
| `list`/`settle`/`relist_machine_auction` route through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement` | `tools/registry/machinery-auction.ts:25-428`; `engine/machinery.ts#auctionRealisedGrossCents:1195-1248`, `#auctionHammerWithReserve:1271-1288`, `#auctionSettlement:1300-1319` | `source-verified` | Executed / Effective | Pass |
| Auction nets 3% commission + 15000¢ transport | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#auctionSettlement:1312-1318` | `source-verified` | Effective | Pass |
| ~4%/yr depreciation to floor 0.4, ±10% noise | `engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#machineAgeYears:1130-1136`, `:1224-1245` | `source-verified` | Effective | Pass |
| 7500¢ relist, lien-release gate | `machinery.ts#AUCTION_RELIST_COST_CENTS:1115`; `machinery-auction.ts:348-363,381-405`; `engine/lender.ts#lienSaleGuard` | `source-verified` | Reachable | Pass |
| Cash, receivable and NAV post once; no buyer-supplied price | `machinery.ts:559-610`; `machinery-auction.ts:232-295`; `scoring.ts:461-464` (machinery NAV) + `receivables` at `:488`; `ledger.ts#postLedgerEntry:132` | `source-verified` | Settled & durable | Pass |
| Both outlets enforce the same gates | `sell_machine` lien (`:526-540`) + `boundMachineIds` (`:541-547`); auction `list` lien at settle (`:158-173`) + `MACHINE_IN_USE` at `:51-53` | `source-verified` | Effective | Pass |

Source-derived arithmetic (no runtime implication): a 150-hp tractor bought new at 7,000,000¢, condition 100, 0 h, age 0 → `auctionRealisedGrossCents` book 7,000,000 × 1.0 × 1.0 × 1.0 × (1±0.10) = 6,300,000..7,700,000¢; `auctionSettlement` net = gross − 3% − 15,000 ≈ 6,096,000..7,439,000¢. Opening-fleet unit (condition 55, 5800 h → age 5, hoursFactor `1/(1+5800/4000)=0.408`, ageFactor `max(0.4, 1−0.2)=0.8`) realises ≈ `3,800,000 × 0.55 × 0.408 × 0.8 × (1±0.10) ≈ 612,000..748,000¢` gross before commission/transport.

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (`action: sell`, phase `M/A/E`, `machineId`/`machine_id`); `list_machine_auction` (`action: list_auction`, `machineId`, `reservePriceCents`/`reserve_price_cents`); `settle_machine_auction` (`action: settle_auction`, `listingId`/`listing_id`/`id`); `relist_machine_auction` (`action: relist_auction`, `listingId`, optional new reserve) — all closed generated schemas from `input-schema-fallbacks.json#tools.*`.
- **Registration / availability predicate:** `auctionToolEntries` spread once at `tools/registry/machinery.ts:634`; `sell_machine` at `:509-633`; uniqueness asserted at `registry.ts:431-441`; no availability predicates.
- **Handler:** `sell_machine` invoke `machinery.ts:517-630`; `list`/`settle`/`relist` invoke `machinery-auction.ts:35-109,121-315,327-425`.
- **Engine mutation:** removes the machine from `machinery.machines`; updates `machineAuctions` listing status (`open`/`not_sold`/`relisted`/`sold`); posts cash/equipment/gain/loss ledger rows; relist posts 7500¢ `contractor_expense`/`cash`.
- **Scheduler / Night caller:** no Night system settles auctions — settlement is synchronous from the public tool; `applyDeliveryNotices` is unrelated. Bound machines cannot be listed (`boundMachineIds` gate at `machinery-auction.ts:51-53`).
- **Persisted state + invariants:** `machineAuctions`, `machinery.machines`, `ledger.postings`, `finance.cashCents`; `assertStateInvariants` safe-integer money (`invariants.ts:896-905`) and unique ids (`:795`).
- **Observation / alert:** `get_machinery_status` exposes `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents` (`machinery.ts:291-299`); `NEEDS_RELIST` rejection names the next tool (`machinery-auction.ts:138-147`) but is passive in observation (`RC150-007`).
- **Ledger / NAV settlement:** `applyEffects` posts cash debit + equipment credit + gain/loss once (`machinery.ts:559-606`, `machinery-auction.ts:232-279`); scoring includes machinery NAV and receivables (`scoring.ts:461-464,488`), 0.75 forced-liquidation haircut (`scoring.ts:658`).
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE` (dead for leased tractors — `RC150-010`), `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED`, `NEEDS_RELIST`, `AUCTION_CLOSED`, `INSUFFICIENT_CASH`, `VALIDATION_ERROR` leave state unchanged; reserve is caller-supplied but is a floor, not a price; hammer is seeded (`uniform(seed,'machinery.auction',...)` at `machinery.ts:1230-1238`).

## Finding references

- `RC150-010` — leased tractor is not stamped leased, so the auction guard never fires (Medium).
- `RC150-009` — used-mint NAV basis diverges from the sale quote basis (Medium).
- `RC150-007` — `NEEDS_RELIST` passive in observation (Medium).
