# Stage 3 — Published discount helpers

**Question:** find live callers for `moistureDiscountCents`; is it used anywhere in a real sale?

## What the source shows

`moistureDiscountCents` (`src/farmbench/engine/harvest.ts` L299–324) is a pure 2%-per-point-per-unit discount against a standard 15.5% moisture. Its call graph in `src/`:

```
harvest.ts#moistureDiscountCents
  └─ harvest.ts#moistureSettlementPreview            (only caller, L1028)
       ├─ engine/observe-views.ts                    (L1311, observation saleableLots)
       └─ tools/registry/logistics.ts                (L1918, settle_elevator result data)
```

No settlement function calls it. `sellSpotLot`, `settle_elevator`, `settleLimitOrdersNight`, forward delivery and the Night dryer all price moisture through other helpers (`elevatorScaleShrink`, `elevatorDryingFeeCents`, `grainGradeAfterDrying`, `barleyMoistureDockCentsPerBu`).

The parallel buyer-terms moisture discount is also inert:

- `src/farmbench/engine/elevator.ts#ElevatorBuyerTerms.moistureDiscountCentsPerPoint` is read only to compute `ElevatorBuyerOffer.discountCents` (`elevator.ts` L630–632), which is documented as "reported for transparency only: settlement does not charge it" (L539–544) and is deliberately excluded from `netRevenueCents` (L658–660).
- The value comes from `engineBuyerTermsOverrides` (`tools/registry/logistics.ts` L324–345), which reads `extendedSystems.marketSalePaths.buyerTermsOverrides`. **No tool, engine system, catalog or opening scenario writes that key** (grep over `src/` finds only the read). In the seed-1 probe both ranked buyers reported `discountCents: 0` at 20% moisture.

The docs overstate the helper: `lat.md/crops.md` says "`moistureDiscountCents` pricing wet grain". What prices wet grain in cash is scale shrink plus the drying fee (stage 5).

Meanwhile the moisture docks that *do* reach cash are separate helpers inside `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`: `barleyMoistureDockCentsPerBu` (18 c/bu above 15%, 8 above 13.5) and `dryBeanDockCentsPerLb` (moisture/splits/FM). Those are live at every outlet that passes `cropId`.

## Fixed-seed probe

Seed `1`, wet corn at 20%: `settle_elevator` reported `moistureDiscountPreviewCents: 46` while its actual deductions were `shrinkQuantityBu: 67.5` and `dryingFeeCents: 40,000`. The 46 cents were not charged anywhere on the ticket.

## Verdict

**Broken for the advertised meaning, harmless for cash.** The published moisture-discount helper is advisory-only, and the buyer-side moisture-discount seam is unwritten. Nothing mints or loses money because of it, but an agent (or a reader of the docs) can believe wet grain is priced by a per-point discount when it is priced by shrink and a drying fee.

## Fix

- Either wire one moisture-discount authority into the sale path (and remove the per-point preview), or relabel: mark `moistureDiscountCents`/`discountCents` `advisoryOnly: true`, `settlementInput: false`, drop them from sale-facing observation, and correct `lat.md/crops.md`.
- Delete `engineBuyerTermsOverrides`' `buyerTermsOverrides` read, or add a real writer (a buyer-terms tool) with an invariant; a read of a seam nothing writes is dead code.
- Keep the barley/dry-bean docks as the documented live moisture docks, or fold them into the same authority.

## Evidence

Source-verified: `engine/harvest.ts#moistureDiscountCents`, `#moistureSettlementPreview`; `engine/observe-views.ts` L1311; `tools/registry/logistics.ts` L324–345, L1918; `engine/elevator.ts` L539–544, L630–632, L658–660; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/crop-quality.ts#barleyMoistureDockCentsPerBu`.
Runtime-probed: seed-1 `settle_elevator` (46c preview vs 40,000c drying + 67.5 bu shrink); seed-1 `get_elevator_matrix` (`discountCents: 0` for both buyers).
