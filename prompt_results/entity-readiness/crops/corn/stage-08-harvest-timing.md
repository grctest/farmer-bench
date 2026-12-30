# Stage 8 — Harvest timing: right, too early, too late

**Outcome:** partially functional (source-verified). Moisture estimation, moisture-coupled
loss, shatter/delay and drydown forecast are live; **the ops corn harvest date window is
not enforced at settlement (F-02, Medium)** and there is no immature-grain dock (F-07, Low).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog harvest window Sep 20–Nov 10; typical 20–28% moisture, ideal 15–20%, safe 13–15%, severe gate 22% | source-verified | `crops/corn.json`; `catalog/data/grain-handling.json` (corn profile) | pass |
| Standing moisture estimation from maturity through drydown with rewet | source-verified | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `engine/crop-completion.ts#estimateHarvestMoisture`; `#estimateCalibratedHarvestMoisturePct` | pass |
| Moisture-coupled field loss (wet penalty 0.4/pt, dry shatter 0.5/pt, delay 0.3/day) consumed at settlement | source-verified | `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; `engine/crop-completion-harvest.ts`; `engine/crop-zone-commit.ts` | pass |
| `drydownMoisture` and moisture discount preview | source-verified | `engine/harvest.ts#drydownMoisture`, `#moistureDiscountCents`; `tools/registry/logistics.ts` (`moisturePreview`) | pass |
| Shatter loss factor used at completion | source-verified | `engine/timing-curves.ts#shatterLossFactor`; `engine/crop-completion-harvest.ts` (calibrated shatter factor) | pass |
| Lodging loss: live `lodgingStressFactor` + harvest `lodgingPct` | source-verified | `engine/yield.ts#lodgingStressFactor`; `engine/agronomy.ts`; `engine/crop-completion-harvest.ts` (`lodgingPercentFromWeather`) | pass |
| Early-cut forage price path (not corn grain) | source-verified | `engine/harvest.ts#foragePriceFactor`; `engine/crop-completion.ts` (`applyFlowerHarvestCompletion` / forage) | pass |
| Harvest window gate for corn | source-verified | `tools/harvest-gates.ts#harvestWindowBlock` only gates `dry_bean`, `sugar_beet` and year-offset≥1; corn bypasses | **F-02 (Medium)** |
| Immature-grain dock for early maize | source-verified | `engine/crop-completion-harvest.ts` (`daysBeforeMaturity` computed only for potato); `engine/harvest.ts#harvestGrade` uses moisture/test weight only | **F-07 (Low)** |
| Drydown forecast published before booking | source-verified | `tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor`; `tools/registry/observability.ts#getFieldStatus` (`predictedHarvestMoisture`) | pass |

## End-to-end trace

- **Tools**: `get_field_status` (7-day `predictedHarvestMoisture`), `harvest_field`,
  `manage_harvest`, `manage_storage` (`dry_batch`).
- **Handler**: `createHarvestWorkOrder` refuses non-mature stands with `CROP_NOT_MATURE`;
  `applyHarvestCompletion` derives harvest moisture from the stand's maturity history and
  sampled weather via `estimateHarvestMoisture`.
- **Engine mutation**: `crop-completion-harvest.ts` computes `daysDelayed`, base loss,
  `moistureCoupledHarvestLossPct`, `shatterLossFactor` and `harvestedYield`, then mints
  the lot with `harvestGrade` (moisture >15.5 → high moisture; test weight <54 → light;
  ≥58 → US No. 1; else US No. 2).
- **Scheduler/Night**: the harvest work order completes; `harvestDelayDays` accrues while
  the stand remains mature and unharvested.
- **Persisted state**: `InventoryLotState.moisturePct`, `grade`, `testWeightLbPerBu`,
  `sproutDamagePct`, `donRiskPct`, `harvestReport`.
- **Observation**: `get_field_status` publishes the 7-day predicted moisture, harvest
  window, frost-risk and shatter limiters in the explain block (`get_observation`).
- **Ledger/NAV**: no direct posting at harvest except costs; lot value enters inventory/NAV.
- **Invariants**: harvest summary reconcile (`assertHarvestSummaryState`), lot quantity
  non-negative and integer for bushels.

## Findings

- **F-02 (Medium)**: corn's dated Sep 20–Nov 10 window is published but has no settlement
  consequence; a mature stand can be cut before Sep 20 or after Nov 10 with no window
  block or explicit window penalty (only moisture/delay effects).
- **F-07 (Low)**: `daysBeforeMaturity` is passed only for potato, so a corn stand cut
  while immature earns no immature-grain dock; in practice the maturity gate prevents
  cutting an immature stand, so this is a documented-but-unimplemented rule.
