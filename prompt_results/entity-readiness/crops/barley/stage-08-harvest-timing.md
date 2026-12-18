# Stage 8 — Harvest timing: right, too early, too late

Result: **fully functional** (all gates pass). Evidence class: `source-verified`.

Window Jul 5–Aug 10; field moisture typically 16–20%; ideal market 12.5–13%;
safe storage 12–13%; severe gate ≈15%. Early = moisture/drying/shrink/dock;
late = shatter, lodging, germination loss and mycotoxin risk.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_field_status`, `get_crop_guide`, `predictedHarvestMoistureFor` (w3 read) and harvest-work-order preview publish a seven-day moisture outlook. |
| Reachable | pass | Reads are phase `'*'`; harvest order books a matched combine/header or queues. |
| Executed | pass | Harvest completion consumes settled harvest moisture and moisture-coupled loss. |
| Effective | pass | Moisture changes grade, dock, shrink, drying bill and realised bushels. |
| Observable | pass | Drydown forecast and moisture discount are published as previews (clearly labelled). |
| Settled / durable | pass | Harvest moisture and test weight are stamped on the lot. |
| Repeatable | pass | Forecast and loss helpers are pure over seeded weather. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Harvest window | `barley.json` harvest.window Jul 5–Aug 10; `catalog/crops.ts#cropCalendarWindow` | Agent sees the publishable window. | committed-artifact |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (30), `#estimateFieldHarvestMoistureWithHumidityPct`, `#saturationVaporPressureKpa`, `#resolveAerationHumidity` | Catalog drydown and VPD with weather; humidity source recorded for provenance. | source-verified |
| Moisture-coupled loss | `harvest-moisture.ts#moistureCoupledHarvestLossPct` (called `crop-completion-harvest.ts:807`); `timing-curves.ts#shatterLossFactor` (699) | 0.4 points loss per point above safe moisture, 0.5 below shatter threshold, 0.3 per delayed day; delayed dry standing grain sheds heads. | source-verified |
| Drydown / dock | `harvest.ts#drydownMoisture` (248), `#moistureDiscountCents` (299), `#projectHarvest` preview (1024–1033); `market-sale-paths.ts#barleyMoistureDockCentsPerBu` (666) | Drydown/discount published in observation; **cash** dockage at settlement is the barley per-point dock and elevator buyer terms, not the preview constant (`observability.ts:1971` labels the preview honestly). | source-verified |
| Seven-day forecast | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` spread into `observabilityToolEntries` | Agent can see a drydown estimate before booking the combine. | source-verified |
| Settlement stamp | `crop-completion-harvest.ts:1441–1463` | `moisturePct: settledHarvestMoisturePct`, realised test weight, `harvestGradeForCrop` all persisted on the lot. | source-verified |
| Lateharvest guard | `timing-curves.ts#shatterLossFactor`, `crop-quality.ts#germinationDecayPctPer30Days`, `drying.ts#mycotoxinRiskIndex` | Late/wet harvest lowers grade and germination and raises DON/mould risk. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Field moisture estimate, coupled loss, drydown and dock live | `harvest-moisture.ts`, `harvest.ts`, `market-sale-paths.ts` | source-verified | pass |
| Consumed at settlement | `crop-completion-harvest.ts:807, 1441, 1454`; `market-sale-paths.ts:665–680` | source-verified | pass (dockage cash path is per-point buyer/dock, preview labelled advisory) |
| Published in `get_field_status` / guide | `w3-read-tools.ts#predictedHarvestMoistureFor`, `observability.ts` | source-verified | pass |
| Severe 15% gate | `grain-handling.json` barley `elevator_severe_moisture_pct: 15`; `settledLotPriceCents` samples above severe gate | committed-artifact / source-verified | pass |

## Findings

None at this stage. The harvest-moisture-fixed malting grade is BAR-H3
(stage 9).
