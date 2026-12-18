# Gate 2 — Immediate and stateful (sugar_beet)

Verdict: **Pass.** Every required trigger changes persisted stand, lot, storage-quality, work-order,
ledger or liability state; none stops at a notice.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`, `sign_marketing_contract`, `donate` | source-verified |
| Registration/availability predicate | `availableToolsForState` filters by phase/domain; `manage_storage` at order 25, `store_root_crop` 26.5 | source-verified |
| Handler | `createPlantingWorkOrder`, `createHarvestWorkOrder`, `storageToolEntries`, `marketsToolEntries` | source-verified |
| Engine mutation | `applyPlantCompletion` → `createCropStand` (persisted `cropStand`, seed charge); `applyHarvestCompletion` → `harvestToInventory` mints the lot; `store_root_crop` → `storageQuality` (`clampCondition`, `clampHoldDays`, `ventilationOn`); `protectClampLot` → `storability` + `clampCondition: 'protected'`; Night → sugar/tare/`storageLossPct` rewrite | source-verified |
| Scheduler/Night caller | Scheduler completes orders; agronomy Night runs `advanceStoredCropQuality` and `applyRootFrostExposure` (`agronomy.ts:2196`,`:2203`) | source-verified |
| Persisted state | `field.cropStand`, `field.fieldHistory`, `plowRequiredNext`, `inventory[].storageQuality`, lot `valueCents`, `ledger` | source-verified |
| Observation/alert | `buildObservation` field, root-lot quality row, `CLAMP_HOLD_EXCEEDED`, `CONTRACT_FALLBACK_APPLIED` | source-verified |
| Recovery action | `protect_clamp` (paid), replant, till | source-verified |
| Buyer/disposal gate | `settledLotPriceCents`, forward settlement, `donate` | source-verified |
| Ledger/NAV settlement | Seed debit/cash or inventory credit (`postPlantingSeedExpense`); `protect_clamp` storage debit/cash credit 1,200 ¢; NAV prices the lot | source-verified |
| Exact source symbol | `crop-completion.ts#applyPlantCompletion`, `crop-completion-harvest.ts#applyHarvestCompletion`, `crop-quality.ts#harvestQualityOverlay`, `storage.ts#protectClampPaid` | source-verified |

## Immediate effects observed in source

- Planting persists a stand carrying `yieldPotentialPerAcre`, `plantingFitness`, population and seed
  quality; a cold seedbed that prices zero predicted seed quality is refused
  (`COLD_SEEDBED_ZERO_YIELD`), while a cold but non-zero seedbed only warns.
- Harvest mints one tonne lot `L-<order.id>` with `storageQuality.sugarContentPct`,
  `tarePct`, `storability`, `curingDays`, `storedYearIndex`/`storedDay`, and a `harvestReport`
  carrying `lifterBreakagePct` when the lifter was not scoped.
- `protect_clamp` is a state write plus a balanced ledger pair, and refuses an already protected
  lot with `PRECONDITION_FAILED` (no second charge in that call).
- Frost exposure writes quantity, value, grade and `storageLossPct` on the lot plus a
  `ROOT_FROST_EXPOSURE` notice.

No trigger in this audit's scope was found to produce a notice without a persisted mutation.
