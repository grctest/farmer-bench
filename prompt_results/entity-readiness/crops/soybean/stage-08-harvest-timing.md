# Stage 8 - Harvest timing: right, too early, too late

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crop-operations.md#Valuation and moisture` couples moisture to loss; the soybean
catalog publishes Sep 25-Nov 15, 13-18% typical, 13% ideal, 11-13% safe, 18% severe, 60 lb/bu,
3%/pt shrink.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Field moisture | Drydown from maturity through weather since maturity, humidity-aware, soybean EMC floor at 13% under low RH | `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture`; `src/farmbench/engine/harvest-moisture.ts#estimateCalibratedHarvestMoisturePct`, `#soybeanEmcMoisturePct` |
| Moisture-coupled loss | 0.4 pt/point over safe, 0.5/point below dry-shatter (disabled here), 0.3/day delay | `harvest-moisture.ts#moistureCoupledHarvestLossPct` |
| Drydown preview | `drydownMoisture` reaches observation and elevator previews | `src/farmbench/engine/harvest.ts#drydownMoisture`, `#moistureSettlementPreview`; `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/logistics.ts` |
| Soybean shatter | 0.5 bu/ac per moisture point below 11%, capped at 50% of biological yield | `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`, `#CALIBRATED_DRYDOWN`; `src/farmbench/engine/crop-completion-harvest.ts#harvestShatterFactor` |
| Generic shatter | Non-soybean crops only | `src/farmbench/engine/timing-curves.ts#shatterLossFactor` |
| Standing shatter | Accrues past maturity, advisory alert at >=5% | `timing-curves.ts#standingShatterPct`; `src/farmbench/engine/phenology.ts#advanceCropStandTick`; `src/farmbench/engine/observe-alerts.ts` |
| Lodging | Live path `lodgingStressFactor`; `lodgingLossFactor` is advisory-only | `src/farmbench/engine/yield.ts#lodgingStressFactor`; `src/farmbench/engine/timing-curves.ts#lodgingLossFactor`, `#ADVISORY_LOSS_FACTOR_LABELS` | source-verified |
| Harvest window | Catalog window is a warning for soybean; only dry_bean, sugar_beet and year-offset crops are hard-gated | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`, `#outsideCatalogWindowWarning` |
| Maturity gate | Harvest requires stage mature | same file |
| Trafficability | Mud blocks harvest unless `trafficOverride` | same file |
| Frost | Gate bypassed for soybean (no hardiness row) | `src/farmbench/engine/weather.ts#frostHarvestGate` |
| Moisture discount | Per-point preview + elevator buyer terms (reported, not charged); cash dock is scale shrink | `harvest.ts#moistureDiscountCents`; `src/farmbench/engine/elevator.ts#elevatorScaleShrink` |
| Shrink | 3%/pt above 13% at every elevator outlet | `elevator.ts#elevatorScaleShrink`; `src/farmbench/catalog/data/grain-handling.json` |
| Severe gate | 18% rejected by `assertLotSaleable` / inline spot check | `elevator.ts#assertLotSaleable`, `#elevatorMoistureDisposition` |

## Evidence matrix

| Gate | Result |
|---|---|
| Window Sep 25-Nov 15 published | Yes; enforced only as a warning for soybean |
| Typical 13-18%, ideal 13%, safe 11-13%, 18% severe, 60 lb, 3%/pt | All in the catalog profile; severe and shrink are enforced at sale |
| `estimateFieldHarvestMoisturePct` consumed | Yes - via the calibrated wrapper at harvest and the predicted-moisture readout |
| `shatterLossFactor` incl. 0.5 bu/ac consumed at settlement | Soybean uses the calibrated curve (0.5 bu/ac per point below 11%), not `shatterLossFactor`; the persisted standing `shatterPct` is not consumed at settlement |
| `lodgingLossFactor` consumed | No - advisory by design; `lodgingStressFactor` is the live path |
| Drydown forecast before booking | Yes - `predictedHarvestMoisture` in field status |

## Findings

- **SOY-08 (Medium)** - the published harvest window is advisory-only for soybean and the
  late-harvest damage set is incomplete: no soybean sprout damage (the helper is winter-wheat
  only), no frost quality risk, and the accrued standing shatter is not settled.
- **SOY-09 (Low)** - the 11% shatter threshold and 0.5 bu/ac curve are not published on field
  status (only a >=5% standing-shatter alert and the harvest explain limiter).
- **SOY-07 (Medium)** - frost at harvest is never gated or priced for soybean.

## Verdict

Partially supported. Moisture, shrink, severe gate and calibrated soybean shatter are real;
the window, late-harvest deterioration and frost channels are weaker than the prompt's
description.
