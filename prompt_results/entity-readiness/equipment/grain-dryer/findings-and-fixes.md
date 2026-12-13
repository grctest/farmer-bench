# Findings and fixes - Grain dryer

1 High, 3 Medium, 1 Low. No Critical. Source-verified unless noted.

## GD-06 (High) - The dryer fixed asset cannot be acquired, sold or valued

- Where: `src/farmbench/engine/state/types.ts#DryerAssetState` 587-595; `src/farmbench/tools/registry/storage.ts` `dry_batch`/`refuel_dryer`; `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` 2638-2682; `src/farmbench/engine/machinery.ts#dryerResaleValueCents`/`#dryerAuctionSettlement`/`#withDryerDisposed` 2145-2179; `src/farmbench/engine/scoring.ts`.
- Why: no tool writes `state.dryer`; the standard opening has none; disposal helpers are test-only; the dryer is absent from NAV and observation. Drying runs on the provisional fallback, and the bought `grain_dryer_controller` idles with `AUTOMATION_NO_DRYER`.
- Fix: expose dryer acquisition/build and disposal (settle `dryerAuctionSettlement`, call `withDryerDisposed`, clear the controller), include the dryer in NAV/observation, and require it for the controller.
- Positive regression: buying a dryer sets `state.dryer`; the controller dries at Night; selling posts net proceeds once and removes asset + controller.
- Negative regression: without a dryer the controller idles and no fuel posts; a second sale returns unknown and posts nothing.

## GD-05 (Medium) - No dryer wear, breakdown or service caller

- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying`; `src/farmbench/tools/registry/storage.ts#dry_batch`; `infrastructure-assets.ts#serviceDryer`.
- Why: `conditionPct` is only ever written to 100 by the unwired service function; no wear from hours, no breakdown roll, no pre-failure alert. The `DRYER_BROKEN` gate cannot be produced in a standard run.
- Fix: a shared `useDryer` wear/hazard in both batch paths, a bounded breakdown stamping `outOfService`/ready tick, a condition alert, and a wired service action.
- Positive regression: many batches lower condition; a service restores it.
- Negative regression: one small batch leaves condition unchanged and raises no alert.

## GD-07 (Medium) - No public repair/service and no weather/flood exposure for the dryer

- Where: `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` and `#repairStructureToolEntries` 646-657; `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts` 149-176); `applyStructureWeatherDamage`/`protectAssetsFromFlood` (infrastructure-assets.ts).
- Why: `state.dryer` is neither a machine nor a structure nor a supported infrastructure kind, so `DRYER_BROKEN` names `repair_infrastructure_asset` which rejects it; storms and flood cannot reach it.
- Fix: model the dryer as an infrastructure asset kind (or add explicit dryer branches) with repair, inspection, storm/flood protection and a double-claim guard.
- Positive regression: a broken dryer is serviced for the published cost and dries again; a storm lowers its condition and flood protection covers it.
- Negative regression: a second service in the same tick is refused without a second debit; a protected dryer takes no flood damage.

## GD-01 (Medium) - Split heat-damage onset and a dead, inconsistent helper

- Where: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` 1888, `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` 1904, `#heatDamageShare` 1937-1955, `#cropHeatDamageShare` 1960-1985; `src/farmbench/tools/registry/infrastructure.ts#dryingHeatShare` 118-128.
- Why: generic grain damages above 60 C but dry bean above 35 C (documented), while `dryingHeatShare` is dead and its comment claims a 35 C default though it defaults to 60. There is no calibration action for the fuel-rate field.
- Fix: name the crop ceilings in the tool description/readouts, delete or correct and wire `dryingHeatShare`, and publish the fuel band/rate as read-only status.
- Positive regression: 40 C damages dry bean, not corn.
- Negative regression: 70 C damages both.

## GD-08 (Low) - Dryer burn is priced through the diesel delivered-fuel authority

- Where: `src/farmbench/engine/drying.ts#dryerFuelCostCents` 1045-1058; `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`.
- Why: the burner's gallons are converted to litres and priced at the delivered diesel price/tiers; there is no propane product or dryer-fuel quote, so a fuel shock moves dryer cost as if it burned diesel.
- Fix: add a dryer/propane fuel product (or a dedicated price constant) and post it to the same fuel ledger accounts.
- Positive regression: a propane-specific price change moves the dryer bill.
- Negative regression: a diesel-only shock leaves the dryer bill unchanged.
