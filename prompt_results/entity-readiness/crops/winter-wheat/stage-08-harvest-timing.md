# Stage 8 — Harvest timing: right, too early, too late

## What the source does

- **Window**: Jul 5 – 20, `year_offset: 1`; `harvestWindowBlock` compares
  `absoluteDay` against 551–566 and refuses `OUTSIDE_HARVEST_WINDOW` elsewhere.
- **Moisture**: `harvest-moisture.ts#estimateFieldHarvestMoisturePct` derives
  field moisture from state/weather; `harvest.ts#drydownMoisture` models
  day-based drydown; `moistureCoupledHarvestLossPct` adds loss above safe
  moisture, below the dry-shatter threshold, and per delayed day.
  `moistureDiscountCents` prices wet grain; the 16% severe gate comes from
  `grain-handling.json` and `elevator.ts#severeMoistureGate`, which forces
  `sample` (price 0 payable at the gate) on wet lots.
- **Too late**: `timing-curves.ts#shatterLossFactor` (live in harvest
  alerts/settlement), `yield.ts#lodgingStressFactor` (live), and
  `harvest.ts#sproutDamagePctForHarvest` (threshold 23% moisture; 3% → US No. 3,
  8% → sample) persisted on the lot as `sproutDamagePct` and priced by
  `settledLotPriceCents`. `fusariumTimingAdjustment` drives `donRiskPct` sample
  grade.
- **Drydown forecast**: the harvest availability/drydown projection and
  `harvestWindow`/`harvestHorizonNotice` are published in
  `get_field_status` (`observe-views.ts`).
- **Boundary**: the mature stand persists across Day 365 (see stage 7), and the
  harvest gate is absolute-day based rather than resetting at day 1.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Jul 5–20 + year_offset 1 window gate | `harvest-gates.ts#harvestWindowBlock` | source-verified |
| Field moisture / drydown / coupled loss | `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `harvest.ts#drydownMoisture`, `#moistureDiscountCents` | source-verified |
| 16% severe gate → sample | `elevator.ts#severeMoistureGate`, `grain-handling.json`, `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Sprout damage persisted and priced | `harvest.ts#sproutDamagePctForHarvest`, `harvestToInventory`, `market-sale-paths.ts` | source-verified |
| Shatter/lodging live | `timing-curves.ts#shatterLossFactor`, `yield.ts#lodgingStressFactor` | source-verified |
| Stand crosses Day 365 | `phenology.ts#advanceCropStandTick` | source-verified |

## Findings

- **WW-01 (Critical)**: the only valid harvest band (absolute 551–566) is outside
  a 365-day run.
- **WW-04 (Medium)**: `lodgingLossFactor` is advisory; the live lodged-stand
  loss is `lodgingStressFactor`.

## Regression scenarios

- Positive (730-day): harvest at absolute day 555 with moisture 19% yields a
  drying cost/shrink; harvest at 13% yields a clean US No. 1; a wet 24% harvest
  shows `sproutDamagePct > 0` and grades down.
- Negative (365-day): `harvest_field` is refused `OUTSIDE_HARVEST_WINDOW` and
  no lot is minted; a 16.5% moisture lot is graded `sample` at the elevator.

