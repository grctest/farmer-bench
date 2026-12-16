# Path 2 - Moisture and shrink parity

Claim under test: shrink and moisture dockage must apply at every outlet, not
just the elevator (`lat.md/marketing-channels.md#Elevator and freight`).

## Source evidence (source-verified)

Shared across outlets:

- Harvest stamps a moisture-based grade: `harvestGrade` returns `high moisture`
  above 15.5% (`src/farmbench/engine/harvest.ts`), and `GRADE_DISCOUNTS` charges
  12% for it. `settledLotPriceCents` additionally samples a lot above its severe
  moisture gate.
- `settledLotPriceCents` applies per-crop docks for barley (moisture) and dry
  bean (moisture/splits/foreign material) after the grade haircut.

Elevator-only:

- `src/farmbench/engine/elevator.ts#buildSettlementTicket` charges the buyer's
  `moistureDiscountCentsPerPoint` on bushels above the drying gate
  (`elevator.ts:517,631,725`) and applies catalog scale shrink
  (`applyScaleShrink`, `elevator.ts:247-285`) to delivered bushels.

The spot, direct, specialty, florist and processing paths call
`settledLotPriceCents` but not the elevator's per-point discount or scale
shrink.

## Observed state changes

Elevator settlement: moisture-dock and shrink reduce paid bushels/cents and
record a scale ticket. Other outlets: cash for the graded quantity.

## Rejection codes

Elevator: bin/queue/capacity codes; shared: grade and unit blocks.

## Score effect

A wet lot sold through a non-elevator outlet keeps the grade haircut but avoids
the per-point dock. See finding F1.

## Verdict

PARTIAL (source-verified). The grade consequence exists everywhere, but the
per-point moisture dock and shrink do not.
