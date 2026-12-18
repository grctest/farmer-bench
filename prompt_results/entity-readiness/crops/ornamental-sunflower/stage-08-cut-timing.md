# Stage 8 — Cut timing: right, too early, too late

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P (F partial).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | cut windows in catalog; predicted bloom and cut ledger in field status; forecast tool |
| Reachable | pass | cutter work order bookable at flowering inside a window |
| Executed | pass | readiness re-checked at completion; outside-window/early/exhausted stands rejected |
| Effective | partial | lateness (`daysDelayed`) and hail/frost/water/heat quality move grade; rain/wind damage unpriced (OS-01) |
| Observable/recoverable | pass | rejection throws a specific message; enabling tool via notices |
| Settled/durable | pass | cut count, harvest summary and lot survive |
| Repeatable/economical | partial (static) | next-bloom forecast stale after cut (OS-06) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Cut window derived from catalog | `flower-contract.ts#flowerCutWindowAllows` (Jul 5–25 / Aug 5–25 / Sep 5–25 → run days via `runDayFromCalendarDate`) | source-verified |
| Bloom-stage gate | `flower-contract.ts#flowerHarvestReady` (stage `flowering`, cuts remaining, window open); `phenology.ts#flowerStandHarvestReady` | source-verified |
| Completion-time recheck | `crop-completion.ts#applyFlowerHarvestCompletion` re-runs `flowerStandHarvestReady` before any lot mint | source-verified |
| Too-early short stems / tight blooms | `flower-quality.ts#evaluateFlowerQuality` derives `stemLengthCm`/`bloomCount` from quality; `harvestDelayDays` penalises lateness | source-verified |
| Too-late fade/heat/rain | `flower-quality.ts#flowerHarvestGrade` subtracts delay×4 and heat; `advanceStoredCropQuality` decays vase life | source-verified |
| No grain moisture/test weight/combine loss | `crop-completion.ts#applyFlowerHarvestCompletion` asserts `moisturePct === null`, `testWeight === null`, `bushels: 0` | source-verified |
| Forecast visible before booking cutter | `get_weather_forecast` (registered read tool) and `get_field_microclimate` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_weather_forecast`, `get_field_status`, `start_work_order operation=cut_flowers`, `activate_work_order`.
- **Registration & availability:** single registration each; cut work order requires bloom stage and open window at booking *and* completion.
- **Handler:** `applyFlowerHarvestCompletion` computes `daysDelayed`, overlay quality, cooling and labour gates, then mints the lot.
- **Engine mutation:** `flowerCutting.cutsThisYear` increment, stand reset/clear, nutrient export, grade and lot `valueCentsPerUnit`.
- **Scheduler/Night caller:** work-order completion; Night decays held lot and posts flower expiry/settlement notices.
- **Persisted state & invariants:** cut ledger invariant; harvest summary keyed `fieldId:cropId:yearIndex`; `harvestLog` with `bushels: 0`.
- **Observation/alert:** `predictedFloweringDay`, `gddToNextCut`, bloom/heat alerts; refusal message names outside-window/exhausted stand.
- **Ledger/NAV settlement:** cut labour + harvest summary cost; sale in stage 10.
- **Exact source symbols:** `flower-contract.ts#flowerHarvestReady`, `#flowerCutWindowAllows`; `crop-completion.ts#applyFlowerHarvestCompletion`, `#harvestDelayDays`.

## Findings

- OS-01 (Medium): rain/wind damage to open blooms is not priced into the grade.
- OS-06 (Low): the next cycle's `predictedFloweringDay` is stale after a cut.

**Stage verdict: partially functional** (the bloom gate and lateness are live; two damage/forecast gaps remain).
