# Findings and fixes — Night asset effects

**Verdict: READY-WITH-GAPS.** Power- and service-gated Night effects and once-per-night wear are live end to end; no dead seam or double-charge was found. Six gaps remain: one Medium (a powered notice-only camera still wears for an effect that changes no state) and five Low (usability/auditability). All findings are source-verified with a live-caller chain; no fixed-seed dispatcher probe was run in this pass.

Severity counts: **Medium 1, Low 5** (High/Critical 0).

## F1 [Medium] Powered, notice-only security camera still wears for a no-state-change effect

- **Where:** `src/farmbench/engine/automation.ts#executeAutomationAsset` (`:244-260`) — `monitoredCamera = asset.kind === 'security_camera' && powerAvailable(state)`; `didWork` treats `AUTOMATION_SECURITY_MONITORED` as work when `monitoredCamera` is true, then calls `useAutomationAsset`. `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (`:1024-1034`) returns the input state with only a note; `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_EFFECTS` (`:718-719`) labels it `notice_only`.
- **Live caller chain:** `facade.ts#endPhase` → `tick.ts#runTick` → `systems.ts#createStandardSystems` → `scheduler/index.ts#createSchedulerSystem.run` (Night) → `automation.ts#runNightAutomations` → `executeAutomationAsset` → `useAutomationAsset` → `extendedSystems.automationAssets.assets[].conditionPct`.
- **Why it matters:** a serviced, powered camera loses one condition point every night although its Night effect changes no state, so automation capital is punitive for that kind and the agent must service it purely because a note fired. The camera's real value is indirect (`automation-assets.ts#installedSecurityCameras` → `farm-security.ts#theftDeterrenceFactor` → `finance/transfers-night.ts#theftNight`), which does not require the nightly note.
- **Fix:** in `executeAutomationAsset`, gate the wear call on `AUTOMATION_ASSET_EFFECTS[asset.kind] === 'night_effect'` (keep `didWork` for the execution log), or add `wearPerNight: 0` to the `security_camera`/`generator_auto_transfer` profiles and read it in `useAutomationAsset`. Leave `installedSecurityCameras` as the theft-deterrence authority.

## F2 [Low] `set_automation` silently overwrites a rule of the same kind

- **Where:** `src/farmbench/tools/registry/operations.ts#set_automation` (`:427-433`, `:544-545`) — `id = explicitId || 'AUTO-' + kind`, and an existing id is replaced with no warning.
- **Live caller chain:** registered tool handler `set_automation` (M/A/E) → `state.automation.rules` → `automation.ts#runNightAutomations` → `boundAssetIdsForRules`/`assetForRule`.
- **Why it matters:** an agent that sets two egg-collector or two irrigation rules without an explicit `ruleId` loses the first; only one asset/herd is served. `ruleId` is in the provider schema and the Night advisory asks for a "distinct ruleId", but the overwrite is silent at call time.
- **Fix:** reject a replacement that changes `fieldId`/`herdId`/`assetId` with `RULE_ID_CONFLICT` and an `enablingTool: 'set_automation'` hint naming `ruleId`, or default the id from `kind + (fieldId|herdId|assetId)` so distinct bindings get distinct ids automatically.

## F3 [Low] Wear rate is a code constant, not a profile field

- **Where:** `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (`:259`) subtracts `1` unconditionally; `automation-profiles.ts#AutomationAssetProfile` has no `wearPerNight`.
- **Live caller chain:** `automation.ts#executeAutomationAsset` → `useAutomationAsset` → persisted `conditionPct` → `automationServiceObservation` / `get_automation_status`.
- **Why it matters:** no asset can declare a different wear rate or zero wear, so the "wear/maintenance cost" contract is only half in the catalogue; F1 cannot be fixed by data alone.
- **Fix:** add `readonly wearPerNight: number` to `AutomationAssetProfile` (1 on all nine rows, 0 on the two notice-only kinds if adopting that policy) and subtract `AUTOMATION_ASSET_PROFILES[asset.kind].wearPerNight` in `useAutomationAsset` with a `?? 1` fallback for legacy state.

## F4 [Low] `wornAssets` records attempts, not wear

- **Where:** `src/farmbench/engine/automation.ts#runNightAutomations` — `wornAssets.add(asset.id)` at `:577`, `:796`, `:838` happens after `executeAutomationAsset` even when `outcome.didWork` is false.
- **Live caller chain:** `scheduler/index.ts#createSchedulerSystem.run` → `runNightAutomations` → `wornAssets` guard in both the rule loop and the bound-asset sweep.
- **Why it matters:** a later rule cannot retry an asset that did no work that night although no wear was charged. Impact is bounded — `set_automation` already rejects a second enabled rule binding the same `assetId` (`:518-530`) and a retry would no-op on the same state — but the log semantics ("already executed tonight") are misleading.
- **Fix:** add to `wornAssets` only when `didWork` (or wear was charged), and keep a separate `attemptedAssets` Set if no-op retries should still be suppressed.

## F5 [Low] Repeated power refusals per asset per Night

