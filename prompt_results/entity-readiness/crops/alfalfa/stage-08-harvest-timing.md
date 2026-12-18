# Stage 8 — Harvest timing: right, too early, too late

Verdict: **partially functional**. Evidence: source-verified + source-derived
(analytic).

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `harvest_field`, `manage_forage`, `get_field_status`, `get_crop_guide`. |
| Reachable | partial | maturity gate + GDD target make a fresh-planted cut unreachable in horizon (AF-26-02). |
| Executed | pass | harvest work orders validate maturity; moisture/rain helpers run at settlement. |
| Effective | pass | moisture discount, rain damage, cutting delay and forage maturity all move value. |
| Observable | partial | moisture bands published in guide; no pre-cut cure forecast (AF-26-05); months unenforced (AF-26-04). |
| Settled/durable | pass | moisture/grade/receivable persisted on lot and harvest summary. |
| Repeatable | partial | no second cut in default zoned path. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Harvest months [5,6,8,9] as four cuts | `alfalfa.json#harvest.months`; `crop-completion.ts:1111-1113` expectedCuts = months.length | committed-artifact + source-verified |
| Field moisture 20–30 %, ideal 14–16 %, safe 15–18 % | `grain-handling.json` hay profile; `forage.ts#FORAGE_CROPS.alfalfa` | committed-artifact |
| `estimateFieldHarvestMoisturePct` / hay variant | `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#estimateHayHarvestMoisturePct:190`; `crop-completion.ts#estimateHarvestMoisture:616-643` | source-verified |
| `moistureCoupledHarvestLossPct` at settlement | `crop-completion-harvest.ts:804-815`; `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| `drydownMoisture`, `moistureDiscountCents` published/consumed | `harvest.ts#drydownMoisture:248`, `#moistureDiscountCents:299`; `get_crop_guide` handlingProfile | source-verified |
| Delayed cutting degrades forage quality | `crop-quality.ts#alfalfaForageQuality` delayPenalty `max(0,delay−3)×0.008`; `forage.ts#foragePriceFactor` 1.08 → 0.75/day decay; `forageMaturityFeedFactor` | source-verified |
| Rain on curing hay above safe band | `forage.ts#advanceCuring` rainHits/moisture; `crop-completion-harvest.ts:778-788` | source-verified |
| Cure-window forecast before committing cutter | absent; only winter wheat `predictedHarvestMoistureFor` exists (`observability.ts:1094`) | source-verified |
| Harvest months not enforced | `work-order-planning.ts#outsideCatalogWindowWarning:267-289` handles only `date_range` | source-verified |
| Four cuts / first cut outside 365-day horizon | 1,000 °C-day target, mature at 0.95 (`phenology.ts#stageForGdd`), late-summer planting; `catalog/data/crops/README.md` "catalog ABOVE range" | source-derived (analytic) + committed-artifact |

## Complete trace

- **Exposed/schema**: `harvest_field` accepts `use:'forage'` for early-cut
  pricing; `manage_forage` mow/rake/bale; both crop-scoped machine gated.
- **Reachable/executed**: `rawStand.stage !== 'mature'` throws at completion;
  moisture is computed from persisted seeded weather and humidity.
- **Effective**: `settledHarvestMoisturePct` feeds moisture loss, storage
  quality and grade; `forageDaysDelayed`/`rainedOn` stamp the lot and price.
- **Observable/recoverable**: guide publishes ideal/safe bands; field status
  publishes stage and expected cuts; work-window alerts. Missing: cure outlook.
- **Settlement/NAV**: lot value = reference price × settled factor (grade,
  delay, rain, 0.8 contract fallback); harvest summary persists revenue/cost/net.
- **Repeatability**: AF-26-01/AF-26-02.
- **Findings**: AF-26-02 (High), AF-26-04 (Medium), AF-26-05 (Medium),
  AF-26-03 (Medium, grade effect shared with stage 9).
