# Findings and fixes - moisture / shrink / drying

Severity: **High** = wrong money or blocked loop; **Medium** = decision surface wrong or a published helper is dead; **Low** = reporting/consistency. Every finding cites a file/symbol pair and its live-caller chain; no runtime probe was run (rerun rules), so no finding depends on observed runtime output.

## F-14-03 - High - Drying fee rate differs between ranking preview and elevator settlement

**Evidence.** `src/farmbench/tools/registry/logistics.ts:1655` calls `elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)` with a literal 8. Every other outlet uses the catalog midpoint: `markets-tool-sell-spot.ts:543-545`, `community.ts:711-713`, `community.ts:1081-1083`, `marketing-contracts.ts:1251-1253`, and the ranking preview `rankHaulDestinations` (`logistics.ts:474-478`). Catalog (`src/farmbench/catalog/data/grain-handling.json`): corn 4-8, wheat 4-6, many crops null.

**Impact.** For wheat the settlement charges 8 c/bu/point against a published max of 6, inflating drying cost by a third; the ranked destination net the agent used to choose the buyer is computed with 5. `lat.md/catalog-domains.md` states the catalog is the data contract for every price, so a hard-coded 8 is a contract violation and makes preview and cash disagree.

**Fix.** Add `elevatorDryingRateCentsPerPoint(profile)` in `src/farmbench/engine/elevator.ts` returning the midpoint or `null`, and pass it at `logistics.ts:1655`. Keep `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` only as the documented fallback inside that resolver.

## F-14-01 - Medium - `moistureDiscountCents` has no settlement caller

**Evidence.** Only caller is `src/farmbench/engine/harvest.ts#moistureSettlementPreview` (line 1031), whose callers are `observe-views.ts:898` (observation) and `logistics.ts:1899` (post-sale preview field). `observability.ts:1973` explicitly labels it preview-only. The buyer-terms `discountCents` in `elevator.ts#elevatorBuyerAlternatives` is also reported and not deducted (documented at elevator.ts:546-551, 665-667).

**Impact.** `lat.md/crops.md` presents it as the wet-grain pricing helper, but no sale charges it; agents can double-count it against shrink+drying.

**Fix.** Mark it advisory in the observation payload and docs, or add it as a real ticket line in `buildSettlementTicket` and remove the duplicate shrink effect - not both.

## F-14-02 - Medium - `drydownMoisture` is preview-only and is not the field drydown model

**Evidence.** `src/farmbench/engine/harvest.ts#drydownMoisture` is called only from `moistureSettlementPreview` (`harvest.ts:1036`). Real harvest moisture is `crop-completion.ts#estimateHarvestMoisture`, called by `crop-completion-harvest.ts:528`, `crop-zone-commit.ts:335` and `observe-views.ts:2421`.

**Impact.** The observation's `projectedMoisturePct` uses a flat 0.5 %/day clamp while settlement uses calibrated per-crop rates and rewetting - two models under similar names.

**Fix.** Rename to `previewFlatDrydownMoisture` and label the field, or have the preview call the calibrated estimator; keep one authority.

## F-14-04 - Medium - Buyer ranking omits scale shrink from net revenue

**Evidence.** `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` (lines 656-675) computes `grossRevenueCents = quantityBu * priceCentsPerBu` and subtracts drying, transport and queue - but not shrink. Settlement (`logistics.ts:1730`, `sellSpotLot`) pays on `paidQuantityBu = quantity - shrink`.

**Impact.** The main pre-sale destination decision overstates net by `shrinkBu * price` (about 67 bu on the 1,000-bu/20% corn case), so a buyer can rank first on the preview and pay less.

**Fix.** Compute shrink inside the offer loop with the buyer's shrink rate and use paid bushels for gross revenue; publish `grossQuantityBu` and `paidQuantityBu` on `ElevatorBuyerOffer`.

## F-14-05 - Medium - No pre-sale shrink/drying preview in `buildObservation`

**Evidence.** `src/farmbench/engine/observe-views.ts` saleable-lot rows (lines 873-950) publish moisture, preview discount, dockage and the spot quote, but not shrink bushels or drying fee. Those appear only in sale results (`markets-tool-sell-spot.ts:934-940`, `logistics.ts:2095-2099`).

**Impact.** The agent cannot size the wet-vs-dry decision before committing; it must sell to learn the terms.

**Fix.** Add bounded `moistureTerms { disposition, scaleShrinkQuantity, paidQuantityBu, dryingFeeCents }` per saleable lot, from the shared helpers.

## F-14-06 - Low - Neighbour sale folds shrink into price and reports zero shrink

**Evidence.** `src/farmbench/tools/registry/community.ts:1085-1110` builds a ticket, derives `settlementPriceCents` from `(ticket.net + dryingFee) / quantity`, then calls `sellSpotLot` with `paidQuantity = quantity`. The ticket is never reconciled against cash.

**Impact.** `sellSpotLot` returns `scaleShrinkQuantity = 0` and no ticket is persisted; the shrink is only implicit in the per-unit price, so reports understate it and rounding can drift a cent.

**Fix.** Pass the conforming (post-shrink) quantity as `paidQuantity`, or persist and reconcile the ticket as `settle_elevator` does.

## F-14-07 - Low - Legacy numeric `elevatorSettlementCents` remains a public calculator

**Evidence.** `src/farmbench/engine/elevator.ts#elevatorSettlementCents` numeric overload; `src/farmbench/validity/authority-map.ts:42` records it as a legacy published calculator with no internal caller; the object overload delegates to `buildSettlementTicket`.

**Impact.** Informational only - it posts nothing, but it is exported in `public/engine.ts`, so an external consumer could mistake it for settlement.

**Fix.** Keep it but rename or tag it `legacyCalculatorOnly` in the public barrel docs.

## F-14-08 - Low - Null drying rate charges a flat per-bushel fee, not per point

**Evidence.** `src/farmbench/engine/elevator.ts#elevatorDryingFeeCents` lines 226-240: when `centsPerBuPerPoint` is null the fee is `quantityBu * PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU` regardless of points; when supplied it is `quantityBu * rate * (moisture - gate)`. `settle_elevator` always supplies 8.

**Impact.** The same wet lot prices differently depending on whether the catalog has a fee band, and a 1-point excess costs the same as a 7-point excess on the flat path.

**Fix.** Make the fallback per point (or return 0) inside one resolver and document it in `lat.md/enterprise-economics.md`.

## F-14-09 - Low - `high moisture` grade haircut stacks with shrink and drying

**Evidence.** `src/farmbench/engine/harvest.ts#harvestGrade` returns `high moisture` above the ceiling; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` prices it at 0.12; `settle_elevator` also charges shrink and drying (`logistics.ts:1651-1678`). `grainGradeAfterDrying` can lift it after drying.

**Impact.** Moisture is docked three ways. This may be intended (quality vs weight), but `lat.md/crops.md` does not say so.

**Fix.** Document the intent; if the haircut is not meant to stack, remove `high moisture` from `GRADE_DISCOUNTS` or regrade before the table read.