- **Where:** `src/farmbench/engine/automation.ts#runNightAutomations` — non-irrigation rule branch (`:768-783`, id `POWER-UNAVAILABLE-RULE-<ruleId>`) and bound-asset sweep (`:820-834`, id `POWER-UNAVAILABLE-ASSET-<assetId>`) check power per rule/asset with no dedupe.
- **Live caller chain:** `createSchedulerSystem.run` → `runNightAutomations` → `appendAutomationNotice` / `lastAutomationNight.executions`.
- **Why it matters:** one bound asset under an outage is refused twice in the same Night (rule + sweep), producing two refusals in the evidence wall. Ids are unique so nothing crashes, but the agent sees duplicate work.
- **Fix:** track `refusedAssets: Set<string>` alongside `wornAssets` and emit at most one `power_unavailable` record/notice per asset id per Night; keep `uniqueNoticeId` as the idempotency backstop.

## F6 [Low] No per-asset usage counter for the once-per-night guarantee

- **Where:** `src/farmbench/engine/automation-assets.ts#AutomationAssetState` (`:36-50`) has `conditionPct` and `lastMaintenanceYearIndex` only; `automation.ts#AutomationExecution` (`:75-83`) has `applied`/`reason` but no wear charge; `lastAutomationNight` is published by `operations.ts#get_power_status` (`:1028-1029`) and `observe-views.ts#projectAutomationView` (`:2762-2774`).
- **Live caller chain:** `runNightAutomations` → `lastAutomationNight` → `get_power_status`/observation → agent.
- **Why it matters:** the agent cannot read "one effect, one wear charge last night" from settled state; it must diff condition across snapshots.
- **Fix:** add `nightsUsed`, `lastWornDay`/`lastWornYearIndex` to `AutomationAssetState`, increment in `useAutomationAsset` with a per-night guard, add `wearCharged`/`conditionAfter` to `AutomationExecution`, and project all of them in `get_power_status` and `projectAutomationView`.

## Verified working (source-verified)

- `power-system.ts#powerAvailable` (`:233-242`) gates every rule-bound asset before effect and wear, through both `runNightAutomations` branches; caller `scheduler/index.ts#createSchedulerSystem.run`.
- `automation-assets.ts#assetForRule`/`#boundAssetIdsForRules` (`:345-394`) exclude condition-0 assets; caller `runNightAutomations`. Worn-out assets stop executing without double wear.
- `automation.ts#runNightAutomations` writes each asset at most once per Night via `wornAssets`; caller is the Night-only scheduler branch.
- `automation-assets.ts#serviceAutomationAsset` (`:499-549`) restores to 100 with one priced `equipment`/`cash` posting; caller `operations.ts#service_automation`.
- `automation-assets.ts#AUTOMATION_ASSET_PROFILES` (re-exported from `automation-profiles.ts`) is the single authority for capital, load, labour, repair and effect class, with live consumers in `buyAutomationAsset`, `serviceAutomationAsset`, `chargeAutomationAnnualMaintenance`, `installedAutomationLoadKw` and `get_automation_status`.
- `applyAutomationEffect` writes real settled state for seven of nine kinds; the two notice-only kinds have real indirect effects (theft deterrence; installed backup power).
- All helpers the docs name for this lens have live callers (`applyAutomationEffect`, `useAutomationAsset`, `serviceAutomationAsset`, `powerAvailable`, `boundAssetIdsForRules`, `automationRuleAssets`, `automationServiceObservation`, `installedSecurityCameras`, `pausedAutomationAssetsForState`, `generatorReserveHoursForState`, `powerLoadSheddingPolicy`, `lastAutomationNight`). No published-but-uncalled helper was found in this slice.
- `tools/registry/operations.ts` registers `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status`, `set_automation`, `report_grid_outage`, `get_power_status`; `tools/registry/infrastructure.ts` registers `refuel_generator`. Phases: status/outage `'*'`, mutations M/A/E.

## Resolved since prior audit

The prior report in this folder is treated as a historical lead only. Comparing it to the current checkout:

- **Partially resolved — prior F1 (notice-only assets wear for doing nothing).** The current `automation.ts#executeAutomationAsset` has a `NO_OP_EFFECT_CODES` set and a `carriedOutage`/`monitoredCamera` refinement that the prior report did not describe. An off-outage `generator_auto_transfer` no longer wears, and idle `night_effect` assets (no feed, no pivot, warm-night heater, no storage headroom, unaffordable dryer) no longer wear. The powered security camera still wears (F1 above), so the prior finding is narrowed, not closed.
- **Unchanged — prior F2/F3/F4/F5.** No `wearPerNight` profile field, `useAutomationAsset` still subtracts 1, `wornAssets` still records attempts, power refusals are still per rule, and there is still no `nightsUsed`/`lastWornDay` counter (now F3/F4/F5/F6). No fix for these was present in this checkout.
- **No regression observed** in the power/service gates, once-per-Night call, or tool registration; the suspected seam "unpowered or under-serviced assets still apply their effect / wear is charged twice per night" was **not** reproduced statically.
- **Runtime note:** the prior report also lacked a runtime probe, and this pass was explicitly forbidden from running tests or a fixed-seed dispatcher/script probe. Runtime behaviour was not re-probed.
