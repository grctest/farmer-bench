# Stage 8 — Harvest timing: right / too early / too late (`sunflower`)

Verdict: **fully functional** (static evidence). Persona seed 42 / realism_v1 / standard
opening / 365-day horizon. All claims source-verified.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Harvest window Oct 1–Nov 10 | `sunflower.json:45-58` | source-verified |
| Field moisture 15–25%; ideal/safe 8–10%; severe gate 15% | `grain-handling.json#sunflower:229-243` | source-verified |
| 28–32 lb/bu test weight | `grain-handling.json#sunflower:243`; `crop-quality.ts#grainTestWeightBand:2767-2783` (oilseed branch) | source-verified |
| `estimateFieldHarvestMoisturePct` / humidity variant live | `harvest-moisture.ts:30`, `:136` | source-verified |
| `moistureCoupledHarvestLossPct` (0.4/0.5/0.3 pts) live | `harvest-moisture.ts:373`; `lat.md/crop-operations.md#Valuation and moisture` | source-verified |
| `drydownMoisture`, `moistureDiscountCents` live | `harvest.ts:248`, `:299` | source-verified |
| Too early: high moisture, drying bill, shrink, immature dockage, low test weight | `harvest-moisture.ts`; `drying.ts#estimateDrying:460`; `crop-completion.ts#daysBeforeMaturityForStand`; `harvest.ts#moistureDiscountCents` | source-verified |
| Too late: head rot (Sclerotinia), shatter/bird damage, sprout, frost tail | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement:290`, `#harvestShatterFactor:360`, `:1243-1290`; `wildlife.ts#birdDamagePctForExposure:453`; `weather.ts#frostHarvestGate` | source-verified |
| Drydown forecast visible before booking combine | `get_field_status` / harvest advisory with `estimateFieldHarvestMoistureWithHumidityPct` | source-verified |
| 2,200 lb/ac lot bounded in pounds; no 56/60 bu basis mixed in | `yield.ts#yieldPotential:18`; `crop-completion-harvest.ts:1421-1431` (quantity in lb); `core/units.ts#BUSHEL_WEIGHT_POUNDS` | source-verified |
| Advisory aliases `shatterLossFactor`/`lodgingLossFactor` not settlement callers | `timing-curves.ts#ADVISORY_LOSS_FACTOR_LABELS:1164`; live `yield.ts#lodgingStressFactor`, `harvestShatterFactor` | source-verified (SF-05) |

## Complete trace

- **Public tool / action + schema:** `get_field_status` (settled harvest moisture, realized test
  weight, field-side loss share, drydown forecast), `get_crop_guide` (harvest window),
  `harvest_field` (moisture/daysDelayed inputs are advisory; settlement derives truth),
  `get_elevator_matrix`, `get_drying_status`.
- **Registration / availability:** harvest work orders in
  `registry-work-order-harvest.ts#...`, require mature stand, scoped header, machine/operator,
  PHI gates, and disclose `harvestHorizonDaysForCrop`.
- **Handler / engine mutation:** harvest completion estimates field moisture from the crop's
  maturity band and weather drydown/rewet, couples moisture to loss, applies shatter/bird/rot,
  grades against the oilseed 28–32 lb/bu band and the 15% severe-moisture gate, and mints the
  lot in pounds. Early lifting derives days-short-of-maturity from stand GDD history.
- **Scheduler / Night caller:** agronomy night passes drydown/exposure; harvest completion at
  order settlement; Night dryer controller records batches.
- **Persisted state / invariants:** lot `moisturePct`, `testWeight`, `grade`, `birdDamagePct`,
  `harvestReport` (yield potential, biological/harvested yield, quality history, shatter/sprout);
  `assertHarvestSummaryState` validates day/moisture/test-weight and net reconciliation.
- **Observation / alert:** `harvestExplainView` uses the same helpers as harvest completion so
  the readout cannot drift; Sclerotinia head-rot alert and bird-exposure alert past maturity.
- **Ledger / NAV:** value per unit priced at settlement; no cash until sale; harvest summary
  records revenue/cost/net at book value.
- **Exact source symbols:** as in matrix.

## Notes

- SF-05 (advisory helper labels) is Low and documented; live loss paths exist and are consumed,
  so no harvest loss is unpriced.
- Runtime not probed; arithmetic of the Oct 1–Nov 10 window vs GDD maturity is source-derived
  estimate only.
