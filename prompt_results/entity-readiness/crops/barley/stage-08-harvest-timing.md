# Stage 8 - Harvest timing: right, too early, too late

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

The harvest window is Jul 5-Aug 10. Field moisture is typically 16-20%, ideal market moisture is 12.5-13%,
safe storage is 12-13%, and the severe gate is 15%. Too early means high moisture, a drying bill, shrink,
lower test weight and an immature/dock hit; too late means shatter and lodging loss, head loss, germination
below 95% and mycotoxin risk from a wet harvest. `estimateFieldHarvestMoisturePct`,
`moistureCoupledHarvestLossPct`, `drydownMoisture` and `moistureDiscountCents` must be consumed at
settlement and published in `get_field_status`, and the agent must see a drydown forecast before booking
the combine.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Harvest window | `catalog/data/crops/barley.json` (`harvest.window` Jul 5-Aug 10) | source-verified |
| Moisture bands and severe gate | `catalog/data/grain-handling.json` barley (16-20 typical, 12.5-13 ideal, 12-13 safe, 15 severe, 13.5 drying gate) | source-verified |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` (base path), `#estimateFieldHarvestMoistureWithHumidityPct`, `#estimateCalibratedHarvestMoisturePct`; called from `src/farmbench/engine/crop-completion.ts#estimateHarvestMoisture` | source-verified |
| Moisture-coupled loss | `harvest-moisture.ts#moistureCoupledHarvestLossPct` consumed in `crop-completion-harvest.ts` and `crop-zone-commit.ts` | source-verified |
| Drydown projection | `src/farmbench/engine/harvest.ts#drydownMoisture` consumed by `#moistureSettlementPreview` | source-verified |
| Moisture discount chain | `harvest.ts#moistureDiscountCents` -> `moistureSettlementPreview`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`barleyMoistureDockCentsPerBu`); `src/farmbench/engine/crop-quality.ts#BARLEY_MOISTURE_DOCK_ROWS` (8¢ >13.5%, 18¢ >15%) | source-verified |
| Drydown forecast before booking | `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` consumed by `src/farmbench/tools/registry/observability.ts#getFieldStatus` and `#getCropGuide` | source-verified |
| Early/late losses | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` (0.4/pt wet, 0.5/pt dry-shatter, 0.3/day delay); `src/farmbench/engine/timing-curves.ts#shatterLossFactor`; `src/farmbench/engine/yield.ts#lodgingStressFactor` | source-verified |
| Germination decay with storage | `src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days`, consumed by `#cropQualityRefusal` | source-verified |
| Wet holding clock stamped at harvest | `src/farmbench/engine/harvest.ts#harvestToInventory` (safe-storage ceiling + short-term window) -> `src/farmbench/engine/market-system.ts#advanceWetHoldingClocks` | source-verified |

## End-to-end trace

- **Public tool/action:** `harvest_field` (or `create_work_order` harvest + activation), `get_field_status`,
  `get_crop_guide`, `manage_storage` (`dry_batch`), `sell_spot`.
- **Schema/registration/availability:** `fieldWorkToolEntries`; harvest requires a bound combine and header.
- **Handler:** `createHarvestWorkOrder` -> `applyHarvestCompletion`.
- **Engine mutation:** stand retired; lot minted with `moisturePct` (settled), `testWeight`, `grade`,
  `proteinPct`, `germinationPct`, `donRiskPct`, `fusariumRejected`, `wetHoldingHours`.
- **Scheduler/Night caller:** `src/farmbench/engine/market-system.ts#createMarketSystem` advances wet clocks
  and nightly shrink; drying through `src/farmbench/engine/drying.ts#dryGrainLot`.
- **Persisted state/invariants:** inventory lot quality record; `assertStateInvariants`.
- **Observation/alert:** predicted harvest moisture with ideal/maturity bands and `enablingTool: harvest_field`;
  storage risk readouts.
- **Ledger/NAV settlement:** drying fee/fuel and moisture dock reduce payable; lot enters inventory.

## Discrepancies

- **BAR-01 (High) / BAR-04 (Medium):** the moisture facts reach settlement, but the malting gate consumes
  *field* moisture against a 13.5% storage spec, and the harvest grade ceiling (13%) is tighter than the
  malting limit (13.5%), so a lot inside the malting spec can still lose the malting label.
- The stage-8 observability requirement is met; the defect is in how the moisture is used for malting, not
  in whether it is published.
