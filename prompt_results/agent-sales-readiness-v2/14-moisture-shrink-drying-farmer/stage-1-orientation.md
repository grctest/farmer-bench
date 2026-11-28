# Stage 1 — Orientation

Design intent: `lat.md/crops.md` and `lat.md/enterprise-economics.md` require harvest moisture, shrink and drying terms to be visible before marketing a lot.

Current source: `buildSalesObservationSlices` (`observe-views.ts:602-682`) publishes `moisturePct` (`:663`), `moistureDiscountCents` (`:670`), `projectedMoisturePct` (`:671`), authoritative `spotQuoteCentsPerUnit` (`:672-673`), dockage fields (`:674-677`) and `enablingTool: 'sell_spot'` (`:680`). `get_quality_schedule` (`quotes.ts:357`) and `get_spot_quote` (`quotes.ts:109`) are exposed read-only. `observability.ts:1776-1777` publishes the explicit disclaimer that the moisture discount is a preview estimate, not cash.

Verdict: **works with disclosure.** All moisture terms are observable before the sale; the advisory nature of the published helper is now stated in the tool surface. [source-verified]
