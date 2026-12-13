# Stage 1 - Orientation: does `buildObservation` surface moisture, shrink and drying before marketing?

## What the loop needs

Before an agent markets a wet lot it should be able to see, from `get_observation` alone: the lot's moisture, the grade the elevator will apply, the expected scale shrink in bushels, the drying charge, and the queue/transport terms. Design intent is in `lat.md/crops.md` ("Yield and harvest") and `lat.md/marketing-channels.md` ("Elevator and freight").

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` assembles slices; the sale-relevant one is built in `src/farmbench/engine/observe-views.ts` around lines 860-951.
- Per saleable lot it publishes: `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`, `sampleGradeSuspected`, `spotQuoteCentsPerUnit`, `spotQuoteSource`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`, `enablingTool: 'sell_spot'` (`observe-views.ts#elevatorDockagePreview` is the dockage source).
- Moisture preview: `moistureSettlementPreview` (`src/farmbench/engine/harvest.ts#moistureSettlementPreview`) publishes `moistureDiscountCents` and `projectedMoisturePct`.
- The storage slice (`observe-views-slices.ts`, storage views) publishes bin/lot rows, combustion risk and root alerts; bin entry and wet-holding warnings are present.

## What works

- Moisture, grade, mycotoxin risk and the authoritative spot quote are all visible per lot, and the wet-lot path names the enabling tool (`manage_storage` / `dry_batch` when a sale outlet rejects it, see `src/farmbench/engine/elevator.ts#assertLotSaleable`).
- Buyer standing is the same blended score settlement uses (`getBuyerStanding` in `observe-views.ts`), so the quote an agent sees matches the quote it is paid.

## What is broken or missing

- **No shrink or drying preview.** The saleable-lot slice never publishes `shrinkQuantityBu`, `paidQuantityBu` or a drying-fee estimate, even though both are deducted at settlement (`src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/tools/registry/logistics.ts` `settle_elevator`). The only moisture number shown is the preview discount from Stage 3, which is *not* the settlement formula. An agent cannot size the wet-vs-dry decision from observation (F-14-05).
- The ranked buyer alternatives that do price drying (`rankHaulDestinations`, `src/farmbench/tools/registry/logistics.ts`) are only returned from `sell_spot` after the fact, not from observation.

## Fix

Add a bounded `moistureTerms` block to each saleable lot in `observe-views.ts`, computed with the same catalog profile the sale handlers read: `scaleShrinkQuantity`, `paidQuantityBu`, `dryingFeeCents` from `elevatorScaleShrink` / `elevatorDryingFeeCents`, and the disposition (`accept`/`dry`/`reject`). Keep the existing advisory discount on a separately named field so it cannot be mistaken for cash.
