# Gate 1 — Triggerable and reachable (pumpkin)

Verdict: **Partially functional** (source-verified; not re-probed).

Public planting, holding and sale paths reach most pumpkin consequences, but the intended hand-pick harvest path is not enforced on the default zoned field, no catalog harvest implement covers pumpkin, and no pumpkin grade refusal exists at a specialty buyer.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `plant_field` (`field_work`, phase `*`); `harvest_field` (phase `*`); `hold_produce` (`storage`, M/A/E); `sell_spot` (markets, E); `sell_direct` (markets, M/A/E); `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract` (markets, M/A/E); `manage_harvest` (`field_work`, M/A/E); `activate_work_order` (scheduler, M/A/E); `sign_marketing_contract` (markets, M/A/E); `manage_storage` (storage, M/A/E). Schemas are closed through `schemaWithExtraArgs` / `validateToolArgs`. |
| Registration/availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` contains all of them; `availableToolsForState` filters only by phase, `tool.available`, `tool.prerequisite` and the livestock-only set. None is pumpkin-gated, so all are provider-visible in a standard run.
| Handler | `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts`); `createHarvestWorkOrder` / `createZonedHarvestWorkOrder` (`tools/registry-work-order-harvest.ts`); `hold_produce` handler (`tools/registry/storage.ts:3126`); `sellSpotToolEntries`; `marketChannelsToolEntries`; `specialtyMarketToolEntries`. |
| Engine mutation | `engine/crop-completion.ts#applyPlantCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion` and `engine/crop-zone-commit.ts#applyZoneDECommit`; `engine/crop-quality.ts#advanceStoredCropQuality`; `engine/market-sale-paths.ts#settledLotPriceCents`; `engine/markets.ts#sellSpotLot`; `tools/registry/markets-specialty.ts#postSpecialtySettlement`. |
| Scheduler/Night caller | `engine/scheduler/index.ts` completes crop orders at `applyCropWorkOrderCompletion`; the Night agronomy pass calls `advanceStoredCropQuality` (`engine/agronomy.ts:2194-2201`); the Night market pass settles forward contracts (`engine/market-system.ts` → `settleDueForwardContracts`). |
| Persisted state | Zone/field `cropStand` (stage, GDD, `plantingFitness`, `cumulativeQuality`, `qualityHistory`, `frostDamagePct`); inventory lot (`valueCents`, `grade`, `bruisePct`, `storageQuality{handlingClass, storedYearIndex, storedDay, storageLossPct, chillingPct, holdingTempC, holdingRhPct}`); `fieldHistory`; `market.contracts`; `extendedSystems.signedSpecialtyContracts`; `apiaryContracts`. |
| Observation/alert | `engine/observe.ts#buildObservation`; `observe-alerts.ts#fieldDecisionProjection` (pollination block, pumpkin frost alert, handling alert); `observe-alerts.ts#environmentalReadinessAlerts` (unharvested marker); `observe-views-slices.ts` (produce holding window). |
| Recovery action | `plant_field` replant, `terminate_crop`, `hold_produce` (re-record conditions), `manage_harvest action=crew`, `process_harvest_lot` (graded line), `donate`. |
| Buyer/disposal gate | `settledLotPriceCents` refusal (`NO_CONTRACT`, `CROP_QUALITY_REFUSED`, `UNSELLABLE_CROP`); `sellSpotLot` re-checks the authoritative quote; `sell_direct` force-sale disposal for unsound lots; `donate` intake. |
| Ledger/NAV settlement | `engine/ledger.ts#postLedgerEntry`; `sellSpotLot` posts cash/receivables debit and `crop_sales` credit; `postSpecialtySettlement` does the same; `engine/scoring.ts#computeNav` sums `lot.valueCents` into inventory and `growingCropValueCents` into growing crops. |
| Exact source symbols | `catalog/data/crops/pumpkin.json`; `catalog/crops.ts#findCropDefinition`, `#SPECIALTY_CROP_IDS` (pumpkin member), `#STORAGE_SENSITIVE_CROP_IDS` (pumpkin absent); `catalog/seed-populations.ts#seedPopulationForCrop` (`pumpkin` 2,500–12,000 seeds/ac, 3,500 seeds/lb); `engine/timing-curves.ts#PLANTING_SLOPES.pumpkin`; `engine/market-sale-paths.ts#CONTRACT_SALE…` consumers. |
| Evidence class | source-verified |

## What is reachable

- **Late/early planting:** `plant_field` is public and the catalog window is a non-blocking warning (`tools/work-order-planning.ts#outsideCatalogWindowWarning`). Below 12 °C soil, `plantingSeedbedAssessment` returns `predictedSeedQuality = 0` and the call is refused `COLD_SEEDBED_ZERO_YIELD`; between 12 °C and ~20 °C it is allowed with reduced seed quality. Past the final planting day (Jan day 160) the stand carries the 0.7 `FINAL_PLANTING_VOID_FACTOR`.
- **Frost before harvest:** kill gates run for non-mature stands; a mature stand keeps the named 14-day fruit-injury at harvest. Reachable.
- **Unharvested field:** simply omitting `harvest_field` leaves the stand and the planting-only history row. Reachable.
- **Warm/chilled holding:** `hold_produce` is always available and accepts any produce lot; the Night pass consumes the recorded temperature/RH. Reachable.
- **Buyer refusal:** `NO_CONTRACT` is reachable because `pumpkin` is in `CONTRACT_SALE_STRICT_CROPS`; unsound-lot refusal is reachable only for the grades in `UNSOUND_LOT_GRADES`.

## What is not reachable as specified

- **The intended hand-pick harvest gate.** `HAND_HARVEST_LABOUR.pumpkin` (3 crew / 8 h/ac / 12,000 ¢/ac) is checked only in the whole-field branch of `createHarvestWorkOrder` (`tools/registry-work-order-harvest.ts:577-601`). The opening field is zoned, so `harvest_field` always takes `createZonedHarvestWorkOrder` (line 260-263), which has no crew check, and `activate_work_order` (`tools/registry-work-order-activation.ts#activateOperationWorkOrder`) never re-checks a crew. See finding F-02.
- **A pumpkin-covering harvest implement.** `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts`) treats a defined empty `crop_scope` as covering nothing, and both combines publish `crop_scope: []`; no header or specialist lists `pumpkin`. A headerless pumpkin harvest therefore cannot bind a harvest machine through activation or auto-dispatch. The contractor harvest branch (`tools/registry/machinery/hire-contractor.ts:866-994`) bypasses activation but requires a whole-field `field.cropStand`, which the zoned planting path never writes. See findings F-00 and F-02 and the reachability note in `verification.md`.
- **Grade refusal at a specialty buyer.** No pumpkin outlet consults a grade decision table; `potatoOutletGradeDecision` is potato-only. A chilled/rotted/C lot is accepted at `processor`/`food_hub`/`direct_csa` and can settle `fresh_pumpkin` with its premium. See finding F-01.
- **A `processor` pumpkin outlet.** No channel or programme row identifies a pumpkin processor; `markets.json` lists pumpkin only for `direct_local`, `direct_csa` and `food_hub`, and the `fresh_pumpkin` programme carries no processor identity. The `processor` label is reachable only as a response field.
