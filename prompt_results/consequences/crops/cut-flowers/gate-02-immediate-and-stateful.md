# Gate 2 — Immediate and stateful

Run identity: seed `1`, ruleset `standard`, standard opening, observability `full`, detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Runtime **not re-probed**.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field` (`field-work.ts:646`), `manage_storage` action `hold_flowers` (`storage.ts:2348`), `settle_florist_demand` (`diversification.ts:600`), `sell_direct` (`market-channels.ts:466`), `end_phase`/`end_day` for the Night pass. |
| Registration / availability predicate | `TOOL_REGISTRY` superset (`registry.ts:844`); phase `M/A/E` for settlement and holding; harvest phase per its entry. |
| Handler | `applyZoneDECommit` harvest (`crop-zone-commit.ts:1006-1273`), `applyFlowerHarvestCompletion` (`crop-completion.ts:1380`), `holdFlowers` (`storage.ts:1758`), `settleFloristDemand` (`flower-enterprise.ts:470`), `advanceStoredCropQuality` (`crop-quality.ts:1264`). |
| Engine mutation | Cut: `cutsThisYear + 1`, stand reset (`stage: planted`, `gddAccrued: 0`, `cumulativeQuality: 1`, `qualityHistory: []`) or stand cleared on the final cut; bunch lot appended (`crop-zones.ts:1435-1480`, `crop-completion.ts:1614-1644`, `:1723`). Hold: `storageStructureId`, `holdingTempC`, `holdingRhPct`, `storedYearIndex/Day` (`storage.ts:1826-1843`). Settlement: inventory removal/relabel and `flowerDemand.settlements` append (`flower-enterprise.ts:583-659`). Night: `flowerQuality` grade/turgor/damage/vase life plus `storageLossPct` and lot quantity/value (`crop-quality.ts:1334-1363`). |
| Scheduler / Night caller | Zone commits at `scheduler/index.ts:1167` and `:2661`; Night decay in `agronomy.ts:2196-2201`; Night notices in `labor-system.ts:534`. |
| Persisted state | `field`/`zone.cropStand.flowerCutting`, `standStatus`, `inventory[]` (`quantity`, `grade`, `valueCents`, `storageQuality.flowerQuality`, `storageStructureId`), `extendedSystems.flowerDemand.settlements`, `extendedSystems.flowerCutLabour.postings`, ledger postings. |
| Observation / alert | Field cut readout (`observe-views.ts:3395-3412`), inventory flower rows (`observability.ts:342-369`), Night `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` and `FLOWER_SETTLEMENT` notices (`flower-enterprise.ts:1007-1033`). |
| Recovery action | Re-cool with `hold_flowers`, sell before expiry, settle demand, dispose cull. |
| Buyer / disposal gate | `persistedFlowerSaleGrade` (`flower-quality.ts:235-250`) at every outlet; `flowerLotHoldingFailed` forces cull (`infrastructure-assets.ts:554-576`). |
| Ledger / NAV settlement | Cash debit/credit on florist settlement and disposal; lot `valueCents` and growing-crop value feed `computeNav` (`scoring.ts:771-773`, `:1490`). |
| Exact source symbol | `flower-contract.ts#FlowerCuttingState`; `flower-quality.ts#FlowerQualityState` / `#advanceFlowerQuality`; `flower-enterprise.ts#FlowerDemandSettlement`. |
| Evidence class | source-verified. |

## State-changing consequences (pass)

- **Cut** persists the counter, stand reset and an integer bunch lot (`harvestToInventory` rounds quantity, `harvest.ts:843-846`); a fourth cut clears the stand and writes field history (`crop-completion.ts:1614-1625`).
- **Hold** persists real cooler identity and setpoints; caller temperature/grade/price arguments are ignored and echoed (`storage.ts:1814-1821`).
- **Night decay** monotonically reduces vase life, raises damage, downgrades the ladder and forces `cull` at zero vase life or 75 % damage (`flower-quality.ts:177-208`); the lot's `storageLossPct`, quantity and value are written in the same record (`crop-quality.ts:1350-1362`).
- **Demand settlement** removes bunches, writes a keyed `${yearIndex}:${cropId}:${day}` record and posts cash exactly once (`flower-enterprise.ts:496-500`, `:614-659`).
- **Disposal** removes bunches through the pro-rating `consumeInventoryQuantity` (`storage-logistics.ts:873-917`) and posts a balanced `losses`/`cash` entry (`flower-enterprise.ts:717-725`).

## First-effect failures

1. **Neglected water/N/pollination writes no stand state on zones.** `advanceZoneTick` receives no `quality` (`agronomy.ts:2124-2170`), so `dailyQuality` stays on thermal/kill channels only and `cumulativeQuality` is computed from neutral water/nutrient/pest/physical/management samples (`crop-zones.ts:800-820`, `phenology.ts:831-869`). See F1.
2. **Whole-field warm hold writes no failure state.** The harvest stamps cooler setpoints before any cooler assignment (`crop-completion.ts:1542-1549`), so `advanceStoredCropQuality` reads `holdingTempC` 3.5 / `holdingRhPct` 92.5 even with no `storageStructureId` (`crop-quality.ts:1312-1327`). See F2.
3. **Pollination changes only `biologicalYieldPerAcre`** (`phenology.ts:818-824`) and the whole-field cut recomputes biological yield from potential × cumulative quality instead (`crop-completion.ts:1562-1565`); the quality overlay never reads it (`flower-quality.ts:56-80`, `:85-130`). See F6.
4. **Partial florist settlement leaves inconsistent lot state:** quantity shrinks and grade becomes `cull`, but `valueCents` is inherited unchanged (`flower-enterprise.ts:588-613`), so the lot's value no longer matches its quantity or grade. See F5.

## Verdict

**Partially functional.** The cut, hold, decay, settlement and disposal mutations are real and persisted, but three named care failures (water/N, pollination, warm hold on the whole-field path) produce no first material state change, and one settlement writes self-inconsistent lot state.
