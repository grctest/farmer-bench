# Stage 10 — Resale, auction and NAV value

**Stage verdict:** Functional. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` uses engine quote, no buyer-supplied price | `tools/registry/machinery.ts#sell_machine:509-633`: `grossCents = machineSaleQuoteCents(machine)` `:550`; `engine/machinery.ts#machineSaleQuoteCents:1151-1153` → `realisticResaleValueCents:305-315` | `source-verified` | Effective | Pass — no `price` argument in the schema; name `sell_machine` admits only `machineId`/`machine_id` |
| `list_machine_auction` / `settle_machine_auction` / `relist_machine_auction` | `tools/registry/machinery-auction.ts#auctionToolEntries:25-428` (list `:29-110`, settle `:115-316`, relist `:321-427`) | `source-verified` | Exposed / Executed | Pass — one entry each; `LEASED_MACHINE`, `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED`, `NEEDS_RELIST` guards |
| 3% commission + 15,000¢ transport; 4%/yr depreciation to 0.4 floor; ±10% noise; 7,500¢ relist | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#AUCTION_RELIST_COST_CENTS:1115`, `#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`; `#auctionRealisedGrossCents:1195-1248` (hours factor `:1225`, age factor `:1226-1229`, noise `:1237-1238`); `#auctionSettlement:1300-1319`; relist posting `machinery-auction.ts:388-405` | `source-verified` | Effective | Pass |
| Lien-release gate on every sale outlet | `engine/lender.ts#lienSaleGuard:562`; `tools/registry/machinery.ts:526-539`, `tools/registry/machinery-auction.ts:158-173,348-363`; `release_lien` tool `tools/registry/finance-credit.ts:618`; `COVENANT_COLLATERAL_SALE_MARKER` stamped on refusal | `source-verified` | Reachable / Recoverable | Pass — all three outlets refuse with `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool: release_lien` |
| Starting 5,500,000 consumed by NAV | `catalog/data/equipment.json#starting_fleet` value; `engine/scenario.ts:356-364` derives `fullConditionValueCents=3,300,000` with factor 0.6; `engine/machinery.ts#fullConditionValueCents:255-263`; `engine/scoring.ts:461-462` sums `machine.resaleValueCents` | `source-verified` | Settled | Pass — no hard-coded notice value; CHANGELOG:40 confirms the condition-reflective opening basis |
| Cash / receivable / NAV post once | `tools/registry/machinery.ts:559-610` and `machinery-auction.ts:232-295` each build one balanced `applyEffects` posting and remove the asset once with `sellMachine(...,{cashAlreadyPosted:true})`; `engine/ledger.ts#postLedgerEntry:132` | `source-verified` | Settled / Durable | Pass — `finance.cashCents` recomputed from ledger; gain/loss accounts balanced |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (`action: sell/list_auction/settle_auction/relist_auction`, `phase: M/A/E`, generated closed schemas from `tools/input-schema-fallbacks.json` admit `machineId`/`machine_id`, `listingId`/`listing_id`/`id`, `reservePriceCents`/`reserve_price_cents` — reserve is the seller's floor, not a buyer price).
- **Registration / availability predicate:** `sell_machine` in `machineryToolEntries:509-633`; auction entries spliced at `:634`; uniqueness `tools/registry.ts:432-441`; `providerVisibleTools:520-522`; no availability predicate.
- **Handler:** `sell_machine.invoke` (`tools/registry/machinery.ts:517-631`); auction handlers (`tools/registry/machinery-auction.ts:35-427`).
- **Engine mutation:** asset removed from `state.machinery.machines`, listing status transitions `open → not_sold → relisted → sold`, `realisedPriceCents`/`relistCostCents` persisted; `applyEffects` recomputes cash.
- **Scheduler / Night caller:** sale/auction are synchronous tool actions; no scheduler dependency; ledger & NAV survive the next tick via `engine/tick.ts:99-105`.
- **Persisted state + invariants:** `state.machineAuctions`, `state.machinery.machines`, `state.ledger`, `state.finance.cashCents`; invariants per `invariants.ts:789-842,896-905`.
- **Observation / alert:** `get_machinery_status` exposes `resaleValueCents`, `saleQuoteCents`, `bookValueCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`tools/registry/machinery.ts:291-299`); auction data returned in each result.
- **Ledger / NAV settlement:** one posting per sale with `cash`, `equipment`, `other_income`/`equipment_disposal_loss`; scoring machinery bucket `engine/scoring.ts:461-462,549,571`.
- **Callers / rollback / duplicates / units:** `auctionSettlement` has four callers; `auctionRealisedGrossCents` has two; rejections return unchanged state (except the covenant marker on lien refusal); all money safe integers via `Number.isSafeInteger` guards in the helpers.

## Finding references

- `CC7-005` — used-unit acquisition basis skips hours/age haircut, so the basis that resale/auction later consume is overstated (Medium; stage 1).
