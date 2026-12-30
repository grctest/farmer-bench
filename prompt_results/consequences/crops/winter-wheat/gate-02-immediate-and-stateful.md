# Gate 2 — Immediate and stateful

**Verdict: Fully functional** (source-verified).

Every winter-wheat omission observed in this audit mutates persisted state on
the first tick that resolves it — never a notice-only or display-only change.

## Required trace tuple

| Element | Source-verified trace |
|---|---|
| Public tool/action and schema | `plant_field`, `spray_field`, `harvest_field`, `terminate_crop`, `manage_storage`; each returns a result envelope and books a persisted work order on acceptance. |
| Registration / availability predicate | Standard `TOOL_REGISTRY` phase predicates; planting additionally validates window/frost/residual-herbicide predicates. |
| Handler | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createHarvestWorkOrder`, `createTerminateWorkOrder`, `storageToolEntries` handlers. |
| Engine mutation | `applyPlantCompletion` → `createCropStand` (stand object with `vernalizationHours: 0`, `stage: 'planted'`); Night agronomy → `advanceStandDayWithClimate` / `advanceCropStandTick`; `applyHarvestCompletion` → `harvestToInventory` + `postHarvestLedger` (grain and straw lots); frost path → `evaluateCropKillGates` sets `stage: 'failed'`, `deathCause: 'frost'`. |
| Scheduler / Night caller | `createSchedulerSystem` completes work orders; agronomy system runs each tick in `runTick`. |
| Persisted state | `field.cropStand` (`stage`, `gddAccrued`, `vernalizationHours`, `cumulativeQuality`, `qualityHistory`, `infectionPressure`, `leafWetnessHours`, `shatterPct`, `deathCause`), `field.fieldHistory`, `state.inventory` lots, `state.ledger.postings`, `state.finance.cashCents`. |
| Observation / alert | `get_field_status` reads the persisted stand fields; alerts are limited to the generic `crop:infection:<field>` at pressure ≥0.5 (F4/F5 gaps). |
| Recovery action | `terminate_crop`, `harvest_field`, `manage_storage`, `spray_field`; each mutation posts once. |
| Buyer / disposal gate | `settledLotPriceCents` / `buildSettlementTicket` read persisted lot grade/moisture/DON/sprout; `cropQualityRefusal` (no winter-wheat branch — see F3). |
| Ledger / NAV settlement | `postLedgerEntry`; `computeNav` revalues the stand and inventory from the same state. |
| Exact source symbols | `engine/phenology.ts#createCropStand`, `#advanceCropStandTick`, `#advanceStandDayWithClimate`, `#stageForStandGdd`, `#stageHoldForStand`; `engine/agronomy.ts#createAgronomySystem`, `#quarterlyCropGdd`, `#chillingHoursSincePlanting`, `#waterStressKyDiagnostics`; `engine/crop-kill-gates.ts#evaluateCropKillGates`, `#frostKillGate`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/harvest.ts#harvestToInventory`. |
| Evidence class | source-verified. |

## First persisted mutation per trigger (all source-verified)

1. **Autumn planting** — `plant_field` → `applyPlantCompletion` →
   `createCropStand` writes `field.cropStand` with `cropId: 'winter_wheat'`,
   `vernalizationIncluded: true`, `vernalizationHours: 0`, `stage: 'planted'`,
   `plantingDay`, `plantingYear`. Seed is consumed and the planting work order
   cost posts. First mutation is the persisted stand + inventory/ledger.
2. **Night chilling** — `advanceCropStandTick` with `phase: 'night'` adds the
   chill delta to `vernalizationHours` and recomputes `stage` through
   `stageForStandGdd`. The stand is held at `'vegetative'` when chill is short
   and GDD would otherwise reach flowering.
3. **Late planting** — `plantingDateYieldFactor` /
   `calibratedPlantingYieldFactor` lower the stand's planting fitness at
   completion; the stand records the reduced `yieldPotentialPerAcre` and
   `cumulativeQuality` downstream. Persisted on the stand.
4. **Winterkill / frost** — `evaluateCropKillGates` clamps
   `gradedFrostFactor`/`cumulativeQuality` or writes `stage: 'failed'` with
   `deathCause` in the stand. Persisted.
5. **Drought at heading** — `quarterlyCropGdd` / ET deficit writes
   `waterStressKyDiagnostics` and lowers `cumulativeQuality` through the daily
   quality product; persisted in `qualityHistory`.
6. **Anthesis heat** — `floweringHeatYieldFactor` lowers
   `thermalQuality`; persisted in `qualityHistory`.
7. **Fusarium / missed head spray** — `infectionPressure` and
   `leafWetnessHours` persist on the stand; at harvest
   `fusariumTimingAdjustment` writes a downgraded `grade` onto the lot.
8. **Wet harvest / sprout** — `sproutDamagePctForHarvest` derives the sprout
   share from realized moisture, delay and rain; `harvestToInventory` persists
   `sproutDamagePct` and a `sprout_damaged`/`US No. 3` grade on the grain lot.
9. **Damp bin** — `store_grain` stamps `storedDay`/`handlingClass` and the
   wet-holding clock; Night `advanceWetHoldingClocks` /
   `grainNightShrinkLoss` mutate `moisturePct`, grade and quantity.
10. **Harvest** — `applyHarvestCompletion` mints the grain lot (and a paired
    `straw-bedding` lot when `recoveredStrawKg > 0`), clears the stand, and
    posts the harvest ledger entries. First mutation is the inventory lot plus
    ledger posting.

## Notes / caveats

- The state changes are real and persisted; none is a helper-only or
  notice-only effect.
- `donRiskPct` is **not** written on the whole-field winter-wheat lot (F3);
  the immediate disease grade change still persists, but the DON limb does not.
- No winter-wheat-specific Night alert accompanies the persisted mutation
  (F5).

_Evidence identity: seed 1 (seeds 2/3 repeats), standard ruleset, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizon; evidence class source-verified._
