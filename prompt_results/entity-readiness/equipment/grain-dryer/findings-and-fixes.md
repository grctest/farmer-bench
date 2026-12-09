# Findings and fixes: Grain dryer

Counts: **Critical 0 · High 2 · Medium 2 · Low 1**. Enhancement pass: +1 Medium (NEW-01) - see the summary at the end.

---

## GD-01 (High, mechanism corrected) - Heat-damage onset for dry beans is 35 C, not the advertised 60 C

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` (1467),
  `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (1476), `#cropHeatDamageShare` (1530-1551).
- **Why it matters:** the entity is advertised as "heat damage only above 60 C", but a
  dry-bean lot is damaged above 35 C (`maxDryingAirTempCForCrop`). An agent planning a
  50 C bean batch believing the 60 C ceiling will silently earn a `heat_damaged` grade and a
  value haircut. The band is documented in a code comment but is not disclosed by the
  batch plan unless `cropId` is passed (`drying.ts:775-805`). [Corrected in the enhancement
  pass - see below: the live handler applies the generic 60 C onset, not 35 C.]
- **Fix:** surface `maxDryingAirTempC` for the lot's crop in `dry_batch` output and the
  observation, and refuse a planned air temperature above the crop ceiling instead of only
  pricing damage afterward.
- **Positive regression:** dry beans at 50 C are refused (or warned) before any value loss.
- **Negative regression:** corn at 50 C dries with zero heat share.
- **Correction (enhancement pass):** `lat.md/crop-operations.md` (line 35) documents that dry
  beans dry under a 35 C air ceiling, and the 35 C band exists in the engine helpers
  (`maxDryingAirTempCForCrop`, `drying.ts:1482-1486`; `cropHeatDamageShare`,
  `drying.ts:1530-1551`) but the live `dry_batch` handler never reaches it: `dryBatch` calls
  `planDryerBatch` without `cropId`/`dryingTempC` (`storage.ts:898-904`), prices heat with the
  generic `dryingHeatShare` (60 C onset, `registry/infrastructure.ts:99-109`), and returns
  `maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C` = 60 at `storage.ts:1059` and `:1212`. The dry-bean
  storage readout does publish 35 C (`drying.ts:1414-1416`), so the agent sees 35 C in storage
  status and 60 C in the batch result. `dryGrainLot`'s dry-bean seam (`drying.ts:500-535`) is
  likewise dead from the tool path because both callers omit the `dryingTempC` argument
  (`storage.ts:950`, `:1076`). Severity stays High: the published bean ceiling is advertised but
  not enforced, and a bean lot can be dried at 60 C with no heat penalty.
- **Fix assessment (enhancement pass):** Needs improvement. Refusing a caller air temperature is
  not the first step - `dryingTempC`, `capacityBuPerHour` and `fuelLitresPerBu` are already
  echoed as `ignoredArgs` (`storage.ts:866-872`).
- **Improved fix:** in `dryBatch`, pass the lot's crop id into the crop-aware authority
  (`cropHeatDamageShare({...}, lot.productId)` or `planDryerBatch(..., {cropId})`), return
  `maxDryingAirTempC: maxDryingAirTempCForCrop(lot.productId)`, and use the same ceiling in the
  `heat_damaged` stamp and notice text. Keep the 60 C generic ceiling for non-bean crops.

## GD-02 - No acquisition path ever creates the dryer asset; metered fuel is skipped

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/state/types.ts#DryerAssetState` (539-548);
  `src/farmbench/tools/registry/storage.ts` lines 849-861, 998-999;
  `src/farmbench/engine/automation-effects.ts` (435-453).
- **Why it matters:** `state.dryer` is declared and read but no handler in the searched
  source writes it (only `serviceDryer` restores an existing one and `withDryerDisposed`
  removes one). With no dryer, `dryBatch` sets `fuelCostCents = 0` (`storage.ts:998-999`),
  so the metered fuel burn is never charged, and the `grain_dryer_controller` automation
  idles with `AUTOMATION_NO_DRYER` (`automation-effects.ts:435-444`). The fixed asset the
  audit is about cannot be obtained, so most of its lifecycle is unreachable.
- **Fix:** add a dryer acquisition/build tool (or seed the dryer in the opening state) that
  writes `state.dryer` with priced capacity/fuel and posts one capital entry; charge fuel for
  the provisional profile even when no asset is persisted.
- **Positive regression:** acquire a dryer, run a batch; fuel cost is posted to
  `fuel_expense` and the controller can dry at Night.
- **Negative regression:** without a dryer, `dry_batch` must not silently waive the fuel
  cost, or must state it explicitly.
- **Re-verified:** `storage.ts:849` and `:875` still read `state.dryer`; `storage.ts:999` and
  `:1102` still set `fuelCostCents = 0` when it is absent. A `dryer:` write grep finds only
  `serviceDryer` (`infrastructure-assets.ts:2555`) and `withDryerDisposed`
  (`machinery.ts:1964-1969`), and neither has a caller (source-verified).
- **Fix assessment (enhancement pass):** Needs improvement. Seeding the dryer in an opener is
  the low-risk half; charging fuel on the provisional path changes every opener's drying
  economics and should be a separate, tested decision. No cross-report collision was found in
  the synthesis docs.

