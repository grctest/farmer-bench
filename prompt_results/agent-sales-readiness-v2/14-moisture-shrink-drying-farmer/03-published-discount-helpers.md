# Stage 3 — Published discount helpers

**Question:** find live callers for `moistureDiscountCents`; is it used anywhere
in a real sale?

## What the source shows

- `src/farmbench/engine/harvest.ts#moistureDiscountCents(price, moisture,
  standard=15.5, perPct=0.02)` = `round(price * (moisture - 15.5) * 0.02)` above
  the standard.
- Its only caller is `#moistureSettlementPreview`, which feeds the observation
  (`observe-views.ts`) and the logistics preview (`tools/registry/logistics.ts`
  line ~1902). It is not called by `sellSpotLot`, `buildSettlementTicket`,
  `settle_elevator` or the Night pass.
- The elevator's own `ElevatorBuyerTerms.moistureDiscountCentsPerPoint` is used
  in `elevatorBuyerAlternatives` only to *report* `discountCents`; the comment is
  explicit: "settlement does not charge it, so it is not deducted from
  `netRevenueCents`". The settlement instead deducts scale shrink and a drying
  fee.
- `elevatorSettlementCents` (legacy numeric form) also has no moisture-discount
  argument beyond an explicit `discountCents`.

## Verdict

**Confirmed suspect (F1, Medium).** The published per-point moisture discount is
preview-only; real money comes from shrink plus drying. An agent reading the
preview could overestimate the wet-grain penalty (or double-count it with shrink).

## Fix

Either remove the preview discount and show only shrink + drying, or make the
preview compute the same shrink/drying the ticket will charge (calling
`elevatorScaleShrink`/`elevatorDryingFeeCents` with the lot) so the preview
reconciles to cash.

## Evidence

Source-verified: `engine/harvest.ts#moistureDiscountCents`,
`#moistureSettlementPreview`; `engine/elevator.ts#elevatorBuyerAlternatives`;
`tools/registry/logistics.ts`.
