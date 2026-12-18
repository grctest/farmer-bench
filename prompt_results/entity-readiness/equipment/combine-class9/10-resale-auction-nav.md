# Stage 10 — Resale, auction and NAV value

**Stage verdict: Partially functional** — sale/auction mechanics are caller-proof and single-posted; the used-unit NAV basis remains defective (C9-01).

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `sell_machine`, `list/settle/relist_machine_auction` wired | `equipment-acquisition.ts#sellMachine`; `machinery-auction.ts` (31,132,390) | source-verified | Confirmed |
| `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement` | `machinery.ts` (506, 580, 1954, 2106) | source-verified | Confirmed |
| Auction nets 3% commission + 15,000¢ transport | `machinery.ts#AUCTION_COMMISSION_RATE = 0.03`, `#AUCTION_TRANSPORT_CENTS = 15000`, `#auctionSettlement` | source-verified | Confirmed |
| ~4%/yr depreciation to 0.4 floor | `machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `#AUCTION_MIN_AGE_FACTOR = 0.4` | source-verified | Confirmed |
| ±10% noise | `machinery.ts#AUCTION_MARKET_NOISE_PCT = 0.1`, `auctionRealisedGrossCents` | source-verified | Confirmed |
| 7,500¢ relist / failed-sale fee once | `machinery.ts#AUCTION_RELIST_COST_CENTS = 7500`; auction handler lines 234–290 | source-verified | Confirmed |
| Lien-release gate honoured | `lender.ts#lienSaleGuard`; sell handler (:1489), auction handlers (:192, :456) | source-verified | Confirmed |
| Cash, receivable and NAV post once; no buyer price | `applyEffects`, `auctionSettlement`, `machineBookValueCents`, `ignoredArgs` echo | source-verified | Confirmed |
| Used NAV basis ~5.22M vs 12.6M price | `realisticResaleValueCents` / `appraisalResaleCents` | source-verified | **Defect C9-01** |

## Complete trace

- **Public tool / schema.** `sell_machine` (`machinery.ts:1460`), `list_machine_auction` (machinery-auction.ts:31), `settle_machine_auction` (:132), `relist_machine_auction` (:390). Price/bid/reserve/transport keys are echoed in `ignoredArgs` (dealerQuote authority); the engine derives gross from `fullConditionValueCents(machine)`.
- **Registration / availability.** Each single registration; auction cannot list a leased machine or one bound to a live work order; lien gate on settle and relist.
- **Handler / engine mutation.** `list_machine_auction` creates a listing with optional engine-governed reserve. `settle_machine_auction` computes `auctionRealisedGrossCents({bookCents: fullConditionValueCents, condition, engineHours, seed, day, machineId, acquisition dates})`, checks `auctionMeetsReserve`, and on success calls `auctionSettlement(gross)` → `{gross, commission, transport, net}`. Failed reserve posts the 7,500¢ fee once (`relistCostCents` stamp) and marks `not_sold`; `relist_machine_auction` reopens at zero extra fee. `sell_machine` prices via `machineSaleQuoteCents` → `realisticResaleValueCents`.
- **Scheduler / Night caller.** Auction settlement is tool-driven (no Night auto-sale); book/resale recomputation `withRecomputedResale` runs on every condition write in the Night machinery pass, so NAV tracks persisted condition.
- **Persisted state / invariants.** `MachineState.resaleValueCents`, `fullConditionValueCents`, `acquisitionYearIndex/Day`; `MachineAuctionState.status`, `reservePriceCents`, `relistCostCents`, `realisedPriceCents`; `invariants-foundation.ts:651–654` validates `relistCostCents`.
- **Observation / alert.** `get_machinery_status` publishes `bookValueCents`, `saleQuoteCents`, `resaleValueCents`, `estimatedAgeYears`, `conditionAtResaleCents`; `NEEDS_RELIST` alert → `relist_machine_auction`; `SALE_REQUIRES_LIEN_RELEASE` → `release_lien`.
- **Ledger / NAV.** Balanced `equipment`/`cash`/`other_income`/`losses` postings once per sale; gain = `max(0, proceeds − bookValue)`; no caller can set the gross.
- **Rejection / rollback.** `UNKNOWN_LISTING`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `UNKNOWN_EQUIPMENT`, `INSUFFICIENT_CASH` — all non-destructive with enabling tools.

## Source-verified arithmetic

- New `combine_class9` sold at condition 100, hours 0: gross book 24,000,000; age 0; noise ±10%; net = gross − 3% − 15,000.
- Used unit bought at 12,600,000 already mints `resaleValueCents ≈ 5,220,000` (C9-01); a subsequent sale prices from that depressed basis, so the acquisition-time ~59% NAV loss is permanent in the score.

See [findings-and-fixes.md#C9-01](findings-and-fixes.md#c9-01--used-purchase-mints-nav-far-below-its-12600000-price).

Back to the [pack index](README.md).
