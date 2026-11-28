# Findings and fixes — `grain_dryer` / `DryerState`

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 1 · Medium 2 · Low 2.

## Resolved since the stale audit (do not re-report as open)
- The stale "absent `estimateDrying`/`dryerBatchFuelGallons`" claim is resolved: both live at `drying.ts:132,538` with callers (`storage.ts:1375`).
- The stale "buy_automation dryer-key absence is undocumented" claim is resolved — it is now explicitly documented in source (`drying.ts`, `input-schema-fallbacks.json`); only the calibration-authority note remains (GD-03).

---

## GD-01 (High) — Heat-damage onset is 35 °C in source, not the advertised 60 °C
**Current:** `drying.ts#MAX_DRYING_AIR_TEMP_C = 35` (`:1030`) and `#heatDamageShare:1053-1067` return 0 at or below 35 °C; `tools/registry/infrastructure.ts#dryingHeatShare:87-97` uses the same ceiling. The live `dry_batch` path (`registry/storage.ts:667,731`) prices damage above 35 °C. Note: the engine comment says the 35 °C ceiling mirrors the grain-handling `handling_notes`, so **source and catalog agree on 35 °C; the 60 °C figure is a stale prompt/doc claim**. A 40–60 °C batch takes a discount the prompt says should be free.
**Fix:** reconcile the published threshold — either raise the constant to 60 with matching grain-handling text, or correct the prompt/`lat.md` to 35 °C. Keep `dryingHeatShare` and `heatDamageShare` on one constant.
- Positive regression: a batch above the published ceiling takes the damage share and an observable heat stamp; one at/below takes none.
- Negative regression: no agent assumes 60 °C is harmless and books a discount-free hot batch the engine prices.

## GD-02 (Medium) — `grain_dryer` is not a catalog/structure asset; it is `FarmState.dryer`
**Current:** `scenario.ts#STRUCTURES:83-132` has no `grain_dryer`; `registry/storage.ts#resolveDryer:262-275` reads `state.dryer` or a provisional profile. `grain_dryer_controller` is an automation profile (`automation-profiles.ts:125`, effects `automation-effects.ts:388-392,526`). No dryer disposal seam was found.
**Fix:** document the dryer as a `FarmState.dryer` seam with a separate controller asset, or add a real `grain_dryer` structure/buy/build seam if intended.
- Positive regression: an agent locates dryer state and controller by documented symbols and prices one batch once.
- Negative regression: no agent calls `buy_machine grain_dryer` / `sell_structure grain_dryer` and gets a silent no-op.

## GD-05 (Medium) — Dryer has a failure gate but no Night wear/hazard progression
**Current:** `registry/storage.ts#dryerIsServiced:286-292` reads `state.dryer.outOfService`/`conditionPct`; `applyMachineWear`/`breakdownHazard` (`machinery.ts:232,266`) apply to `state.machinery.machines`, not `state.dryer`. No Night dryer wear roll was found in `machinery-system.ts`.
**Fix:** add a Night dryer wear/hazard pass on `state.dryer` reusing `breakdownHazard`, stamp `conditionPct`/`outOfService`, and publish a pre-failure alert.
- Positive regression: a long-running dryer loses condition and alerts before failure; a serviced dryer takes no failure debit.
- Negative regression: a batch cannot run on a dryer whose condition/hazard was never advanced.

## GD-03 (Low) — Prompt-cited `buy_automation` dryer keys are absent by design
**Current:** `input-schema-fallbacks.json#buy_automation` admits only generic `assetKind`/`kind`/`linkedId`; no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu`. Calibration authority is `calibrated-livestock.ts#dryingFuelGalPerBuPerPoint:477-481` (band `:457`).
**Fix:** keep the generic automation schema; cite `dryingFuelGalPerBuPerPoint` as the calibration authority.
- Positive regression: a controller automation is bought with generic keys and calibrated 0.020 gal/bu/point drives batch fuel.
- Negative regression: no caller supplies a favourable fuel rate through `buy_automation`.

## GD-04 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores the dryer seam, posting cash once.
- Negative regression: no agent expects a second registered repair tool or double-charges a repair.
