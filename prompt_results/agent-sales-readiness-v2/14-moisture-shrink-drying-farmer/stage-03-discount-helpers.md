# Stage 3 - Published discount helpers

Find live callers for `moistureDiscountCents`; is it used anywhere in a real sale?

## Trace

`moistureDiscountCents(price, moisture, standard=15.5, perPct=0.02)`
(`src/farmbench/engine/harvest.ts:300`) charges 2% of price per point above
standard. Full `src/` search shows exactly one caller: `moistureSettlementPreview`
(`harvest.ts:1031`), which is itself only a preview (`observe-views.ts:819`,
`logistics.ts:1863`). There is no settlement caller.

The money-moving moisture charges are elsewhere:

- `elevatorScaleShrink` (`elevator.ts:251`) applied in `sell_spot`
  (`markets-tool-sell-spot.ts:539`).
- `elevatorDryingFeeCents` (`elevator.ts:209`) applied in `sell_spot`
  (`:525`).
- `barleyMoistureDockCentsPerBu` (`crop-quality.ts:2182`) inside
  `settledLotPriceCents` (`market-sale-paths.ts:658-660`).
- Buyer-terms `moistureDiscountCentsPerPoint` in `elevatorBuyerAlternatives`
  (`elevator.ts:636`) - **ranking estimate only**, not a settlement charge:
  its sole consumer is `rankHaulDestinations` (`logistics.ts:489-535`) and no
  sale path reads it (see NEW-02 in findings).

## Evidence matrix

| Helper | Callers | Cash effect | Source | Evidence |
|---|---|---|---|---|
| `moistureDiscountCents` | moistureSettlementPreview only | none | harvest.ts:300, 1031 | source-verified |
| `elevatorScaleShrink` | sell_spot; coop path | yes | elevator.ts:251; markets-tool-sell-spot.ts:539 | source-verified |
| `elevatorDryingFeeCents` | sell_spot; coop path | yes | elevator.ts:209; markets-tool-sell-spot.ts:525 | source-verified |
| `barleyMoistureDockCentsPerBu` | settledLotPriceCents | yes | crop-quality.ts:2182; market-sale-paths.ts:658 | source-verified |

## Assessment

`moistureDiscountCents` is a preview-only helper with no cash caller - a defect
to record (F14-1), though equivalent economics are delivered by shrink + drying
fee + barley dock.
