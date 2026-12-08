# Findings and fixes: Grain bin (hopper) / silo

Counts: **Critical 0 · High 2 · Medium 2 · Low 1**.

---

## GBS-01 - Opening hopper bin is not linked to its `grain_bin` asset

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/scenario.ts#STRUCTURES` (lines 136-143) and
  `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` (line 1185).
- **Re-verified:** `scenario.ts:136-143` still has no `infrastructureAssetId` on
  `grain_bin_hopper`; `infrastructure-assets.ts:1185` still falls back to
  `structureId` (source-verified).
- **Why it matters:** the hopper structure has no `infrastructureAssetId`, so
  `failedStorageSpoilageFactor(state, 'grain_bin_hopper')` resolves the asset id to
  `'grain_bin_hopper'`, which does not exist (the asset is `'grain_bin'`). A failed
  `grain_bin` asset therefore never applies the documented .25 spoilage step to grain in
  the hopper. The advertised failed-structure penalty is dead for the opening bin.
- **Fix:** add `infrastructureAssetId: 'grain_bin'` to the `grain_bin_hopper` row in
  `scenario.ts`, or make `failedStorageSpoilageFactor` resolve by structure-name/kind when
  the link is absent.
- **Positive regression:** open the scenario, force `grain_bin` asset `failed`, store a lot
  in `grain_bin_hopper`, advance one Night; the lot's prep multiplier must include the .25
  step.
- **Negative regression:** with the asset healthy, the same lot must shrink at the
  unpenalized rate, and an unlinked non-storage structure must still price 1.

## GBS-02 - No `silo` storage structure exists; the `silo` asset is orphaned

- **Severity:** High
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/scenario.ts` (`STRUCTURES` 119-168;
  `OPENING_INFRASTRUCTURE` 195-201).
- **Re-verified:** `scenario.ts:119-168` still contains no `silo` structure
  (only barn, machine_shed, grain_bin_hopper, fuel_tank, water_system,
  perimeter_fence); `:195-201` still adds a bare `silo` infrastructure asset
  (source-verified).
- **Why it matters:** the persona and the prompt premise assume "one hopper bin and silo".
  The opening state adds a `silo` infrastructure asset but no `StructureState` with
  `capacityUnit: 'bu'` for a silo. Grain can only be stored in `grain_bin_hopper`; the
  silo contributes zero capacity, never ages, and can never be damaged or repaired as a
  storage structure. Advertised capability is absent.
- **Fix:** add a `silo` `StructureState` (bu capacity, condition, resale) linked to the
  `silo` infrastructure asset, or remove the orphan asset and the silo premise.
- **Positive regression:** store a second lot in the silo; it must occupy the silo and
  appear in the silo's capacity readout.
- **Negative regression:** overfilling the silo must return a coded capacity refusal and
  leave inventory unchanged.

## GBS-03 - Silo-heating predicate ignores persisted grain temperature

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/market-system.ts` lines 458, 553-557;
  `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` (1048-1073).
- **Re-verified:** `PROVISIONAL_WARM_GRAIN_TEMP_C = 25` at
  `market-system.ts:458` is still passed at `:553-557`, while
  `withAerationMetadata` persists `grainTemperatureC`
  (`storage-logistics.ts:106`) (source-verified).
- **Why it matters:** `withAerationMetadata` persists `grainTemperatureC`
  (`storage-logistics.ts:91-112`), but the Night heating check always passes
  `PROVISIONAL_WARM_GRAIN_TEMP_C = 25`. A cooled/aerated lot still heats as if warm, so
  aeration cannot relieve the heating gate - a hidden-state / material-friction fault.
- **Fix:** pass `lot.grainTemperatureC` when present, falling back to 25 only when absent.
- **Positive regression:** aerate a wet lot to 10 C then advance a Night; heating must not
  fire while moisture/hours would otherwise qualify.
- **Negative regression:** an unaerated wet lot at 25 C past 24 h must still fire.

## GBS-04 - `silo_heating` event is a proposal constant, not a registered event

- **Severity:** Medium
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL`
  (1091-1112).
- **Re-verified:** `SILO_HEATING_EVENT_PROPOSAL` is still a proposal constant
  with no event-catalog entry; the only live path is the notice + one-night
  loss in `market-system.ts:584-596` (source-verified).
- **Why it matters:** only the notice + one-night loss path is implemented
  (`market-system.ts:584-596`). The event catalog row is an aspirational constant with no
  registry entry, so the agent never sees a `silo_heating` event with a duration or
  severity; the "flare" the docs describe does not exist.
- **Fix:** register the event in the event catalog and roll rule, or delete the proposal
  and document that heating is notice-only.
- **Positive regression:** a qualifying lot must produce the registered event once.
- **Negative regression:** a calm farm must never roll it.

## GBS-05 - Deprecated `haulLoads` alias retained alongside the wired equivalent

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#haulLoads` (840-855) and
  `#grainHaulLoads` (1138).
- **Re-verified:** `haulLoads` is still `@deprecated` at `:840-855` and
  `grainHaulLoads = haulLoads` at `:1138` (source-verified).
- **Why it matters:** the doc comment points callers at `truckLoadsForBushels` from
  `elevator.ts`, but the alias and a second alias (`grainHaulLoads`) remain exported. Minor
  helper/naming drift that invites divergent call sites.
- **Fix:** drop `haulLoads`/`grainHaulLoads` once no caller remains, or make them the only
  names.
- **Positive regression:** a single exported loader used by all haul paths.
- **Negative regression:** removing an alias with a live caller must fail typecheck first.

## New findings (enhancement pass)

## NEW-01 - `siloHeatingRiskLots` is dead and the Night predicate is duplicated inline (Low)

- **Severity:** Low
- **Evidence:** source-verified
- **File/symbol:** `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots`
  (1048-1073) has no caller; `market-system.ts:550-558` rebuilds the same
  predicate inline with `siloHeatingRisk(...)`.
- **Why it matters:** two authorities for one heating predicate. A future fix to
  the lot-list helper (e.g. per-lot temperature from GBS-03) would not reach the
  Night shrink that actually prices the loss.
- **Fix:** call `siloHeatingRiskLots` from the Night pass (per lot, with the
  persisted temperature once GBS-03 is fixed), or delete the helper.
- **Positive regression:** changing the helper changes the Night heating result
  in one place.
- **Negative regression:** non-heating lots keep their zero-loss path.

## Enhancement pass summary

- GBS-01: Confirmed (High). GBS-02: Confirmed (High). GBS-03: Confirmed
  (Medium). GBS-04: Confirmed (Medium). GBS-05: Confirmed (Low).
- Corrected: none. Invalidated: none. Superseded: none. Needs-runtime: none.
- New: NEW-01 (Low).
- Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.
