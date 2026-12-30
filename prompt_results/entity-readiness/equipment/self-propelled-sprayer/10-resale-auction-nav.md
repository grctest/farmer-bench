# 10. Resale, auction and NAV value

## Scope

Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` through `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`. Auction: 3% commission + 15,000¢ transport, depreciation/floor, ±10% noise, 7,500¢ relist fee, lien gate, post-once cash/receivable/NAV, no caller price.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Resale basis | `resaleValueAtCondition(asset, condition)` = `fullConditionValueCents × condition/100`; `realisticResaleValueCents` applies `appraisalResaleCents` (wear = `engineHours/5000` capped 0.6; aging = `ageYears × 0.05` capped 0.4; `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`) and returns 0 for leased kit |
| Direct sale | `sell_machine` (order 45) → gross = `machineSaleQuoteCents` → `auctionSettlement` → proceeds = `netCents`; posts balanced cash/equipment/other_income or loss entry; caller price keys `IGNORED_SELL_MACHINE_PRICE_KEYS` echoed as `ignoredArgs`; refuses leased, lien (`SALE_REQUIRES_LIEN_RELEASE` → `release_lien`), in-use (`MACHINE_IN_USE`), herd-bound, and dirty sprayer (`PRECONDITION_FAILED` → `manage_sprayer clean`) |
| Listing | `list_machine_auction` (order 45.5) → validates `machineId`, rejects leased, in-use, herd-bound, lien (lien gate); stores listing with optional reserve; `machineAuctions` bounded |
| Valuation authority | `machineryAuctionQuoteFor`: `bookCents = fullConditionValueCents(machine)`; `navMarkCents = persisted resaleValueCents` (fallback `machineSaleQuoteCents`); `auctionRealisedGrossCents` (book × condition × appraisalResaleCents × noise) is capped at `navMarkCents × 1.10`; `auctionSettlement(gross)` = 3% commission + 15,000¢ transport |
| Noise | `AUCTION_MARKET_NOISE_PCT = 0.1`, drawn ±10% on the `machinery.auction` stream keyed by seed/day/year/machineId |
| Settlement | `settle_machine_auction` (order 45.6): `auctionMeetsReserve(gross, reserve)` decides; sold → proceeds (`netCents`) booked balance; not_sold → posts once-only 7,500¢ `AUCTION_RELIST_COST_CENTS` (once-key + `relistCostCents` stamp) and `MACHINE_AUCTION_UNSOLD` notice |
| Relist | `relist_machine_auction` (order 45.7): only `not_sold`; no second fee (`relistFeeCents: 0`); optional new reserve; lien checked again |
| Lien gate | `lienSaleGuard(programsState.applications, machineId)` called by `sell_machine`, listing, settlement and relist; money-path refusal `SALE_REQUIRES_LIEN_RELEASE` names `release_lien` |
| Cash/NAV post once | settled sale removes machine and credits cash; `accountBalanceCents`; gain/loss to `other_income` / `equipment_disposal_loss`; NAV reads `resaleValueCents` (machinery bucket) so the asset cannot be double-counted after removal |
| Legacy constants | `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04`, `AUCTION_MIN_AGE_FACTOR = 0.4`, `AUCTION_HOURS_SCALE = 4000` are exported but no longer read by `auctionRealisedGrossCents` (which uses `appraisalResaleCents`) |
| Observation | `get_machinery_status` publishes `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents`, lease flags |

## Gate verdicts

- **Exposed**: yes — all four tools registered once.
- **Reachable**: yes — with a delivered/unbound machine and a release marker if pledged.
- **Executed**: yes — handlers quote engine-derived amounts, ignore caller price, and post ledger.
- **Effective**: yes — machine removed, cash credited, NAV drops, commission/transport charged.
- **Observable/recoverable**: yes — `SALE_REQUIRES_LIEN_RELEASE`, `NEEDS_RELIST`, `AUCTION_CLOSED`, `MACHINE_IN_USE`.
- **Settled/durable**: yes — ledger + `machineAuctions` persisted; invariants.
- **Repeatable/economical**: static only.

## Stage verdict

**Partially functional (static)**: the auction/settlement loop is complete and caller-proof, but the used-equipment NAV basis (SP-01) values a used sprayer far below its purchase price, and the prompt's published age curve no longer matches the live curve.

## Findings

- **SP-01 (Medium)** — used NAV basis below paid price.
- **Legacy auction-age constants (Low)** — 4%/yr / 0.4 floor constants are no longer the live hammer curve.
- **Auction relist fee note** — the current implementation charges the 7,500¢ failed-sale fee once at the failed settlement (not on every relist), which matches the current `lat.md`/tool description; this differs from the prompt's "charge to relist" wording but is self-consistent.

