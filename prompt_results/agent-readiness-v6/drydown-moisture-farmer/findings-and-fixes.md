# Findings and fixes — drydown-moisture-farmer

All findings are **source-verified** unless labelled otherwise. Severity: Critical / High / Medium / Low. Historical IDs are leads only; each status below was re-derived from current source.

## V31-06 (Medium) — Persisted dryer fuel is gated but never consumed; fuel is free when no dryer exists

- **Where:** `src/farmbench/tools/registry/storage.ts#dryBatch` (`storage.ts:923-940`, `:1026-1043`); `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (`automation-effects.ts:501-514`, returned state `:546-555`); `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` entry (`infrastructure.ts:666-734`).
- **What:** `persistedDryer.fuelGallonsAvailable` is compared with the batch's `fuelGallons` and can reject with `NO_DRYER_FUEL`, but neither drying path ever writes a reduced `state.dryer` (no `fuelGallonsAvailable:` writer exists in `src/`). The rejection names `enablingTool: 'refuel_generator'` (`storage.ts:934,1037`), which refuels `extendedSystems.power`, not the dryer. No shipped path acquires a dryer either (no `dryer:` state writer; `dryerAuctionSettlement`/`withDryerDisposed` are caller-less), so in the standard opening `persistedDryer` is `undefined` and `fuelCostCents` is always `0` (`storage.ts:938-939`) even though `fuelGallons` and `fuelRateSource: 'calibrated_drying_band'` are reported.
- **Why it matters:** the advertised metered propane cost never reaches cash in a normal run, and the persisted tank state is inert; an agent plans around a cost that does not exist and cannot refuel.
- **Fix:** debit the tank in both drying paths (`fuelGallonsAvailable - fuelGallons`) when defined, charge the metered fuel cost from the calibrated band even without a persisted dryer (or omit the fuel fields), add a real dryer refuel action (or point the rejection at `repair_infrastructure_asset`/a registered dryer tool), and add a dryer acquisition/disposal path if the asset is meant to exist.
- **Proposed positive regression:** a dryer with `fuelGallonsAvailable: 150` dries a 100-gallon batch, then a second 100-gallon batch is refused `NO_DRYER_FUEL`; the registered refuel action restores the tank and the next batch succeeds; in the standard opening `fuelCostCents` equals the metered delivered-fuel cost.
- **Proposed negative regression:** a batch requiring exactly `fuelGallonsAvailable` succeeds and leaves zero; a batch one gallon over is refused with no ledger posting and no lot mutation.

## V31-07 (Medium) — Broken-dryer recovery names an unregistered tool; the real service helper has no caller

- **Where:** `src/farmbench/tools/registry/storage.ts#dryBatch` (`storage.ts:790-800`); `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` (`infrastructure-assets.ts:2514`); `#dryerServiceAdjustedBatch` (`:2399`).
- **What:** when the persisted dryer is `outOfService` or at zero condition, `dryBatch` returns `DRYER_BROKEN` with `enablingTool: 'repair_dryer'`. No tool named `repair_dryer` is registered anywhere (`grep` finds only this literal), and `serviceDryer` (a complete 15,000-cent paid recovery that clears `outOfService` and restores condition) has no caller in source or tests.
- **Why it matters:** the only advertised recovery path is a dead end. A dryer that is ever taken out of service (a scenario, a test fixture, or a future disaster writer) blocks the persona's whole edge with no in-game way to fix it.
- **Fix:** register a `service_dryer` action on `manage_storage` (or a machinery/infrastructure tool) that calls `serviceDryer`, and change the rejection's `enablingTool` to that registered name; alternatively point the rejection at `repair_infrastructure_asset` with the dryer's asset id and wire `serviceDryer` into that handler.
- **Proposed positive regression:** set `state.dryer.outOfService = true`; `dry_batch` returns `DRYER_BROKEN` naming the registered tool; invoking it posts `repairs`/`cash` 15,000c once and a subsequent `dry_batch` succeeds.
- **Proposed negative regression:** a serviced dryer at 100 condition returns `serviced: false, costCents: 0` and posts nothing; calling service twice does not double-charge.

## V31-04 (Low, re-framed) — Dryer target and window arguments lack a shared schema guarantee

- **Where:** `src/farmbench/tools/registry/storage.ts#dryBatch` (`storage.ts:802-820`); `src/farmbench/tools/input-schema-fallbacks.ts#TYPED_TOOL_ARGS` (`:1386-1388`), `#COMMON_TOOL_ARG_KEYS` (`:771-929`), `#fallbackArgKeysFor` (`:966`); `tests/unit/tool-schema-parity.test.ts:69`.
- **What:** `targetMoisturePct` and `availableHours` are read by the handler and typed in `TYPED_TOOL_ARGS`, but `COMMON_TOOL_ARG_KEYS` does not include them, so the provider schema depends on the minified per-tool table. The committed provider schema does contain both (`docs/reference/tools/storage.json:91,1319`, committed-artifact), so the historical "rejected at validation" status is **not reproduced**. The schema-parity test asserts only `bushels` for `manage_storage`.
- **Why it matters:** a future regeneration of the per-tool table could silently drop a handler-read argument; there is no shared-vocabulary guarantee and no regression pinning it.
- **Fix:** add both keys to `COMMON_TOOL_ARG_KEYS` (or a `manage_storage` handler-key map) and extend `tests/unit/tool-schema-parity.test.ts` to assert them.
- **Proposed positive regression:** `validateToolArgs(findTool('manage_storage'), { action: 'dry_batch', lotId, targetMoisturePct: 15, availableHours: 2 })` returns `ok: true` after a schema regeneration.
- **Proposed negative regression:** an unknown key such as `targetMoisture` is still rejected with `VALIDATION_ERROR` at its path.

