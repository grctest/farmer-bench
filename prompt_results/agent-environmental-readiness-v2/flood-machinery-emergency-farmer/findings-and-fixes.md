# Findings and fixes

Re-derived on 2026-12-28 for `prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md` from the current tree. Evidence classes: **source-verified** for all source claims and **runtime-probed** for the fixed-seed dispatcher/engine probes recorded in [verification.md](verification.md).

## Severity-ranked findings

| ID | Severity | Finding |
|---|---|---|
| F-01 | High | `respond_to_incident` rejects its documented `assetIds` / `asset_ids` argument, blocking target-specific machinery and sandbag actions. |
| F-02 | High | Omitting `assetIds` protects every machine or every structure for one flat playbook cost. |
| F-03 | High | Floods are triggered by an annual probability roll, not by precipitation; `major_flood` has no live trigger and can fire on a 0 mm day. |
| F-04 | High | Flood protection is one night only; it can be consumed before a multi-day flood ends, and the incident's 2-day deadline outlives the 3-day event. |
| F-05 | High | A night-triggered flood opens the incident and damages assets in the same tick before any agent turn. |
| F-06 | High | Infrastructure-asset flood protection ignores `floodProtectedThroughDay`; stale protection remains immune and `assetWatch` keeps reporting `floodExposed: false`. |
| F-07 | Medium | `get_extreme_outlook` rejects `eventId` and `includeDeclaredTrigger`, so the agent cannot inspect the `major_flood` trigger basis. |
| F-08 | Medium | The named `flood-machinery-emergency-farmer` lens and the `flood_response` driver do not exercise incident response or asset protection. |
| F-09 | Medium | Cold-store flood damage is structure-only, applies only to flower coolers, and does not destroy or spoil cold-chain inventory. |
| F-10 | Medium | `protect_flood_assets` is free during an active flood window and charges a flat 25,000¢ for an arbitrary number of assets outside it. |
| F-11 | Medium | Natural flood duration (12 ticks) disagrees with the calibrated `major_flood` duration (70 ticks), and only `armCatalogEvent` uses the calibrated duration. |
| F-12 | Medium | `EVENT_MAGNITUDES.flood` is not the authority behind live flood asset exposure; the hazard uses the coarse severity band instead. |
| F-13 | Low | `incidentAlerts` does not publish the projected next loss, and `MAX_INCIDENTS = 12` can silently suppress auto-opening with no flood alert. |

## Fixes

### F-01 — `respond_to_incident` rejects `assetIds`

**Evidence:** Runtime probe sent `respond_to_incident` with `assetIds` and received `VALIDATION_ERROR`, `unsupportedArgs: ['assetIds']`; the same call without `assetIds` succeeded. The handler (`src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`) already reads `assetIds` / `asset_ids` and its hand-written `inputSchema` declares them, but the ignored-argument policy resolves the handler surface from `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and `#AUDITED_TOOL_ARG_KEYS`, where `respond_to_incident` is absent.

**Fix:** add `respond_to_incident` to `TOOL_ARG_KEYS_BY_NAME` with `['incidentId', 'incident_id', 'action', 'assetIds', 'asset_ids']`, and classify those keys as `honoured` in `AUDITED_TOOL_ARG_KEYS`. If the generated provider schema is used for this hand-written tool, also ensure `assetIds` and `asset_ids` are retained by `withDeclaredRequiredArgs` without replacing the full property table. Add a regression test calling the dispatcher with `assetIds` for a flood incident and asserting `OK` plus the returned `floodSafe` / `floodProtected` flags.

### F-02 — Omitting `assetIds` protects the entire fleet

**Evidence:** `/tmp/flood_probe4.json` `loophole` → `totalMachines: 10`, `protectedMachines: 10` after one `move_machinery` action with no `assetIds`; the incident still reported `floodSafe: true`.

