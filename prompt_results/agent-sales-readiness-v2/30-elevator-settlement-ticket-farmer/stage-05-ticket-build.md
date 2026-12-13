# Stage 5 - Ticket build

**Question:** is `buildSettlementTicket` called by the settle tool with the real lot, not a fabricated one?

**Answer:** yes. The ticket is built from the same lot-derived arithmetic that posts cash, and its net is reconciled against the ledger before the sale is persisted.

## What works (source-verified)

- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:929-1043`) is called at `src/farmbench/tools/registry/logistics.ts:1982` with values derived from the actual lot and settlement:
  - `quantityBu: quantity` (the lot quantity or a partial requested quantity, `logistics.ts:1604-1607`),
  - `priceCentsPerBu: max(marketPriceCents, priceBeforeCertification)` (`:1881-1884`),
  - `certificationPremiumCents` (`:1866-1870`),
  - `shrinkQuantityBu` from `elevatorScaleShrink` (`:1661-1678`),
  - `dryingFeeCents` net of any drying already paid (`:1633-1660`),
  - `gradeDiscountCents` (residual, `:1885-1894`),
  - `crackedDockageCents` (`:1812-1816`),
  - `inspectionDockageCents` (`:1871`),
  - `queueCostCents` (`:1946`).
- The ticket exposes every line and `netCents` is the line sum floored at zero, never a separately rounded figure (`elevator.ts:923-1043`).
- `settlementCashReconciliation` (`elevator.ts:1202-1212`) is used at `logistics.ts:1988-2007`; any variance returns `SETTLEMENT_RECONCILIATION_FAILED` with the unchanged pre-call state, so an unverified amount is never credited.
- All inputs are whole non-negative cents, asserted by the builder (`elevator.ts:932-968`).

## What is broken or missing for an agent

1. **The ticket's `gross` is a synthetic price, not the quote or the paid price (F30-07).** `ticketPriceCentsPerBu = max(market, priceBeforeCertification)` (`logistics.ts:1881-1884`). When the buyer pays a premium, the gross line is the paid price; when the grade or reputation lowers the price, the gross line stays at the raw market and the residual lands in `grade_discount`. The ticket is internally consistent but does not show the market price, the grade haircut and the counterparty adjustment separately.
2. **Declared line items are never produced (F30-08).** `SettlementTicketInput` declares `mixingDockageCents`, `mycotoxinDockageCents`, `handlingCents` and `freightCents` (`elevator.ts:894-901`) and the builder prints those lines (`:957-962`), but the live settle input (`logistics.ts:1971-1981`) supplies none of them. `handlingFeeCents` (`elevator.ts:67-78`) has no caller; the haul completion computes the fee inline from the same constant (`src/farmbench/engine/crop-haul.ts:103-105`, posted at `:563-572`), and freight is posted by `haul_load` (`logistics.ts:1238-1254`). `lat.md/finance.md` line 83 nevertheless says tickets carry handling-fee and freight lines.
3. **The ticket net reconciles to settlement cash only, not to the whole elevator loop.** Handling and freight have already left cash at haul time, so the ticket cannot answer "what did this load net me end to end" even though the prompt's economic lens is the full loop.
4. **A `sample`-grade lot can fail reconciliation after any standing change (F30-02).** `sellSpotLot` overrides the caller price with `spotQuoteForLot` when `effectiveGradeForLot(lot) === 'sample'` (`src/farmbench/engine/markets.ts:1031-1038`), while the ticket is built from `priceBeforeCertification`, which already carries `applyReputationTermsToSettlement` (`logistics.ts:1808-1811`). At score 51 the ticket net exceeds posted cash by about one cent per paid bushel, and the tool returns `SETTLEMENT_RECONCILIATION_FAILED` with no state change.

## How to fix

- Build the ticket from one price authority: pass the exact `settlementPriceCents` `sellSpotLot` will use (or have `sellSpotLot` return it) and itemise the market quote, grade haircut, buyer terms and premium as separate lines.
- Populate or delete the unused line inputs. If the ticket is meant to be a full-loop receipt, pass `handlingCents` and `freightCents` from the haul records and keep them out of the cash reconciliation; if not, delete the fields and correct `lat.md/finance.md`.
- Route the haul handling fee through `handlingFeeCents` so the published helper is the single authority it claims to be.
- Fix the `sample` override mismatch (F30-02): either reconcile against the price actually settled, or pass the ticket price into `sellSpotLot` as the authoritative quote for the same lot.

## Evidence

- Source symbols: `buildSettlementTicket`, `settlementCashReconciliation`, `SettlementTicketInput`, `handlingFeeCents`, `sellSpotLot`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1411`) -> `buildSettlementTicket` (`:1982`) -> `settlementCashReconciliation` (`:1991`) -> `persistElevatorSettlement` (`:2008`); sale: `:1904` -> `sellSpotLot` (`markets.ts:940`).
- No dispatcher probe was run; the ticket-vs-cash argument is a source and arithmetic argument.
