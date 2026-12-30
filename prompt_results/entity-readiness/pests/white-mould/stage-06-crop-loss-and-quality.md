# Stage 6 — Crop loss and quality

## Scope

Verify the pressure that survives treatment reaches the persisted lot quality or harvested yield for soybean, that a severe `white_mould` outbreak visibly lowers grade or bushels, and that the loss is settled at every sale outlet rather than only in a report.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Harvest read | soybean/corn branch reads `stand.infectionPressure`; `diseaseFactor = diseaseSeverityYieldFactor(pressure, profile.maxYieldLossPct)`; `diseaseGrade = factor < 0.92 ? 'US No. 2' : null` | `crop-completion-harvest.ts:1255-1285` | source-verified |
| Grade | `combinedGrade` folds `diseaseGrade`; final `grade = worstGrade([crackedDowngrade, maltingGrade, combinedGrade, sproutGrade, quality.grade, moistureGrade])` | `crop-completion-harvest.ts:1375-1387`, `1540-1562` | source-verified |
| Price | `diseaseFactor` is multiplied into `settledValueFactor`; `valueCentsPerUnit = base_price × settledValueFactor − dockage` | `crop-completion-harvest.ts:1450-1470`, `1573-1577` | source-verified |
| Bushels | `cumulativeQuality` (from `pestQuality` daily samples via `dailyQualityProduct`) feeds `quality.quantityFactor` and `biologicalYield`, both used in `harvestedQuantity` | `phenology.ts:867`, `987-1040`; `crop-completion-harvest.ts:1508-1525` | source-verified |
| Zoned parity | zoned harvest computes the same soybean branch and `diseaseValueFactor` | `crop-zone-commit.ts:625-650` | source-verified |
| Grade effect threshold | `diseaseFactor < 0.92` requires `pressure × 0.22 > 0.08` → `pressure > 0.3636`, so a pressure of 0.40+ visibly drops grade to US No. 2 while 0.30 only reduces price | `crop-completion-harvest.ts:1283`; `yield.ts:464-475` | source-verified |
| All-outlet settlement | `settledLotPriceCents` makes the graded market quote authoritative (payable = lower of booked value and quote) and reads the lot's persisted grade; every sale handler routes through the engine quote | `market-sale-paths.ts:645-720`; `lat.md/enterprise-economics.md#Chains and sale paths` | source-verified |
| NAV | `scoreFarmRun` sums `inventory[].valueCents`, so the reduced lot value reaches ending NAV | `scoring.ts:852-854`, `1408` | source-verified |
| Treatment effect on loss | `cropWeatherStress` multiplies `infectionPressure` by `0.3` when a fungicide is recently completed; the harvest branch reads the reduced pressure (equiv. 70% efficacy) | `crop-zones.ts:2093-2110`; `crop-completion-harvest.ts:1255-1285` | source-verified (F-04) |

## Trace

1. Pressure from `cropWeatherStress` is persisted on the stand; at harvest the soybean branch sets `diseasePressure`, `diseaseFactor` and `diseaseGrade`.
2. `settledValueFactor` multiplies `diseaseFactor` with the other quality factors; `valueCentsPerUnit` is persisted on the harvested lot.
3. The lot's grade is `worstGrade(...)` of moisture, disease, bruise/bird, quality and cracked-grain ceilings.
4. `harvestToInventory` stores the lot (id `L-<orderId>`, `valueCentsPerUnit`, `grade`, `moisturePct`).
5. Any sale outlet calls `settledLotPriceCents`/`spotQuoteForLot`, which reads the persisted grade and lot value; the payable price cannot exceed the graded quote.
6. `scoreFarmRun` values the remaining lot at `valueCents`, so NAV carries the loss.

## Verdict

**Partially functional (source-verified).** The persisted pressure reaches the harvested lot's grade, price and NAV, and every outlet prices the same persisted lot. The treated-loss magnitude is inconsistent with the published efficacy (F-04), and the only window that flags the outbreak is course-grained (F-03/F-06).

## Findings

- F-04 (Medium): settled treated loss uses 0.3 (70%) rather than `treatmentEfficacy` 0.55.
- F-03 (Medium): no published white-mould spray window for soybean.
- F-05 (Medium): sticky `infectionPressure` can overstate harvest loss after a dry finish.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `harvest_field`; sale outlets `sell_spot`, `settle_elevator`, `sell_direct`, etc. | `registry-work-order-harvest.ts`; `markets.ts`/`market-channels.ts` | source-verified |
| Exact schema | lot grade/value are persisted; sale schemas take `lotId` and ignore caller price | `registry/markets.ts`; `market-sale-paths.ts:645` | source-verified |
| Registration / availability predicate | `availableToolsForState` phase/state filtered; sale outlets gated by inventory | `registry.ts:1092` | source-verified |
| Handler | `applyHarvestCompletion`; `settledLotPriceCents` / `spotQuoteForLot` | `crop-completion-harvest.ts:1255-1600`; `market-sale-paths.ts:645` | source-verified |
| Engine mutation | `diseaseFactor` → `settledValueFactor` → `valueCentsPerUnit`; `diseaseGrade` → `worstGrade` | `crop-completion-harvest.ts:1255-1285`, `1450-1470`, `1540-1562` | source-verified |
| Scheduler / Night caller | lot drive-value/sale settlement in the nightly/late system; harvest completion at work-order completion | `crop-completion-harvest.ts`; `market-system.ts` | source-verified |
| Persisted state & invariants | lot `grade`, `valueCentsPerUnit`, `moisturePct`; `cumulativeQuality` invariant | `invariants.ts:1190` | source-verified |
| Observation / alert | `harvestReport.diseasePressure`, `pestEconomics`, `fieldYieldLimiters` disease block | `crop-completion-harvest.ts:1666`; `observe-views.ts:4526-4565` | source-verified |
| Ledger / NAV settlement | sale payable from graded quote; unsold lot at `valueCents` in NAV | `market-sale-paths.ts:645`; `scoring.ts:852-854` | source-verified |
| Exact source symbol | `diseaseSeverityYieldFactor`, `settledLotPriceCents`, `scoreFarmRun` | `yield.ts:464`; `market-sale-paths.ts:645`; `scoring.ts:1408` | source-verified |
| Evidence class | source-verified | — | — |
