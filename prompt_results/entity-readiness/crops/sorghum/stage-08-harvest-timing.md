# Stage 8 — Harvest timing: right, too early, too late

**Outcome:** partially functional (source-verified). Moisture estimation, moisture-coupled
loss, shatter/delay, drydown forecast and the 56 lb/bu / 18% gates are live, but the
published Sep 15–Oct 31 harvest window is not enforced at settlement (**F-04, Medium**).

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Harvest window Sep 15–Oct 31, typical 20–26%, ideal 13–14%, safe 13–13.5%, 18% severe | source-verified | `sorghum.json`; `catalog/data/grain-handling.json` sorghum profile | pass |
| `estimateFieldHarvestMoisturePct` live | source-verified | `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`; `crop-completion.ts#estimateHarvestMoisture` | pass |
| `moistureCoupledHarvestLossPct` consumed at settlement | source-verified | `harvest-moisture.ts`; `crop-completion-harvest.ts` line ~884; `crop-zone-commit.ts` | pass |
| `drydownMoisture` and `moistureDiscountCents` preview | source-verified | `engine/harvest.ts#drydownMoisture`, `#moistureDiscountCents`; `logistics.ts#moisturePreview` | pass |
| `shatterLossFactor` used at harvest | source-verified | `timing-curves.ts#shatterLossFactor`; `crop-completion-harvest.ts` | pass |
| Lodging: live `lodgingStressFactor` | source-verified | `yield.ts#lodgingStressFactor`; `agronomy.ts` | pass |
| `lodgingLossFactor` advisory only | source-verified | `timing-curves.ts#lodgingLossFactor` (no production caller) | noted |
| 56 lb/bu used in moisture model and lot accounting | source-verified | `core/units.ts#BUSHEL_WEIGHT_POUNDS.sorghum = 56`; `grain-handling.json` test weight 56 | pass |
| Drydown forecast published before booking | source-verified | `get_field_status` predicted harvest moisture; `logistics.ts` | pass |
| Harvest window gate for sorghum | source-verified | `tools/harvest-gates.ts#harvestWindowBlock` gates only `dry_bean`/`sugar_beet` (and year-offset ≥ 1); sorghum bypasses | **F-04 (Medium)** |

## End-to-end trace

- **Tools**: `get_field_status`, `harvest_field`, `manage_harvest`, `manage_storage`.
- **Handler**: `registry-work-order-harvest.ts#createHarvestWorkOrder`
  (`CROP_NOT_MATURE` gate); `crop-completion-harvest.ts#applyHarvestCompletion`.
- **Engine mutation**: derived harvest moisture, `daysDelayed`, moisture-coupled loss,
  shatter, then `harvestedYield` and `harvestToInventory`.
- **Scheduler/Night**: mature stand accrues `harvestDelayDays`; standing shatter accrues
  via `timing-curves.ts#standingShatterPct`.
- **Persisted state**: lot `moisturePct`, `grade`, `testWeightLbPerBu`, `harvestReport`.
- **Observation**: `get_field_status` publishes predicted moisture, window, frost risk
  and shatter limiters via the explain block.
- **Ledger/NAV**: harvest costs; lot value enters inventory/NAV.
- **Invariants**: `assertHarvestSummaryState`, lot quantity invariants.

## Findings

- **F-04 (Medium)**: sorghum's dated Sep 15–Oct 31 window has no settlement
  consequence because `harvestWindowBlock` exempts it. An agent can cut a mature stand
  before Sep 15 or after Oct 31 with no window block/penalty beyond moisture and delay.
  Fix: include sorghum in the dated window gate or add an explicit window haircut in
  `crop-completion-harvest.ts` and keep `get_crop_guide` consistent.
