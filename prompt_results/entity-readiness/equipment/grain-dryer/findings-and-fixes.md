# Findings and fixes — grain_dryer / DryerState

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 1 · Medium 2 · Low 2.

Stale prior-audit claims re-derived as **not current**: absent `estimateDrying`/`dryerBatchFuelGallons` claim (both live at `drying.ts:132,538` with callers); the `buy_automation` dryer-key absence is now explicitly documented.

---

## GD-01 (High) — Heat-damage onset is 35 °C in source, not the advertised 60 °C

**Current:** `engine/drying.ts#MAX_DRYING_AIR_TEMP_C = 35` (`drying.ts:1030`) and `#heatDamageShare` (`:1053-1067`) return 0 at or below 35 °C; `tools/registry/infrastructure.ts#dryingHeatShare` (`:87-97`) uses the same ceiling. The live `manage_storage action=dry_batch` path (`storage.ts:667`) prices damage above 35 °C, so a 40–60 °C batch silently takes a discount the 60 °C prompt says should not exist.

**Required / fix:** Reconcile the published threshold: change the constant to 60 with matching grain-handling profile text, or update prompt/`lat.md` to publish 35 °C. Keep `dryingHeatShare` and `heatDamageShare` on one constant.

- Positive regression: A 50 °C batch takes the published damage share and an observable heat stamp; a 30 °C batch takes none.
- Negative regression: No agent assumes 60 °C is harmless and books a discount-free hot batch that the engine prices at 35 °C.

## GD-02 (Medium) — `grain_dryer` is not a catalog/structure asset; the dryer is `FarmState.dryer`

**Current:** `scenario.ts#STRUCTURES` (`:83-132`) has no `grain_dryer`; `storage.ts#resolveDryer` (`:262-275`) reads `state.dryer` or a provisional profile. `grain_dryer_controller` exists only as an automation profile (`automation-profiles.ts:125`, effects `automation-effects.ts:526`). No dryer disposal seam was found.

**Required / fix:** Document the dryer as a `FarmState.dryer` seam with a separate controller asset, or add a real `grain_dryer` structure/buy/build seam if intended.

- Positive regression: An agent locates dryer state and controller by documented symbols and prices one batch once.
- Negative regression: No agent tries `buy_machine grain_dryer` or `sell_structure grain_dryer` and gets a silent no-op.

## GD-05 (Medium) — Dryer has a failure gate but no Night wear/hazard progression

**Current:** `tools/registry/storage.ts#dryerIsServiced` (`:286-292`) reads `state.dryer.outOfService`/`conditionPct`; `applyMachineWear`/`breakdownHazard` (`machinery.ts:232,266`) apply to `state.machinery.machines`, not `state.dryer`. No dryer Night wear roll was found in `machinery-system.ts`.

**Required / fix:** Add a Night dryer wear/hazard pass on `state.dryer` reusing `breakdownHazard`, stamp `conditionPct`/`outOfService`, and publish a pre-failure alert.

- Positive regression: A long-running dryer loses condition and alerts before failure; a serviced dryer takes no failure debit.
- Negative regression: A dry batch cannot run on a dryer whose condition/hazard was never advanced.

## GD-03 (Low) — Prompt-cited `buy_automation` dryer keys are absent by design

**Current:** `input-schema-fallbacks.json#buy_automation` admits only generic `assetKind`/`kind`/`linkedId`; there is no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu`. Calibration comes from `calibrated-livestock.ts#dryingFuelGalPerBuPerPoint` (`:477-481`, band at `:457`).

**Required / fix:** Keep the generic automation schema and cite `dryingFuelGalPerBuPerPoint` as the calibration authority.

- Positive regression: A controller automation is bought with generic keys and the calibrated 0.020 gal/bu/point drives batch fuel.
- Negative regression: No caller supplies a favourable fuel rate through `buy_automation`.

## GD-04 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`machinery.ts:1628`) and the structure branch only mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of a dryer reaches the registered `repair_structure` entry.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map and state that the slice is documentation-only.

- Positive regression: One provider-visible repair tool restores a dryer, posting cash once.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.
