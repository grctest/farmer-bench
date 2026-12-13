# Stage 3 - Published discount helpers: does `moistureDiscountCents` reach a real sale?

## What the loop needs

`lat.md/crops.md` ("Yield and harvest") names `moistureDiscountCents` as the helper that prices wet grain. If it is the published pricing rule, a moisture-driven sale should settle through it - or the docs must say it is advisory.

## Source trace (live-caller chain)

`src/farmbench/engine/harvest.ts#moistureDiscountCents` callers (grep over `src/`):

1. `src/farmbench/engine/harvest.ts#moistureSettlementPreview` (line 1031) - the only engine caller.
2. `moistureSettlementPreview` callers:
   - `src/farmbench/engine/observe-views.ts:898` -> `saleableLots[].moistureDiscountCents` in `buildObservation` (observation only).
   - `src/farmbench/tools/registry/logistics.ts:1899` -> `settle_elevator` result field `moistureDiscountPreviewCents` (reported after the sale, not deducted).
   - `src/farmbench/tools/registry/observability.ts:1973` publishes the note: "moistureDiscountCents is a preview-only per-point estimate; cash dockage comes from the elevator buyer terms and scale ticket."
3. Frontend consumers (`src/_astro/src/game/haul-plan.ts`, `lot-quality.ts`, `settlement-preview.ts`) display it.

There is **no settlement caller**. The independent buyer-terms field `moistureDiscountCentsPerPoint` is likewise reported but never deducted: `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` computes `discountCents` and its own doc comment (lines 546-551, 665-667) states settlement never charges it. Real moisture money moves through `elevatorScaleShrink` (paid bushels) and `elevatorDryingFeeCents` (dollars).

## What works

- The real path is live and traced in Stage 5: shrink reduces paid bushels and the drying fee reduces cash.
- The helper is honestly labelled as a preview in the observability note, so it is not silently minting money.

## What is broken or missing

- A published helper named as the moisture price has zero settlement callers (F-14-01). An agent reading the observation sees a per-point discount *and* will later be charged shrink + drying, so it can double-count the moisture penalty when planning. The docs name the helper positively without the preview qualifier.

## Fix

Pick one authority. If shrink+drying is the rule, rename the helper to `previewMoistureDiscountCents`, mark it `advisoryOnly` in the observation payload, and add the missing sentence to `lat.md/crops.md`. If a flat per-point discount is intended, add it as a `moisture_discount` line to `SettlementTicketInput` in `src/farmbench/engine/elevator.ts#buildSettlementTicket` and deduct it in the same place as shrink - never both.
