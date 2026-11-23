# Stage 5 — Settlement ticket

The agent needs to know that the grade haircut is actually applied to cash or receivables and that the visible settlement ticket reconciles to the cash posting. **The haircut does reach money, but not through the ticket.** `buildSettlementTicket` is a line-item display artifact whose `gradeDiscountCents` input is explicitly set to zero at its only production call site, and its `netCents` is returned in `data` but never posted. Cash comes from the per-unit price inside `sellSpotLot`.

## What works

- **F-01/F-09 — the haircut is embedded in the cash leg.** `sell_spot` forms `effectivePrice` from `settledPricing.priceCentsPerUnit` (`src/farmbench/tools/registry/markets.ts:474-480`) and passes it to `sellSpotLot` (`:518-538`), which debits `cash` and credits `crop_sales` (`src/farmbench/engine/markets.ts:445-484`) and decrements the sold lot's `valueCents` (`:432-444`). [[lat.md/finance#Ledger]]
- **Receivables path also grades.** Forward-contract delivery calls `qualityAdjustedPriceCents` and passes `'receivables'` for `deferred_pay` (`src/farmbench/engine/marketing-contracts.ts:784-799`), adding the amount to `receivableCents` (`:807-809`). [[lat.md/marketing-channels#Forward contracts and collections]]
- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts:716-759`) does compute honest line-item arithmetic: gross, shrink, drying, grade, cracked/mixing/mycotoxin/inspection/queue deductions, with `netCents = max(0, gross + deductions)` (`:749-758`). `elevatorSettlementCents` (`:246-256`) is the matching engine price-after-deductions helper.
- `settle_elevator` posts the real cash delta: `sellSpotLot(..., 'cash')` (`src/farmbench/tools/registry/logistics.ts:856-867`), then debits `marketing`/credits `cash` for `extraDockageCents` (`:868-891`), plus queue idle (`:893-913`). It also updates buyer standing via `recordSaleReputation` (`:892`). [[lat.md/marketing-channels#Elevator and freight]]

## What is broken or missing for an AI agent

- **F-03 — the ticket is display-only and zeroes the grade line.** At the only production call site, `buildSettlementTicket` receives `gradeDiscountCents: 0` (`src/farmbench/tools/registry/logistics.ts:917-928`) with the comment that the haircut is already in the price so it is not deducted twice. The ticket's `netCents`/`lines` are returned only as `data.settlementTicket` / `data.ticketLines` (`:1003-1004`), never used to post the ledger. An agent that reconciles `ticketLines` against cash will see no grade deduction and wrongly conclude grade is cosmetic.
- **F-04 — the reported `gradeDiscountCents` is a different, understated number.** `data.gradeDiscountCents` (`logistics.ts:976`) is `gradeOnlyDiscountCents + extraDockageCents` (`:848-855`), where the grade portion is computed on the already-discounted `price` (`:762`) rather than the market quote. It therefore does not equal the haircut inside `price`, and it is not deducted from cash a second time. [[lat.md/enterprise-economics#Chains and sale paths]]
- **No ticket for `sell_spot`.** Only `settle_elevator` builds a ticket; the primary `sell_spot` path (`markets.ts:518-668`) returns `priceCentsPerUnit`, `effectivePriceCentsPerUnit` and `grade` but no line-item breakdown, so an agent selling directly through the advertised tool cannot reconcile its haircut at all.

## How to fix

1. Populate `buildSettlementTicket` with the **premium/discount comparison** — pass the raw engine quote in `priceCentsPerBu`, the actual grade haircut in `gradeDiscountCents`, and set `priceCentsPerUnit` from the helper's result — so `ticket.netCents` equals the cash posted. Keep the existing price as authoritative; never deduct the haircut twice.
2. Post the ticket net to the ledger (or assert `ticket.netCents === sale.revenueCents − extraDockage`) so the visible lines and cash cannot drift.
3. Return the same ticket from `sell_spot` (`markets.ts:654-668`) with `grade`, `gradeDiscountCents` and `effectivePriceCentsPerUnit` reconciled.

## Evidence

Source-verified: `market-sale-paths.ts:109-192`; `markets.ts:474-480,518-538,654-668`; `markets.ts:432-484` (engine); `marketing-contracts.ts:784-809`; `elevator.ts:246-256,682-759`; `logistics.ts:762,848-891,917-928,1003-1004`. [[lat.md/finance#Ledger]] [[lat.md/validity#Publication gates]]
