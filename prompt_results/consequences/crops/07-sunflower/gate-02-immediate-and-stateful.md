# Gate 2 - Immediate and stateful

Verdict: **Functional.** The first effect of each sunflower omission is a persisted
state change (stand, field quality, pest pressure, inventory lot, wet clock or
ledger posting), not a notice alone.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_bees`, `manage_storage`, `sell_spot`, `sell_direct`, `settle_specialty_contract` |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; crop tools phase `M/A/E`; storage and sale tools are not sunflower-gated |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts` storage handlers; `markets-tool-sell-spot.ts`; `markets-specialty.ts` |
| Engine mutation | `CropStand.stage`, `gddAccrued`, `cumulativeQuality`, `birdDamagePct`, `infectionPressure`; `FieldState.cropQuality`; `InventoryLotState` (unit `lb`, `moisturePct`, `grade`, `valueCents`, `storageQuality`, `wetHoldingHours`, `wetHoldingLimitHours`); `ledger.postings` |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `market-system.ts#createMarketSystem` (Night shrink/heating/wet clock); `agronomy.ts#createAgronomySystem` (daily stand advance) |
| Persisted state | `fields[].cropStand`, `fields[].cropQuality`, `inventory[]`, `ledger.postings`, `notices[]` |
| Observation/alert | `observe.ts#buildObservation`; `observe-alerts.ts` head-rot, bird, infection, wet-limit and silo-heating notices |
| Recovery action | replant, spray, netting, aeration, disposal |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents`; `specialty-contracts.ts#specialtyIdentityGates` |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` |
| Source symbols | `phenology.ts#createCropStand`, `#advanceCropStandTick`; `crop-completion-harvest.ts#applyHarvestCompletion`; `harvest.ts#harvestToInventory`; `market-system.ts` Night shrink block; `storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk` |
| Evidence class | source-verified |

## First persisted mutation per trigger

| Trigger | First persisted mutation | Evidence |
|---|---|---|
| Out-of-window plant | `CropStand` created with `plantingFitness` reduced by the late slope and `yieldPotentialPerAcre` scaled by 0.7 when past the final date; field history row seeded with no yield (`field-history.ts#withFieldHistory`). | source-verified |
| Frost at flowering/seed fill | `CropStand.stage = 'failed'` with `deathCause = 'frost'` from `evaluateCropKillGates`; stand history retained. | source-verified |
| Drought/heat | Daily `cumulativeQuality` product falls through `dailyQualityProduct`; `qualityHistory` keeps the record. | source-verified |
| No hives | Flowering tick records `pollinationFactor` in `qualityHistory`; harvest multiplies the settled value factor by `harvestPollination` (0.925 floor at zero hives). | source-verified |
| Head rot / missed protectant | `stand.infectionPressure` and leaf-wetness persist; harvest stamps `diseasePressure`/`sprayedProtectant` in `harvestReport` and can set grade `US No. 2`/`sample`. | source-verified |
| Bird exposure | `stand.birdDamagePct` is stamped and/or the lot carries `birdDamagePct`; harvest reduces quantity by `(1 - birdDamagePct/100)`. | source-verified |
| Damp storage | `wetHoldingHours`/`wetHoldingLimitHours` set at bin entry; Night raises `storageQuality.storageLossPct`, reduces lot quantity and value, and may set a worse grade. | source-verified |
| Sale | Inventory lot quantity/value reduced; balanced cash/crop-sales ledger entry posted through `sellSpotLot`. | source-verified |

## Bounds

- Bird exposure is clamped to 0..30% (`wildlife.ts#BIRD_DAMAGE_MAX_PCT`).
- Pollination factor is clamped to `[0.85, 1.15]` by `advanceCropStandTick` and to
  `[1 - 0.15*s, 1 + 0.15*s]` by `pollinationFactor` (sunflower: 0.925..1.075).
- Storage loss shares are clamped (grade aging cap 0.95; heating rate 0.002/day).
- Grain moisture is validated 0..100.

## Limitation

No dispatcher invocation was executed, so "persisted" means written by a traced
source path, not observed in a run.
