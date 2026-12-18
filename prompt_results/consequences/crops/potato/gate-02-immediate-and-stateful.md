# Gate 2 — Immediate and stateful (potato)

Verdict: **Pass** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `store_root_crop`, `configure_root_store`, `manage_storage action=protect_clamp`, `sell_spot`, `sell_direct`, `settle_specialty_contract`, `process_harvest_lot` |
| Registration / availability predicate | phase-gated by `availableToolsForState`; no potato-specific prerequisite |
| Handler | `fieldWorkToolEntries`, `storageToolEntries`, `marketsToolEntries`, `specialtyMarketToolEntries`, `marketChannelsToolEntries`, `cropAnimalExpansionToolEntries` |
| Engine mutation | see rows below |
| Scheduler/Night caller | agronomy Night; scheduler completion; market-system Night; finance Night |
| Persisted state | stand, blight pressure, lot grade/bruise/moisture/storage quality, plow flag, contracts, ledger |
| Observation/alert | `get_field_status`, notices, `buildObservation` |
| Recovery action | replant, spray, clamp protect, cellar correction, sort/process, donate, plow |
| Buyer/disposal gate | `settledLotPriceCents`; specialty settlement; donation |
| Ledger/NAV settlement | `postLedgerEntry`, `computeNav` |
| Exact source symbol | `crop-completion.ts#applyPlantCompletion`; `agronomy.ts#createAgronomySystem`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts#store_root_crop`; `crop-quality.ts#advanceStoredCropQuality`; `harvest.ts#harvestToInventory` |
| Evidence class | source-verified |

## First material effect per trigger

| Trigger | First persisted mutation | Symbol |
|---|---|---|
| Optimum plant | `field.cropStand` created with GDD target 1,350, population, seed quality, planting fitness, valuation; seed lot consumed and seed expense posted once when the order binds | `crop-completion.ts#applyPlantCompletion`, `registry-work-order-planting.ts` |
| Late plant | lower `yieldPotentialPerAcre` (late tiers × 0.7 void factor) | `timing-curves.ts#calibratedPlantingYieldFactor`, `#FINAL_PLANTING_VOID_FACTOR` |
| Cold plant | `COLD_SEEDBED_ZERO_YIELD` refusal below 7.2 °C; lower seed quality above it | `registry-work-order-planting.ts`, `varieties.ts#germinationFactor` |
| Humid night on a whole-field potato stand | `field.cropQuality = { cropId: 'potato', blightPressure }` at Night | `agronomy.ts` lines 1541–1570 |
| Skipped spray | `cumulativeQuality` falls through `potatoBlightQuality`; harvest values blight |
| Harvest | lot minted with `grade`, `storageQuality.storability/storageLossPct/curingDays`, `bruisePct`; stand removed; plow flag set; harvest history row written | `crop-completion-harvest.ts`, `harvest.ts#harvestToInventory` |
| Root storage | lot assigned `storageStructureId`, `holdingTempC`, `holdingRhPct`, `clampCondition`, `clampHoldDays`, `ventilationOn` | `storage.ts#store_root_crop` |
| Warm/wet Night | `storageLossPct` and `cellarRotPct` rise; quantity/value shrink, grade regrades down | `crop-quality.ts#advanceStoredCropQuality` |
| Freezing Night | unprotected root lot loses 0.5%/°C (max 5%), regrades, notice `ROOT_FROST_EXPOSURE` | `crop-quality.ts#applyRootFrostExposure` |
| Protect clamp | storability +0.1 to cap 0.95, `clampCondition: 'protected'`, 1,200¢ ledger entry | `storage.ts#protectClampPaid`, `crop-quality.ts#protectClampLot` |
| Sale | inventory consumed; cash/receivable and `crop_sales` posted once | `markets.ts#sellSpotLot` |

The first effect is a real persisted state change, not a flag: the stand, pressure, lot quality and ledger all move. [source-verified]