## GD-03 - `repair_dryer` is named as the recovery tool but is not registered

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/storage.ts` line 857;
  `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` (2514-2565).
- **Why it matters:** the `DRYER_BROKEN` refusal tells the agent to use `repair_dryer`, but
  no such tool is registered, and `serviceDryer` has no tool caller. The recovery path is
  unreachable even though the engine cost (15000c) exists.
- **Fix:** register a `repair_dryer` (or `service_dryer`) tool that calls `serviceDryer`, or
  change the enabling tool name to one that exists.
- **Positive regression:** a broken dryer can be serviced for 15000c and then dries again.
- **Negative regression:** servicing a 100-condition dryer charges nothing.
- **Re-verified:** `repair_dryer` is still named only at `storage.ts:857` and is not registered
  anywhere in `src/farmbench`; `serviceDryer` (`infrastructure-assets.ts:2514-2565`) has no
  caller (source-verified).
- **Fix assessment (enhancement pass):** Valid as written.

## GD-04 - No Night wear or hazard pass on dryer condition

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/state/types.ts#DryerAssetState` (`conditionPct`),
  `src/farmbench/tools/registry/storage.ts#dryerIsServiced` (395-401).
- **Why it matters:** `conditionPct` and `outOfService` are only ever read; nothing decays
  them. A dryer can never break from use, so the breakdown/repair half of the loop is dead
  in normal play.
- **Fix:** add a Night pass that reduces `conditionPct` with running hours and can set
  `outOfService`, with an observable alert.
- **Positive regression:** many batches lower condition and eventually trip
  `outOfService`.
- **Negative regression:** an idle dryer keeps its condition.
- **Re-verified:** `dryerIsServiced` reads `conditionPct`/`outOfService`
  (`storage.ts:395-401`); the only writers are the uncalled service helper and the uncalled
  disposal helper, so nothing decays them (source-verified).
- **Fix assessment (enhancement pass):** Valid as written.

## GD-05 - `buy_automation` schema has no dryer-specific key

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-profiles.ts` (125);
  `src/farmbench/engine/automation-effects.ts` (586).
- **Why it matters:** the `grain_dryer_controller` can only be bound through the generic
  `assetKind`/`linkedId` fields; there is no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu`
  key. This is acceptable given the asset is a singleton, but it makes the controller's
  target implicit.
- **Fix:** document the singleton binding, or add a `dryerId` alias normalized in
  `fallbackArgKeysFor`.
- **Positive regression:** the controller binds to the persisted dryer unambiguously.
- **Negative regression:** a stale `linkedId` must be refused, not silently ignored.
- **Re-verified:** the `buy_automation` handler reads only `assetKind`/`kind` and `linkedId`
  (`operations.ts:643-654`); it declares no `inputSchema` of its own, so its surface is the
  fallback key set. `grain_dryer_controller` is a profile/effect entry
  (`automation-profiles.ts:125`, `automation-effects.ts:586`) (source-verified).
- **Fix assessment (enhancement pass):** Valid as written; documenting the singleton binding is
  sufficient.

## New findings (enhancement pass)

## NEW-01 - Night dryer controller diverges from the manual drying settlement path

- **Severity:** Medium (latent until GD-02 is fixed)
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (448-481,
  533-541) versus `src/farmbench/tools/registry/storage.ts#dryBatch` (950-981, 1026-1032).
- **Why it matters:** `autoGrainDrying` builds a `DryerState` from persisted capacity and fuel
  rate (`automation-effects.ts:448-453`) but then meters gallons with the module constant
  `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (`:477-481`) instead of `dryer.fuelLitresPerBu`, posts
  the burn to `utilities` (`:538`) rather than `fuel_expense` (`storage.ts:408`), and never
  re-grades the dried lot (`grainGradeAfterDrying`) or stamps heat damage, while `dryBatch`
  does all three. Once a dryer exists, the same physical batch settles differently depending
  on whether it was run by the controller or by hand.
- **Fix:** extract one settlement helper from `dryBatch` (fuel gallons from the resolved
  `DryerState`, `fuel_expense` ledger lines, grade/heat stamp) and call it from both paths;
  keep the controller's destination-free in-place behavior.
- **Positive regression:** a controller-dried lot and a manually dried lot with the same
  starting moisture, dryer state and settings have the same grade, fuel gallons and
  `fuel_expense` posting.
- **Negative regression:** with no persisted dryer the controller still idles with
  `AUTOMATION_NO_DRYER` and the manual path is unchanged.

## Enhancement pass summary

- GD-01: Corrected (High retained; enforcement mechanism corrected to the live 60 C path).
- GD-02: Confirmed.
- GD-03: Confirmed.
- GD-04: Confirmed.
- GD-05: Confirmed.
- NEW-01: New (Medium, latent behind GD-02).
- Counts: confirmed 4 / corrected 1 / invalidated 0 / new 1.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NIGHT-DRY` - Night drying settles shrink/value/grade/heat like dry_batch. Source: `engine/automation-effects.ts`. Test: `tests/unit/engine/enh-dryer-night.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
