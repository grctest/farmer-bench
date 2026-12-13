# Gate 8 - Valued and refused correctly

Every sale/donation/feed outlet must consume the same grade, moisture, mycotoxin and
safety truth; no caller label may upgrade a lot.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `sell_product`, `sell_spot`, contract delivery, `donate`, feed diversion |
| Registration/availability predicate | Inventory lot with positive quantity |
| Handler | `spotQuoteForLot`, `sellSpotLot`, `buildSettlementTicket`, `lotConsumptionBlock` |
| Engine mutation | Consumes lot quantity and value; posts cash/receivable |
| Scheduler/Night caller | Market system
| Persisted state | Inventory, ledger, receivables |
| Observation/alert | Quote, grade discounts, refusal codes |
| Recovery action | Dry, clean, re-grade |
| Buyer/disposal gate | `settledLotPriceCents` + `cropQualityRefusal`; sample-grade cap; mycotoxin/heat damage; traceability; donation uses the same consumption gate |
| Ledger/NAV settlement | `postLedgerEntry`; elevator ticket
| Exact source symbol | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (:474); `src/farmbench/engine/markets.ts#spotQuoteForLot` (:852), `#sellSpotLot` (:940); `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Evidence class | source-verified |

## Assessment

**Pass.** One quote/consumption authority prices the lot from persisted moisture, grade and refusal reason, and caller price/grade arguments cannot upgrade it (`lat.md/crops.md#Engine-authoritative settlement`). Donation runs the same consumption gate rather than a weaker one; there is no separate feed-diversion outlet for corn grain. One caveat belongs to C-02: the missing harvest-window gate lets a mature stand be combined in a later year, which feeds an older, wetter or drier lot into the same pricing - the pricing itself remains correct.
