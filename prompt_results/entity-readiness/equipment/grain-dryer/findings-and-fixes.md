# Findings and fixes — Grain dryer (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (5) — active counts: Critical 0 · High 1 · Medium 2 · Low 2

#### GD-01 — Heat-damage onset is 35 °C in source and catalog, not the advertised 60 °C [High]

Evidence class: source-verified. `engine/drying.ts#MAX_DRYING_AIR_TEMP_C = 35` (`:1030`) and `#heatDamageShare:1053-1067` return 0 at or below 35 °C; `tools/registry/infrastructure.ts#dryingHeatShare:87-97` uses the same ceiling and the live `dry_batch` path (`tools/registry/storage.ts:612,637`) prices damage above 35 °C. The grain-handling catalog `handling_notes` says 'Keep drying air below 35 C', so source and catalog agree; the 60 °C figure in the prompt is stale..

**Fix:** Reconcile the published threshold: either raise the constant to 60 with matching catalog text, or correct the prompt/`lat.md` to 35 °C. Keep `dryingHeatShare` and `heatDamageShare` on one constant.

**Positive regression:** A batch above the published ceiling takes the damage share and an observable heat stamp; one at or below takes none.

**Negative regression:** No agent assumes 60 °C is harmless and books a discount-free hot batch the engine prices.

#### GD-02 — `grain_dryer` is not a catalog/structure asset; it is `FarmState.dryer` [Medium]

Evidence class: source-verified. `engine/scenario.ts#STRUCTURES:85-134` has no `grain_dryer`; `engine/state/types.ts:445-446,533` persists `FarmState.dryer` as `DryerAssetState`, and `tools/registry/storage.ts#resolveDryer:267` reads it or a provisional profile. `grain_dryer_controller` is an automation profile (`engine/automation-profiles.ts:125`, effects `engine/automation-effects.ts:526`). No dryer disposal seam was found..

**Fix:** Document the dryer as a `FarmState.dryer` seam with a separate controller asset, or add a real `grain_dryer` structure/buy/build seam if intended.

**Positive regression:** An agent locates dryer state and controller by documented symbols and prices one batch once.

**Negative regression:** No agent calls `buy_machine grain_dryer` / `sell_structure grain_dryer` and gets a silent no-op.

#### GD-05 — Dryer has a failure gate but no Night wear/hazard progression [Medium]

Evidence class: source-verified. `tools/registry/storage.ts#dryerIsServiced:291` reads `state.dryer.outOfService`/`conditionPct`; `engine/machinery.ts#applyMachineWear:232` and `#breakdownHazard:266` apply to `state.machinery.machines`, not `state.dryer`. No dryer wear roll exists in `engine/machinery-system.ts` or `engine/tick.ts` (no `state.dryer` reference)..

**Fix:** Add a Night dryer wear/hazard pass on `state.dryer` reusing `breakdownHazard`, stamp `conditionPct`/`outOfService` and publish a pre-failure alert.

**Positive regression:** A long-running dryer loses condition and alerts before failure; a serviced dryer takes no failure debit.

**Negative regression:** A batch cannot run on a dryer whose condition/hazard was never advanced.

#### GD-03 — Prompt-cited `buy_automation` dryer keys are absent by design [Low]

Evidence class: source-verified. `tools/input-schema-fallbacks.json#buy_automation` admits only generic `assetKind`/`kind`/`linkedId`; no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu`. Calibration authority is `engine/calibrated-livestock.ts#dryingFuelGalPerBuPerPoint:478` with band 0.018–0.022 (`:458`)..

**Fix:** Keep the generic automation schema; cite `dryingFuelGalPerBuPerPoint` as the calibration authority.

**Positive regression:** A controller automation is bought with generic keys and calibrated 0.020 gal/bu/point drives batch fuel.

**Negative regression:** No caller supplies a favourable fuel rate through `buy_automation`.

#### GB-01 — `repairStructureToolEntries` is a filter alias, not a separate registration [Low]

Evidence class: source-verified. `tools/registry/machinery-repair.ts:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1547`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`)..

**Fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.

**Positive regression:** One provider-visible repair tool restores a failed bin/silo.

**Negative regression:** No agent expects the slice to be a second registration or double-charges a repair.


## Now-fixed items (claim re-verified as resolved)

The stale 'absent `estimateDrying`/`dryerBatchFuelGallons`' claim is resolved: both live at `engine/drying.ts:132,538` with callers (`tools/registry/storage.ts:1375`). source-verified.

The stale 'buy_automation dryer-key absence is undocumented' claim is resolved at `engine/drying.ts` and `input-schema-fallbacks.json`; only the calibration-authority nuance remains (GD-03). source-verified.

## Withdrawn / downgraded historical claims

- Stale 'absent drying helpers' and 'undocumented automation schema' claims are withdrawn.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
