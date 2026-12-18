# Gate 4 - Propagating

Real callers must reach crops, livestock, milking/cooling, other fields,
neighbours, energy/power and shared capacity. All rows are **source-verified**
unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `manage_water_ops`, `manage_livestock`, `harvest_field`, `sell_spot`, `donate` |
| Registration/availability predicate | Phase-gated; herd actions require livestock ownership |
| Handler | `field-work.ts`, `water-operations.ts`, `tools/livestock/registry-livestock.ts`, `markets-tool-sell-spot.ts`, `community.ts` |
| Engine mutation | `agronomy.ts` (soil-water flux, kill gates, yield), `livestock-tick.ts`, `crop-zones.ts#advanceZoneTick`, `infrastructure-assets.ts#applyPumpDependentOrderExposure` |
| Scheduler/Night caller | `tick.ts#CANONICAL_SYSTEM_ORDER`: scheduler → agronomy → livestock → machinery → labor → markets → finance |
| Persisted state | Soil water, cropStand quality/yield, herd water reserve/quality/health, machine/asset condition, notices |
| Observation/alert | Crop stress alerts, stock-water notices, pump-dependent notice, winterisation alert |
| Recovery action | Irrigate, repair, heat trough, winterise |
| Buyer/disposal gate | Harvest lot grade and sale paths |
| Ledger/NAV settlement | Crop NAV from `growingCropValueCents` and harvested lots; herd NAV; machinery/structure NAV |
| Exact source symbol | `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** The crop and livestock paths are real; the
milking/cooling path is indirect, and the frost propagation is misfired.

## Spread paths that are real

- **Crops** - `applyIrrigateCompletion` raises `field.soil.waterMm`. The
  agronomy tick reads that water through `updateSoilWithFlux` →
  `waterFilledPoreSpace` and `etWaterQualityFactor` (actual vs potential ET),
  then applies `waterloggingStressFactor`, `kyForCropStage` stress and the kill
  gates (`crop-kill-gates.ts#evaluateCropKillGates`). Harvest prices the
  resulting stand through `harvestedYield`/`biologicalYield`
  [source-verified].
- **Livestock** - `livestock-tick.ts#herdHasTickReserves` calls
  `water-operations.ts#waterSystemStatus`; a shortfall on Night adds the
  `careStatus` health penalty (`finalizeHerdTick`), and
  `livestock-tick-helpers.ts#drinkableWaterShare` applies freeze, persisted
  nitrate/salinity quality and trough sizing to herd water. A failed water
  system also refuses the `manage_livestock`/`manage_animal_care` water fill
  with `PREREQUISITE` [source-verified].
- **Other fields sharing the well** - `pumpDependentOrdersGate` is field-scoped
  only when `fieldId` is supplied; `applyPumpDependentOrderExposure` emits a
  notice for each active irrigation field, and `waterSystemStatus`'s
  `failedPumpAssetIds` is farm-wide (any failed pump can block stock water)
  [source-verified].
- **Neighbours** - a setback breach multiplies irrigation efficacy by 0.7 and,
  on the fourth completed breach in a season,
  `field-work-irrigation-gates.ts#assertIrrigationOrderGates` calls
  `recordViolation(community_complaint)`, feeding the neighbour complaint
  path [source-verified].
- **Energy/power** - pumping energy posts to `utilities`; pivot fuel is drawn
  from its 100 L tank; power outages pause serviced automation, not irrigation
  orders.
- **Shared crew capacity** - a pivot order binds an operator; the same owner
  hours and crew slots gate other orders through `capacityResourcesForState`.

## Spread paths that are weak or misfired

- **Milking/cooling** - there is no direct water-system gate on dairy collect
  or bulk-tank cooling. The cascade is indirect through herd health/care and
  water reserve, plus the separate cooler failure path. The audit could not
  prove a water-failure → milking refusal chain.
- **Frost protection** - `advanceWaterOpsNight` (labor system, index 9) stamps
  `frostGuardOrdinal` after agronomy (index 4) has already run for that Night.
  Agronomy reads the guard only when `frostGuardOrdinal === today - 1`
  (`agronomy.ts` `guardedLastNight`), so the paid arm is consumed the following
  Night. On that following Night, `crop-zones.ts#advanceZoneTick` multiplies
  thermal quality by `frostSurvivalFactor` (0.7 or 0.85) even when
  `gradedFrostFactor` is 1, so the paid arm lowers quality on a non-lethal
  night. See `findings-and-fixes.md` FB-11-02.