## V31-01 (Low, historical lead re-verified) — `resolveAerationHumidity` has no production caller

- **Where:** `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity` (`harvest-moisture.ts:323`); live path `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (`:276`) used by `aerateStorage` (`storage.ts:1172`).
- **What:** the helper is exported but never called under `src/`. Its intended behaviour (caller RH, then weather RH, then neutral) is already implemented in `storageAirForDay`, which ignores caller overrides entirely.
- **Why it matters:** dead-helper drift; a future caller could accidentally reintroduce caller-trusted humidity. The live aeration mechanic is not missing.
- **Fix:** delete the export (and its re-export in `harvest-moisture.ts:10-14`) or make `storageAirForDay` delegate to it while preserving the ignore-caller policy.
- **Proposed positive regression:** an aeration call on a day with generated RH persists that RH and source `weather` in the metadata.
- **Proposed negative regression:** a caller-supplied `relativeHumidityPct` is echoed in `ignoredArgs` and does not change the resulting moisture.

## V31-08 (Low) — Prompt-named design-map documents are absent

- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` (all not found by glob).
- **What:** the prompt instructs the auditor to treat these as the current implementation map; they do not exist in this tree.
- **Why it matters:** documentation drift and lost remediation history; it does not change runtime behaviour.
- **Fix:** restore the documents under `lat.md/` or remove the references from the prompt templates.
- **Proposed positive regression:** a doc-link check that every prompt-named lat file resolves.
- **Proposed negative regression:** a deliberately missing file fails the same check with its path.

## V31-10 (Medium) — The dry-bean 35 °C drying-air ceiling is not enforced on `manage_storage dry_batch`

- **Where:** `src/farmbench/tools/registry/storage.ts#dryBatch` (`storage.ts:838-844`, `:999`, `:1152`); `src/farmbench/tools/registry/infrastructure.ts#dryingHeatShare` (`infrastructure.ts:94-104`); `src/farmbench/engine/drying.ts#cropHeatDamageShare` (`drying.ts:1530`), `#maxDryingAirTempCForCrop` (`:1482`), `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (`:1476`).
- **What:** `dryBatch` calls `planDryerBatch` with no crop/air options, so the crop-aware ceiling is never applied, and heat damage is priced through `dryingHeatShare` → generic `heatDamageShare` with a 60 °C ceiling. The tool also reports `maxDryingAirTempC: MAX_DRYING_AIR_TEMP_C` (60) for every crop, including dry beans. A dry-bean lot dried with 40–60 °C effective air therefore takes no heat damage, contrary to `lat.md/crop-operations.md#Hauling and storage` ("Dry beans dry under a 35 C air ceiling").
- **Why it matters:** a quality and value consequence advertised for a specific crop is dead on the live path; the stored grade discount never applies.
- **Fix:** pass `{ dryingTempC, cropId: lot.productId }` into `planDryerBatch`, price heat with `cropHeatDamageShare` for the lot's crop, and report `plan.maxDryingAirTempC` instead of the generic constant.
- **Proposed positive regression:** a dry-bean lot at 18% dried with 40 °C persisted air gets `heatDamageShare > 0`, grade `heat_damaged`, and a value below an identical 35 °C control.
- **Proposed negative regression:** at 35 °C the share is 0 and the value is unchanged from the no-heat baseline.

## V31-09 (Low) — Source/test drift on the drying-air ceiling

- **Where:** `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` (`drying.ts:1467`, value 60) and `#effectiveDryingAirTempC` (`:1494-1501`, returns 60 when unset); `tests/unit/entity-readiness/crops-dry-bean.test.ts:143,187` expect 35.
- **What:** the committed test asserts `MAX_DRYING_AIR_TEMP_C === 35` and `effectiveDryingAirTempC(undefined) === 35`, while the current source returns 60 for both. The test also expects dry-bean heat damage at 40 °C (`:142-166`), which V31-10 explains cannot happen. Tests were not executed in this audit, so this is a source-reading contradiction, not an observed failure.
- **Why it matters:** either the constant regressed or the test is stale; the two cannot both describe the current implementation.
- **Fix:** decide the intended generic ceiling; if 60 is correct, retarget the test to `DRY_BEAN_MAX_DRYING_AIR_TEMP_C` and the crop-aware path; if 35 is correct, restore the constant.
- **Proposed positive regression:** the cited test passes against the chosen authority.
- **Proposed negative regression:** a corn lot at 45 °C still takes no heat damage under a 60 °C generic ceiling.

## No Critical or High findings

No core-loop blocker, state corruption, harness crash, money mint, dead advertised capability, or economically exploitable path was found in this moisture loop. The reference farm's unprofitability is an economic observation, not a defect.
