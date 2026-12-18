# Stage 6 — Crop loss and quality

**Verdict: Partially functional.** An aphid outbreak that is the selected guild
does lower persisted stand quality and the sold lot's value, and a severe outbreak
lowers the quality floor. Two caveats: a co-occurring higher-pressure guild can
mask aphid pressure entirely (SA-03, Medium), and the harvest economics block
attributes aphid loss to the disease-pressure variable (SA-02, High).
Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — quality math present | Pass | `pests.ts#pestQuality:278–285`, `#pestQualityFloor:287–293`, `#pestSettledValueFactor:713–726` | source-verified |
| Reachable — daily quality fold | Pass | `agronomy.ts#fieldPestQuality:1021–1108` → `advanceFieldCrop` (`agronomy.ts:1996–2033`) → `crop-completion.ts#advanceFieldCrop:1848–1916` | source-verified |
| Effective — lot quality/grade changes | Pass | `quality.valueFactor` and `harvestedYieldPerAcre` feed `valueCentsPerUnit` and grade at `crop-completion-harvest.ts:1407–1469`; worst-of grade at 1446–1464 | source-verified |
| Effective — severe outbreak visibly lowers grade/bushels | Pass | `pestQualityFloor` = `1 − maxLoss(0.2) − outbreak(0.25) = 0.55` (`pests.ts:291–292`); floor used in `fieldPestQuality:1076,1100` | source-verified |
| Effective — multi-guild pressure all counted | **Fail** | `agronomy.ts:991–996` zeroes all but the selected guild; `profileForCropState:538–562` picks one by highest pressure (SA-03) | source-verified |
| Observable | Pass | `harvestReport.cumulativeDailyQuality:1474`; `pestPressure` advisory read; `lot.pestEconomics` (1580) | source-verified |
| Settled at every sale outlet | Pass | `market-sale-paths.ts#settledLotPriceCents:639–709` uses lot `valueCentsPerUnit` capped by grade-adjusted quote; `spotQuoteForLot` single quote chain (`lat.md/crops.md:213–215`); all outlets share the gate (`lat.md/compliance-trade.md:123–127`) | source-verified |
| Settled economics correct | **Fail** | `pestEconomics` uses `diseasePressure` for aphid (SA-02) | source-verified |
| Durable across tick/year | Pass | `stand.cumulativeQuality` persists; `tick.ts#runTick:109,117` invariants; harvest summary invariant | source-verified |

## Complete trace

- **Public tool/action and schema:** `harvest_crop` work order, `manage_harvest
  action=status`, `sell_spot`/`settle_elevator`/direct channels; lot identity and
  grade are engine-derived, never caller-supplied (`lat.md/crops.md:213–215`).
- **Registration and availability:** harvest and sale tools registered once;
  `sell_product` redirects raw crop lots to crop-sale channels (`lat.md/tool-catalog.md:80`).
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` creates the lot
  (1407–1469) with `valueCentsPerUnit = crop.base_price × settledValueFactor − dockage`;
  `settledValueFactor` (1367–1379) includes `pestValueFactor`.
- **Engine mutation:** stand quality history and inventory lot written; ledger
  posted once by order id.
- **Scheduler/Night caller:** `tick.ts` scheduler completes harvest; agronomy
  daily quality fold runs each phase; finance/scoring settle afterwards.
- **Persisted state and invariants:** `CropStand.cumulativeQuality/qualityHistory`,
  `InventoryLot.grade/valueCentsPerUnit/pestEconomics`, harvest summaries;
  `assertStateInvariants` and harvest-summary reconciliation (`lat.md/crops.md:68–70`).
- **Observation/alert:** `harvestExplainView` limiters are advisory
  (`lat.md/crops.md:60`, `observe-views.ts:3295,3299`); degree-day limiter entries
  marked `advisoryOnly:true`.
- **Ledger/NAV settlement:** the lot's book value is a cost basis; payable is the
  lower of lot value and the engine quote (`market-sale-paths.ts:694–698`); no
  caller price can raise it (`lat.md/crops.md:215`); inventory priced once in NAV
  (`scoring.ts#computeNav`).
- **Exact source symbols:** `pests.ts#pestQuality:278`, `#pestQualityFloor:287`;
  `agronomy.ts:991–996,1076,1100,1996–2033`; `crop-completion.ts#advanceFieldCrop:1848`;
  `crop-completion-harvest.ts:1367–1379,1446–1469,1580`;
  `market-sale-paths.ts#settledLotPriceCents:639`.

## Findings

- **SA-03 (Medium):** single-guild selection can zero aphid damage when white
  mould or waterhemp pressure dominates; fix by folding every pressured guild into
  `fieldPestQuality` (use the unprofiled `pestPressureComponents` and
  `pestProfileIdsForPressure` as the guild authority).
- **SA-02 (High, also stage 4):** harvest `pestEconomics`/`pestValueFactor` use
  `diseasePressure` for aphid; fix to guild-matched pressure.

Both fixes preserve the real aphid haircut that already flows through
`cumulativeQuality`; positive/negative regressions in
[findings-and-fixes.md](findings-and-fixes.md).
