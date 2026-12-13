# Gate 1 — Triggerable and reachable (potato)

Verdict: **supported** for planting, spraying, harvest, storage and sale; **partial** for plow and
outlet refusal (see findings).

## Trace tuple

- Public tool/action and schema: `plant_field` (`potato`, 2,200 lb/ac), `spray_field`,
  `harvest_field`, `manage_storage` (enter_bin/dry/aerate), `sell_specialty` / `sell_spot`.
- Registration/availability: `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`;
  `potato` in `catalog/schemas.ts#CROP_IDS`, `catalog/crops.ts#SPECIALTY_CROP_IDS`.
- Handler: `crop-completion.ts#applyPlantCompletion`,
  `crop-completion-harvest.ts#applyHarvestCompletion`,
  `crop-operations.ts#applyFieldOperationCompletion`, `crop-zone-commit.ts` for zoned harvest.
- Engine mutation: stand, `field.cropQuality.blightPressure`, lot `grade`/`bruisePct`/
  `storageQuality` (`storability`, `curingDays`, `cellarRotPct`), inventory, `plowRequiredNext`.
- Scheduler/Night: `agronomy.ts` blight + `advanceStoredCropQuality`; `market-system.ts` shrink.
- Persisted state: `CropStand`, `InventoryLotState`, `FieldState.cropQuality`, `fieldHistory`.
- Observation/alert: `get_field_status` cure forecast (`observe-views.ts:2903`), root holding
  alerts (`crop-quality.ts#rootHoldingAlerts`), blight spray window.
- Recovery: replant, spray, careful lift, re-cure, sort, protect clamp, feed diversion, plow.
- Buyer/disposal gate: `market-sale-paths.ts#settledLotPriceCents`,
  `crop-quality.ts#cropQualityRefusal`, `#potatoOutletGradeDecision`.
- Ledger/NAV: seed/N/fuel/cure/freight/sale postings; `computeNav`.
- Exact symbols: `crop-quality.ts#potatoCureOutcome`,
  `crop-completion-harvest.ts#applyHarvestCompletion`.
- Evidence class: **source-verified**.

## Reachability notes

- Wrong window: committable with the calibrated potato window (`timing-curves.ts:395-403`) and
  final day 140.
- Generic planter/digger: scope checks exist at work-order creation/activation
  (`registry-work-order-activation.ts:1442`, `registry-work-order-harvest.ts:422`), so misuse is
  rejected rather than silently priced; harvest also prices bruise from stone load.
- Skipped harvest: field stays occupied.
- Runtime dispatch not re-probed.
