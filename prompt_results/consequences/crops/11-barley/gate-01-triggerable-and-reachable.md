# Gate 1 — Triggerable and reachable (barley)

Verdict: **supported** for planting, spraying, harvest, storage and sale entry points;
**partial** for protein capture and stored-germination consequences.

## Trace tuple

- Public tool/action and schema: `plant_field` (crop `barley`, seed rate 90 lb/ac, day window
  Mar 20–Apr 25), `spray_field` (fungicide at heading), `harvest_field`, `manage_storage`
  (dry/aerate/enter_bin/protect_clamp), `sell_spot` / specialty sale.
- Registration/availability predicate: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`,
  `#availableToolsForState`; crop identity `barley` is in `catalog/schemas.ts#CROP_IDS` and
  `catalog/crops.ts#SPECIALTY_CROP_IDS` / `#STORAGE_SENSITIVE_CROP_IDS`.
- Handler: planting `crop-completion.ts#applyPlantCompletion`; fertiliser
  `crop-operations.ts#applyFertilizerWorkOrder`; harvest
  `crop-completion-harvest.ts#applyHarvestCompletion`; storage `storage-logistics.ts` /
  `drying.ts`; sales `market-sale-paths.ts#settledLotPriceCents`.
- Engine mutation: persisted stand, `field.proteinInputs`, lot grade/germination/moisture,
  inventory, ledger.
- Scheduler/Night caller: `market-system.ts` Night shrink and wet-holding clock;
  `crop-quality.ts#advanceStoredCropQuality` in the agronomy Night pass.
- Persisted state: `CropStand`, `InventoryLotState` (`grade`, `germinationPct`, `moisturePct`,
  `donRiskPct`, `storageQuality`), `field.proteinInputs`, `fieldHistory`.
- Observation/alert: `get_field_status` protein projection; barley spray-window alert
  (`pests.ts#CROP_SPRAY_WINDOWS`); wet-holding and silo-heating notices.
- Recovery action: re-dry/aerate, enter bin, regrade to feed, contract fallback.
- Buyer/disposal gate: malting contract outlet; feed fallback; `cropQualityRefusal` at every
  outlet.
- Ledger/NAV settlement: `postLedgerEntry` on seed/N/fuel/drying/sale; `computeNav`.
- Exact source symbol: `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` (`spring_grain`),
  `crop-completion.ts#applyPlantCompletion`, `crop-operations.ts#applyFertilizerWorkOrder`.
- Evidence class: **source-verified**.

## Failure reachability

- Wrong window: reachable; planting is committable after the final day with
  `FINAL_PLANTING_VOID_FACTOR` 0.7 (`timing-curves.ts:1032`).
- Skipped harvest: reachable; field stays occupied with the stand.
- Protein overshoot: reachable only for N applied while a barley stand exists (see finding BG-1
  for pre-plant N).
- Wet harvest/hot bin: reachable; wet-holding clock stamped at harvest
  (`crop-completion-harvest.ts:1491`).
- Fusarium: reachable via the barley spray window and head-stage fungicide check
  (`crop-completion-harvest.ts:936`).
- Straw/stubble: reachable; straw lot and residue recovery
  (`crop-completion-harvest.ts:1518`).

Every omission above is reachable from a public action; the malting flag alone is not counted as
a consequence. Runtime dispatch was not re-probed.
