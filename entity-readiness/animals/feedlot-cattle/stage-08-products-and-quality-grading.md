# Stage 8 — Products and quality grading

**Stage verdict: Not functional (for grade).** Live weight is priced at 210¢/lb through catalog-backed outlets, but no beef carcass grade is ever assigned: the grading helper computes only a welfare/weight adjustment, and the only carcass-lot minter hard-codes `grade: 'A'`.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `graded-carcass` catalog price 210¢/lb | source-verified | `src/farmbench/catalog/data/products/livestock.json` (`graded-carcass.base_price`) | — |
| `processorDeliveryAcceptance` gates weight/welfare/quarantine/withdrawal | source-verified | `src/farmbench/engine/livestock-processing.ts:623-665` | — |
| `processorDeliveryAcceptance` assigns a grade | source-verified (absence) | Returns `{accepted, priceMultiplier, reasons, nextSlotDay}` only (`:615-620,659-664`) | FL-02 |
| `process_livestock` mints graded-carcass lot | source-verified | `src/farmbench/tools/registry/animal-care.ts:897-929` | — |
| Lot grade is state-derived | source-verified (absence) | `grade: 'A'` literal at `animal-care.ts:927` regardless of weight/ration/health | FL-02 |
| Grade memory / grass-only lower grade | source-verified (absence) | No grade writer in engine for feedlot; `GRADE_MULTIPLIERS['A']=1` `market-sale-paths.ts:22-37` | FL-02 |
| Caller cannot override weight/grade/price | source-verified | `PRODUCT_PRICE_ARGS` rejected `registry-livestock-sales.ts:156-166,282-295`; `ignoredArgs` for `minWeightKg/maxWeightKg/dailyCapacityHead` `registry-livestock-depth.ts:552-556`; `markets.ts:1096-1108` | — |

## Full trace

- **Public tool / exact schema.** `process_livestock` (`tools/registry/animal-care.ts:775-782`, domain `livestock`, phases `M/A/E`, `available: livestock.length>0`) with `herdId`, `headCount`, `product`; `send_to_processing` (`tools/registry/markets.ts:930-935`, domain `markets`, phases `M/A/E`) with `species`, `headCount`, `pickupDay`; `sell_product` (`markets.ts:540`) with `product`, `qty`, `inventoryLotId`. Schemas are generated fallback with `product`, `headCount`, `quantityKg`, `lotId`, `pickupDay` admitted (`input-schema-fallbacks.ts:422-571`).
- **Registration / availability.** Each tool registered exactly once; `LIVESTOCK_ONLY_TOOLS` includes `sell_product` and `send_to_processing` (`tools/registry.ts:485-495`) so they require the `livestock` domain.
- **Dispatcher path.** `invokeTool` → validate → normalize → handler; caller price args rejected before catalog lookup.
- **Handler.** `process_livestock` `animal-care.ts:783-943`: validates species/product against `animal.products` (`:818-828`), authoritative gate (`:840-871`), computes quantity/value via `livestockProductLotAmounts` (`:872-880`, `engine/animal-enterprises.ts:110-145`: `quantity = head × avgWeightKg / 0.453592` for `lb` price unit, `valueCents = 210 × quantity`), removes head, posts `inventory` debit/`livestock` credit (`:898-914`), appends lot with literal `grade:'A'` (`:921-928`). `send_to_processing` `markets.ts:936-1228`: gate, weight bounds, acceptance, transport settlement, receivable + scheduled pickup, no grade.
- **Engine mutation.** `removeHeadAndValue` (`livestock-value.ts`) adjusts herd book value; `sellLivestockProduct` applies `gradeMultiplier(lot.grade)` (`registry-livestock-sales.ts:407-430`) and catalog base price; `processorDeliveryAcceptance` price multiplier from `welfarePremiumMultiplier` and weight penalty only (`livestock-processing.ts:654-658`).
- **Scheduler / Night caller.** `settleDueProcessing` (`engine/market-system.ts:764-809`) called by `createMarketSystem.run` at `:255`, posts `receivables`→`cash` on pickup day; processor-pickup misses handled in `createLivestockSystem` (`livestock.ts:599-655`).
- **Persisted state + invariants.** `inventory[]` lot with `grade`, `unit:'lb'`, `quantity`, `valueCents`; `scheduled[]` processing item; `herd` head/value; `extendedSystems.processorDeliveryUsage`. Invariants require integer quantities (`invariants.ts:910-915`) and ledger balance.
- **Observation / alert.** `get_herd_status` shows `avgWeightKg`; `sell_product` result data reports `productQualityMultiplier`; no grade readout for feedlot lots beyond the literal `'A'`. `get_quotes` publishes `GRADE_DISCOUNTS` but no beef grade ladder.
- **Ledger / NAV.** Processing posts inventory/livestock; sale posts cash/receivables through `sellLivestockProduct`; scored via `receivables` at par and `inventory` haircut (`scoring.ts:488,661`).
- **Exact symbols.** `processorDeliveryAcceptance` `engine/livestock-processing.ts:623`; `process_livestock` `tools/registry/animal-care.ts:775`; `grade:'A'` `:927`; `livestockProductLotAmounts` `engine/animal-enterprises.ts:110`; `gradeMultiplier` `engine/market-sale-paths.ts:208`; `sellLivestockProduct` `tools/livestock/registry-livestock-sales.ts:258`; `send_to_processing` `tools/registry/markets.ts:930`.
- **Evidence class:** source-verified, including absence of any grade writer for `feedlot`.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All three outlets registered once. |
| Reachable | Pass | Herd + gate prerequisites; caller price/weight overrides ignored. |
| Executed | Pass | Lots/receivables persist and settle. |
| Effective | **Fail** | Grade never varies; grass-only and health do not reach grade. |
| Observable & recoverable | Pass | Reject codes specific; no grade escalation path needed because grade fixed. |
| Settled & durable | Pass | Receivable/cash post once via Night market system. |
| Repeatable & economical | Partial | Weight-based value repeatable; grade-based price differentiation impossible. |
