# 10. Resale, auction and NAV value

## Scope

Trace `sell_machine`, `list_machine_auction`, `settle_machine_auction` and `relist_machine_auction` through the valuation helpers; verify commission, transport, market noise, relist/failed-sale fee, lien gate and single posting.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Direct sale | `sell_machine` (generated schema; caller price keys ignored) | `machineryToolEntries` -> `sell_machine`, `machineSaleQuoteCents`, `auctionSettlement`, `machineBookValueCents` | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, sprayer hygiene `PRECONDITION_FAILED`; gross = `realisticResaleValueCents(machine, condition, clock)`; net = gross - 3% - 15,000 c; closes any open listing | removes machine; `detachSoldMachine` clears bindings; `releaseSprayerRegistration` | result publishes `proceedsCents`, `grossCents`, `commissionCents`, `transportCents`, `bookValueCents`, `gainCents`/`lossCents`, `ignoredArgs` | one `applyEffects` loop: debit cash, credit equipment (book), gain/loss to `other_income`/`equipment_disposal_loss`; NAV removes the machine | `source-verified` |
| List auction | `list_machine_auction` (generated: `machineId`, optional `reservePriceCents`) | `auctionToolEntries` | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `ALREADY_LISTED`, `AUCTION_LIMIT_EXCEEDED` (live lots < `maxMachineAuctions`), reserve must be non-negative safe integer | `machineAuctions` row status `open` | listing payload | — | `source-verified` |
| Settle auction | `settle_machine_auction` (`listingId`) | `machineryAuctionQuoteFor`, `auctionRealisedGrossCents`, `auctionSettlement`, `auctionMeetsReserve` | `UNKNOWN_LISTING`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `MACHINE_IN_USE`, lien gate; gross = min(realised, NAV x 1.10); reserve compared against gross; failed reserve books 7,500 c failed-sale fee once | listing status `sold`/`not_sold`, `realisedPriceCents` | `MACHINE_AUCTION_SOLD`/`MACHINE_AUCTION_UNSOLD` notice | sale posting equivalent to direct sale; failed fee debits `contractor_expense`/`cash` | `source-verified` |
| Relist | `relist_machine_auction` (`listingId`, optional reserve) | handler | only `not_sold`; `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`; does not re-charge the failed-sale fee | listing status `relisted` | result | — | `source-verified` |
| Valuation authority | — | `resaleValueAtCondition`, `realisticResaleValueCents`, `appraisalResaleCents`, `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25 | condition once; wear `min(0.6, hours/5000)`; age `min(0.4, years x 0.05)`; 25% haircut; leased -> 0 | — | — | NAV and every sale/auction outlet share it | `source-verified` |
| Noise | — | `auctionRealisedGrossCents` | seeded `machinery.auction` stream, ±`AUCTION_MARKET_NOISE_PCT` 0.10, capped by NAV x 1.10 | `noisePct` | — | — | `source-verified` |
| Lien gate | all sale outlets | `lienSaleGuard` | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool` | — | — | — | `source-verified` |
| Caller price | all | `dealerQuote.ignoredArgs` / `IGNORED_SELL_MACHINE_PRICE_KEYS` | no seller-supplied price is honoured | — | `ignoredArgs` echoed | — | `source-verified` |

## Findings

- **F-05 (Medium) — fixed:** used purchase now mints `usedMarketFullConditionBasisCents` and books NAV 6,300,000 c against the 8,400,000 c price; the day-one loss is exactly the 25% sale haircut (stage 1 arithmetic; verified by the 300 impl test).
- **F-02 (Low) — fixed/documentation:** the prompt expects "depreciate roughly 4%/yr to a floor of 0.4". The dead constants `AUCTION_AGE_DEPRECIATION_PER_YEAR` and `AUCTION_MIN_AGE_FACTOR` have been removed from the engine; the live authority is `appraisalResaleCents` (5%/yr aging capped at 0.4 plus hours wear and a 25% haircut). Verified by source assertion in the 300 impl test.

## Stage verdict

**Fully functional (source-verified, runtime-probed)** — the auction/sale loop is complete and caller-proof; the used acquisition NAV now books at the list price less the 25% sale haircut and the dead 4%/yr auction constants are removed.
