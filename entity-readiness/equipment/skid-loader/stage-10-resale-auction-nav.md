# Stage 10 — Resale, auction and NAV value

**Stage verdict:** Partially functional. Sell/auction/relist paths are engine-priced, settle cash and NAV once, honour lien release and reserve, and apply all documented auction economics. Defects: leased machines are not stamped `leased`, so the auction exclusion is dead (`SL-005`), and used-unit acquisition mints resale without the realistic basis (`SL-007`). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `sell_machine` at engine quote, no buyer price | `tools/registry/machinery.ts#sell_machine:511-631` (`machineSaleQuoteCents` `:550`, `auctionSettlement` `:551`); `engine/machinery.ts#machineSaleQuoteCents:1151-1153` | source-verified | Effective | Pass |
| `list` / `settle` / `relist` auction wired once | `tools/registry/machinery-auction.ts#list_machine_auction:29-110`, `#settle_machine_auction:115-316`, `#relist_machine_auction:321-427` | source-verified | Exposed / Executed | Pass with `SL-005` |
| 3% commission + 15,000¢ transport | `engine/machinery.ts#AUCTION_COMMISSION_RATE:1107`, `#AUCTION_TRANSPORT_CENTS:1109`, `#auctionSettlement:1300-1319` | source-verified | Settled | Pass |
| ~4%/yr depreciation to 0.4 floor, ±10% noise | `engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR:1121`, `#AUCTION_MIN_AGE_FACTOR:1123`, `#AUCTION_MARKET_NOISE_PCT:1112`, `#auctionRealisedGrossCents:1195-1248` (`:1224-1245`) | source-verified | Effective | Pass — age proxied by engine hours (`#machineAgeYears:1130-1136`, 1000 h/yr) |
| 7,500¢ relist fee | `engine/machinery.ts#AUCTION_RELIST_COST_CENTS:1115`; `machinery-auction.ts:381-413` | source-verified | Settled | Pass |
| Lien-release gate on every sale outlet | `engine/lender.ts#lienSaleGuard`; `machinery.ts:526-540` (`SALE_REQUIRES_LIEN_RELEASE`, `release_lien` hint); `machinery-auction.ts:158-173,348-363` | source-verified | Effective | Pass |
| Cash, receivable/NAV post once; no buyer price | `applyEffects` postings at `machinery.ts:559-606`, `machinery-auction.ts:232-279`; `scoring.ts:461-462` | source-verified | Settled / Durable | Pass |
| Leased machine cannot be auctioned | `machinery-auction.ts:44-50` checks `machine.leased === true`; lease mint at `tools/registry/machinery.ts:785-811` has no `leased` key | source-verified | Effective | **Fail** (`SL-005`) |

## Full end-to-end trace

- **Public tool / exact schema:** `sell_machine` (`action: sell`, `phase: M/A/E`, schema `machineId`); `list_machine_auction` (`action: list_auction`, `phase: M/A/E`, schema admits `machineId`, `reservePriceCents`/`reserve_price_cents`); `settle_machine_auction` (`action: settle_auction`, schema `listingId`/`listing_id`/`id`); `relist_machine_auction` (`action: relist_auction`, schema `listingId` + optional new reserve); `get_machinery_status` and `get_auction_status`/quotes. All keys present in `input-schema-fallbacks.json` per tool. Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `auctionToolEntries` spread once at `tools/registry/machinery.ts:634`; three unique names (`registry.ts:432-441`); `providerVisibleTools:520-522` exposes them; no placeholder shadows.
- **Handler:** `sell_machine` checks lien and `boundMachineIds` (`MACHINE_IN_USE`), derives gross via `machineSaleQuoteCents`, nets settlement, computes gain/loss against `machineBookValueCents`, posts ledger, removes asset via `sellMachine` with `cashAlreadyPosted: true`. `settle_machine_auction` checks listing status, lien, engine hammer with reserve (`auctionHammerWithReserve:1271-1288`), records `not_sold` or posts sale and removes the machine. `relist_machine_auction` charges 7,500¢ and flips `not_sold` → `relisted`.
- **Engine mutation:** `state.machinery.machines` (filter), `state.machineAuctions` listing status/realised price, `state.ledger` postings, `state.finance.cashCents`.
- **Scheduler / Night caller:** sale/auction are synchronous tool mutations; no Night dependency except `machineryLeaseNight` for lease payments (`finance/obligations-night.ts`) and notice delivery (`machinery-system.ts:312-314`).
- **Persisted state + invariants:** unique machine ids and auctions bounded by `FOUNDATION_BOUNDS.maxMachineAuctions` (`machinery-auction.ts:66-75`); invariant hub checks money bounds and ids (`invariants.ts:795,896-906`); `assertStateInvariants` runs on persisted reads (`code-quality-improvements.md`).
- **Observation / alert:** `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears` (`machinery.ts:291-299`); auction quote tool points at `list_machine_auction` (`tools/registry/quotes.ts:448`); `observe-views.ts:549` names `settle_machine_auction`.
- **Ledger / NAV settlement:** one balanced posting per sale; `auctionSettlement` applied to private sale and auction alike; machinery bucket in NAV (`scoring.ts:461-462,549,571`); forced-liquidation haircut `machinery: 0.75` (`scoring.ts:658`) is separate and applies at terminal basis.
- **Callers / rollback / duplicates / units:** `auctionRealisedGrossCents` has live callers in settle tool (`:180,189`); `auctionSettlement` live in sell/auction/structure sale; reserve caller-supplied is a seller constraint, not a price; all integer cents; rejection codes return unchanged state. Runtime re-probe not performed.

## Finding references

- `SL-005` (High) — `leased` stamp missing; `LEASED_MACHINE` guard unreachable.
- `SL-007` (Medium) — used-unit initial resale not on the realistic basis.
- `SL-012` (Low) — catalog/fallback diesel-price drift (adjacent economics, stage 5).
