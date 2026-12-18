# Stage 8 - Harvest timing: right, too early, too late (`corn_early`)

Fixed scenario: seed `1` (declared, not executed), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No runtime probe: runtime-probed = none; runtime behaviour not re-probed.

Harvest window Sep 5 - Oct 15 = run days 189-229 (`cropCalendarWindow` over `corn_early.json`). Full-season corn is Sep 20 - Nov 10.

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Window exposed | pass | `get_crop_guide.harvestWindow` (`observability.ts:1829-1832`); `harvestWindowRunDays` + `yieldCeiling` in `get_field_status` (`observability.ts:1043-1091`); `outsideCatalogWindowWarning` is advisory only (`registry-work-order-harvest.ts:625-631`) | source-verified |
| Inherited corn handling profile resolved at harvest | pass | `handlingProfile` lookup `profile.crop_id === crop.id || (crop.id === 'corn_early' && profile.crop_id === 'corn')` (`crop-completion-harvest.ts:738-742`); `grainHandlingCropIdFor` (`drying.ts:424-426`) for wet clocks/grading | source-verified |
| Field moisture estimated from profile | pass | `estimateHarvestMoisture` -> `estimateCalibratedHarvestMoisturePct` -> `estimateFieldHarvestMoisturePct` (`crop-completion.ts:602-691`; `harvest-moisture.ts:30, 270-300`); corn drydown calibration also accepts `corn_early` (`harvest-moisture.ts:236-254`) |
| Moisture-coupled loss consumed at settlement | pass | `moistureCoupledHarvestLossPct` at `crop-completion-harvest.ts:804-815` (0.4 pt/pt above safe, 0.5 below shatter band, 0.3/day delayed) |
| Drydown forecast before booking | pass | `predictedHarvestMoistureFor` projected per field in `get_field_status` (`observability.ts:1189-1198`; alias at `w3-read-tools.ts:142-146`) |
| Moisture discount / drydown helpers live | pass | `moistureSettlementPreview` (wrapping `moistureDiscountCents` and `drydownMoisture`) consumed at `tools/registry/logistics.ts:1918` and `engine/observe-views.ts:1311` |
| Shatter loss consumed | pass | `shatterLossFactor` inside `harvestShatterFactor` (`crop-completion-harvest.ts:378`); `shatterLossPct` stamped in the harvest report |
| Lodging loss | pass (live path elsewhere) | `lodgingPercentFromWeather` -> `combineLossFromSettings.lodgingPct` (`crop-completion-harvest.ts:1034-1053`); `lodgingLossFactor` itself is a documented advisory with no settlement caller (`lat.md/crops.md`) |
| Too early | refused, not priced | harvest completion throws when the stand is not mature (`crop-completion-harvest.ts:647-651`); only potato carries `daysBeforeMaturity` (`:895-896`) |
| Too late | pass | `daysDelayed` -> moisture loss, shatter, lodging, mycotoxin; winter-wheat sprout is the only sprout branch (`:1333-1347`) |
| Late-frost exposure reduced but not eliminated | partial | maturity is stage-based at 0.95 × own GDD target (1,187.5 vs corn 1,353.75) so the early hybrid matures sooner; but its hardiness is 2 C vs corn's 0 C (CE-07), and `frostHarvestGate` requires an explicit override for tender crops (`registry-work-order-harvest.ts:566-570`) |

## End-to-end trace

| Step | Authoritative symbol | Detail | Evidence class |
|---|---|---|---|
| Tool/schema | `harvest_field` | acres, zone, settings, frost override | source-verified |
| Availability predicate | phase `'*'` | standard | source-verified |
| Handler | `createHarvestWorkOrder` | mature/zone gates, frost gate, header gate, hand-labour gate | source-verified |
| Engine mutation | `applyCropWorkOrderCompletion` -> `applyHarvestCompletion` | moisture, grade, lot, nutrient export, ledger | source-verified |
| Scheduler/Night | `runScheduler` binds combine/header; Night storage clocks thereafter | capacity-bounded | source-verified |
| Persisted state | lot `moisturePct`, `grade`, `testWeight`, `wetHoldingHours/Limit`, `harvestReport`; field stand cleared | invariants check wet clock pairing |
| Observation | `predictedHarvestMoisture`, `harvestWindowRunDays`, `yieldCeiling`, lot quality read | see matrix |
| Ledger/NAV | harvest cost terms, inventory lot value, harvest summary | `upsertHarvestSummary` reconciled by invariants |
| Repeat path | per field/crop-year |

## Findings

- **CE-07 (High)** - frost hardiness inversion (also affects the harvest frost gate).
- No new timing finding: the inherited profile is resolved on every moisture read in this stage.

## Verdict

**Fully functional** (technical support) for moisture, loss and window reads; the frost-exposure direction is the open defect (CE-07).