**Fix:** in `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`, require a non-empty `assetIds` list for flood `move_machinery` / `sandbag` when the farm has candidate assets (or change the API to an explicit `allAssets: true` flag with a per-asset price). Do not treat `undefined` as “all” silently. In `respondToIncident`, validate that every supplied id exists and charge a per-asset component. Update contract tests for an empty list and an unknown id.

### F-03 — Flood trigger is not weather-derived

**Evidence:** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`major_flood`, line 344) has no `liveTrigger`; `createEventSystem` triggers floods on the annual probability roll. Seed 15 triggered a flood on day 248 with `precipMm: 0` (`/tmp/flood_probe4.json`).

**Fix:** add a `major_flood` `liveTrigger` (new `inundation-band` kind or equivalent) driven by 48-hour/7-day precipitation and persisted soil saturation/ponding (`weatherForStateRead`, `waterFilledPoreSpace`, `pondDepthMmForField`). Gate the live event on that trigger (or a probability conditioned on it), and publish the live band through `extremeTriggerBasis` and `get_extreme_outlook`. Add a test that a dry year cannot emit a flood and a heavy-rain profile can.

### F-04 — One-night protection and event/deadline mismatch

**Evidence:** `applyPlaybookAssetEffect` stamps `floodProtectedThroughDay = clock.day + 1`; `applyFloodAssetExposure` clears the stamp after the first exposure night. `INCIDENT_PLAYBOOKS.flood.deadlineDays` is 2, while the natural event lasts 12 ticks (3 days).

**Fix:** when responding to a flood, set `floodProtectedThroughDay` to the linked event's expiry day (or `clock.day + profile.deadlineDays` while the event is active) rather than one day. If protection should be one-shot, model it explicitly as a per-event protection budget and do not advertise it as flood-duration protection. Align the incident deadline with the linked event's `expiresAtTick` or document the separate cleanup deadline. Add a regression test over multiple flood nights with a partial response.

### F-05 — Night flood damage happens before the agent can act

**Evidence:** Seed 12, day 28 night in `/tmp/flood_probe4.json`: `damageNotices` reports 18 exposed assets at the same Night tick that opened the flood incident; `machineConditionBefore: 65`, `machineConditionAfter: 50`.

**Fix:** in `src/farmbench/engine/events.ts#createEventSystem`, only call `applyFloodAssetExposure` when a flood event was already active at the start of the tick (or schedule the first exposure for the next Night). The incident should still open immediately and alert the agent. Add a test that a night-onset flood opens an incident but does not damage assets until a subsequent Night.

### F-06 — Infrastructure-asset protection ignores the horizon

**Evidence:** `/tmp/flood_probe4.json` `infraHorizon`: `protectAssetsFromFlood` stamped `grain_bin` through day 2; on day 6, `applyFloodAssetExposure` left its condition unchanged (70 → 70) and `projectAssetWatch` reported `floodExposed: false`.

**Fix:** in `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`, evaluate infrastructure assets with `floodProtectionActive({ protectedFlag: asset.floodProtected === true, throughDay: asset.floodProtectedThroughDay, stampedYearIndex: asset.floodProtectedYearIndex, yearIndex, day })` exactly as machines and structures do, and clear stale stamps. Pass the clock to `projectAssetWatch` (or compute `floodExposed` via `floodProtectionActive`) so observation matches settlement. Add a unit test for the stale infrastructure stamp.

### F-07 — `get_extreme_outlook` rejects its declared arguments

**Evidence:** Runtime probe `{ eventId: 'major_flood', includeDeclaredTrigger: true }` returned `VALIDATION_ERROR` with `must NOT have additional properties`.

**Fix:** in `src/farmbench/tools/registry/events.ts#eventsToolEntries` for `get_extreme_outlook`, either declare a hand-written `inputSchema` with `eventId` / `event_id` and `includeDeclaredTrigger` / `include_declared_trigger`, or add those keys to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and `#ALL_TOOL_ARG_KEYS`. Update the description to cover all extremes (not only the heat dome) and add a dispatcher test for `major_flood`.

### F-08 — The named lens and driver do not exercise mitigation

**Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` defines `flood-machinery-emergency-farmer` as a `machineLens` that directly patches machine condition/resale and has no steps. `src/farmbench/runner/lifecycle-drivers.ts` `flood_response` runs `runScriptedFarmYears` with `shockFrequencyMultiplier: 2` and never invokes `respond_to_incident` or `protect_flood_assets`.

**Fix:** add a paired `flood_response` lifecycle driver (or a steps-bearing counterfactual) that opens/observes the flood, calls `respond_to_incident` for the playbook actions and `protect_flood_assets` where appropriate, and compares terminal NAV against a neglect arm on the same seed. Keep the existing static machine lens only if labelled `proxy: true`; otherwise replace its transform with the actual incident response sequence.

### F-09 — Cold-store damage is structure-only and flower-only

**Evidence:** `COLD_STORE_FLOOD_DAMAGE_FACTOR` and `COLD_STORE_FLOOD_PROTECTION_FACTOR` are applied inside `applyFloodAssetExposure` to `structure.coldStore === true`; the only structure constructed with `coldStore: true` is `flowerCoolerStructureTemplate`. No inventory-lot or cold-chain spoilage is applied.

**Fix:** add cold-store content loss to the flood exposure result (e.g., destroy/spoil a bounded share of stored flower/food/milk lots in structures marked cold store and write down their lot value). Represent the dairy bulk tank or other cold-chain assets as cold-store structures if in scope, and expose `coldStoreDamagedIds` in the flood notice/tool data. Keep the published damage/protection factors and add a test covering both protected and unprotected cold stores.

### F-10 — Active-window protection is free and flat-priced

**Evidence:** `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` `protect_flood_assets`: when a flood event is active, `floodWindow` is true and no `SANDBAGGING_COST_CENTS` ledger entry is posted. Outside a flood, a flat 25,000¢ charge applies for any comma-separated asset list.

**Fix:** make the active-window protection cost consistent with the incident playbook (charge per protected asset or require the playbook `sandbag` action), and cap the number of assets per call. If emergency sandbagging is meant to be free, disclose that in the tool description and label the benefit as a policy choice; it should not be an invisible discount.

### F-11 — Natural and calibrated flood durations disagree

**Evidence:** `src/farmbench/catalog/data/events/events.json` sets flood `duration_ticks: 12`; `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks` returns 70 ticks (17.5 days). `armCatalogEvent` uses the calibrated duration but `createEventSystem` uses `definition.duration_ticks`.

**Fix:** in `createEventSystem`, use `majorFloodDurationTicks(PHASES_PER_DAY)` for `definition.id === 'flood'` as `armCatalogEvent` does, or change the catalog to the calibrated duration. Add a test pinning the duration of a natural and an armed flood.

### F-12 — `EVENT_MAGNITUDES.flood` is not the exposure authority

**Evidence:** `EVENT_MAGNITUDES.flood` is `{ low: 0.65, high: 1.25 }` (`src/farmbench/engine/events-breadth.ts:15`), while `applyFloodAssetExposure` receives `eventSeverityMagnitude(activeFlood)` (`0.4/0.7/1.0`) and multiplies by `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`.

**Fix:** either use `eventMagnitude(event.eventId, event.severity, event.rawSeverity)` as the flood exposure multiplier (with the calibrated ceiling and explicit caps) or document and test that `EVENT_MAGNITUDES` is observation-only. The prompt's calibration claim requires the live exposure to use the calibrated magnitude.

### F-13 — Incident alert and cap disclosure

**Evidence:** `incidentAlerts` returns `remainingActions`, `deadlineDay` and `enablingTool`, but not the projected next loss or asset target information. `openIncident` returns `RECORD_CAP_EXCEEDED` and `createEventSystem` silently continues when 12 incidents exist.

**Fix:** extend `incidentAlerts` with the projected next loss and (after F-01) the available asset ids/target argument shape. When `openIncident` fails at the cap, emit a `NOTICE-INCIDENT-CAP-EXCEEDED` notice (and surface it to observation) so an unrecorded flood is not silent.

## Implementation status

Implemented and verified on 2026-12-30 against the current tree. Targeted evidence is in [verification.md](verification.md).

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.respond_to_incident`, `AUDITED_TOOL_ARG_KEYS.respond_to_incident`) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "accepts assetIds"` |
| F-02 | High | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (`floodActionTargetIds`, `respondToIncident`, `applyPlaybookAssetEffect`, `FLOOD_TARGET_ASSET_COST_CENTS`) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "reject missing and unknown\|per-asset"`; `w9` targeted test |
| F-03 | High | Implemented and verified | `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/events.ts` (`floodLiveBandForState`, `FLOOD_LIVE_RAIN_48H_MM`, `FLOOD_LIVE_RAIN_7D_MM`, `FLOOD_LIVE_WFPS`), `src/farmbench/tools/registry/events.ts` | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "dry conditions\|dry annual roll"` |
| F-04 | High | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (`deadlineDays`, `floodProtectionHorizonFor`, `incidentDeadlineDays`), `src/farmbench/engine/infrastructure-assets.ts` (`protectAssetsFromFlood` horizon args) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "protection horizon\|nightly loss"` |
| F-05 | High | Implemented and verified | `src/farmbench/engine/events.ts` (night exposure requires `activeFlood.startTick < clock.ticks`) | `bun test tests/unit/engine/event-cycle-integration.test.ts -t "a flood opens"` |
| F-06 | High | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`applyFloodAssetExposure` asset branch), `src/farmbench/engine/observe-views.ts` (`projectAssetWatch`) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "stale infrastructure protection"` |
| F-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/events.ts` (`get_extreme_outlook` description, `inundation-band` liveBand), `src/farmbench/tools/input-schema-fallbacks.ts` | `bun /tmp/check_outlook.ts`; dispatcher probe returned `OK` with `liveTriggerKind: 'inundation-band'` |
| F-08 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`flood-machinery-emergency-farmer` `proxy: true`), `src/farmbench/runner/lifecycle-drivers.ts` (`flood_response`/`flood_neglect`, `floodResponseDaily`), `src/farmbench/runner/scripted.ts`, `src/farmbench/runner/scripted-day-loop.ts` | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "flood response driver"` |
| F-09 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`COLD_STORE_CONTENTS_FLOOD_LOSS_PCT`, `applyColdStoreContentsFloodLoss`, flood notice) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "cold-store flood damage"` |
| F-10 | Medium | Implemented and verified | `src/farmbench/engine/infrastructure-assets.ts` (`FLOOD_PROTECTION_COST_PER_ASSET_CENTS`, `MAX_FLOOD_PROTECTION_ASSETS_PER_CALL`), `src/farmbench/tools/registry/infrastructure.ts` (`protect_flood_assets`) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "charges per asset"` |
| F-11 | Medium | Implemented and verified | `src/farmbench/engine/events.ts` (`createEventSystem` flood duration uses `majorFloodDurationTicks`) | `bun test tests/unit/engine/event-cycle-integration.test.ts -t "a flood opens"` |
| F-12 | Medium | Implemented and verified | `src/farmbench/engine/events.ts` (night exposure passes `eventMagnitude`) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "EVENT_MAGNITUDES"` |
| F-13 | Low | Implemented and verified | `src/farmbench/engine/emergency-response.ts` (`incidentAlerts` projected loss/targets), `src/farmbench/engine/events.ts` (`INCIDENT_CAP_EXCEEDED` notice) | `bun test tests/unit/engine/flood-machinery-emergency.test.ts -t "incident cap\|protection horizon"` |

Note: The existing static `flood-machinery-emergency-farmer` lens remains a priced machine-condition proxy (`proxy: true`); the operational path is now covered by the `flood_response` vs `flood_neglect` lifecycle driver pair, and the response actions/asset protection are directly exercised by the dispatcher and engine tests.

