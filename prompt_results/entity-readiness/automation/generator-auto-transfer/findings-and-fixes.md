# Findings and fixes - generator auto-transfer (`generator_auto_transfer`)

Source-first audit. No runtime probe was performed, so every finding is **source-verified** or **source-derived** unless noted; none rests on prior reports. Where a finding touches a previously resolved item (G-F1, A-F1, A-F3), the resolved fix is acknowledged and the remaining defect is stated precisely.

Counts: **3 High, 7 Medium, 7 Low, 0 Critical**.

---

## High

### GAT-01 - Selling one switch clears every generator source in the shared power record

- **Severity:** High · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (lines 585-605), `src/farmbench/engine/power-system.ts#PowerState` (29-54), `src/farmbench/engine/power-system.ts#installGenerator` (477-521)
- **What:** `PowerState` aggregates `generatorKw`, `generatorFuelL` and `autoTransfer` with no per-asset attribution. Selling any `generator_auto_transfer` overwrites all three with zero/false. A farm that also owns a `generator` infrastructure asset (100,000¢, which itself installs 20 kW/100 L/autoTransfer) or a second switch loses that remaining asset's capacity and fuel silently; `assertStateInvariants` does not reconcile power with assets.
- **Fix:** in `sellAutomationAsset`, rebuild `PowerState` from the remaining sources - remaining `generator_auto_transfer` assets plus `extendedSystems.infrastructure.assets` of kind `generator` - subtracting only this asset's contribution; clear `autoTransfer` only when no source remains. Add an invariant in `assertLeverageState` (or a new `assertPowerSourcesConsistent`) that `generatorKw > 0` implies at least one installed generator source.
- **Positive regression:** register `generator` (20 kW/100 L) then buy the switch (40 kW/300 L); `sell_automation` the switch → power is 20 kW/100 L, `autoTransfer: true`, and an active outage still carries automation.
- **Negative regression:** selling the only switch → 0 kW/0 L/`autoTransfer: false`; `pausedAutomationAssetsForState` lists powered assets and the outage alert names `get_power_status`/`refuel_generator`.

### GAT-02 - `report_grid_outage` hides `days`, advertises `daysRemaining`, and rejects `cause`/`extend`

- **Severity:** High · **Status:** open · **Evidence:** source-verified + committed-artifact (`docs/reference/tools/operations-7.json`)
- **Where:** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `report_grid_outage` (930-972); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392-413); `src/farmbench/engine/power-system.ts#reportGridOutage` (246-325, extend branch 277-305)
- **What:** the handler reads `input['days']`, but the exported schema contains `daysRemaining` (ignored by the handler) and not `days`. A schema-following call passes `daysRemaining`, so `days` is `NaN` and the engine returns `VALIDATION_ERROR`. The description advertises `extend=true` and `cause`, but neither key is in the dispatch validation key set, so dispatch rejects them and the engine's extend branch is unreachable from any public tool.
- **Fix:** give `report_grid_outage` a declared schema with `days` (required integer 1-30), optional `cause`, optional `extend`, and remove `daysRemaining`; or add `days`/`cause`/`extend` to `TOOL_ARG_KEYS_BY_NAME` and `REQUIRED_TOOL_ARGS['report_grid_outage']`.
- **Positive regression:** `report_grid_outage {days: 3}` persists a 3-night outage; a second call `{days: 5, extend: true}` keeps the cause and raises remaining to 5.
- **Negative regression:** `{days: 0}` and `{days: 31}` return `VALIDATION_ERROR` with the power state unchanged; `{daysRemaining: 3}` is either aliased to `days` or refused as unknown - never silently ignored.

### GAT-03 - The 2.8M switch is economically dominated by the 100k infrastructure generator

- **Severity:** High · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` (229-236); `src/farmbench/engine/infrastructure-service.ts#infrastructureRegistrationCostCents` (69-78); `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.generator_auto_transfer` (141-153); `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (271-314)
- **What:** `register_infrastructure_asset {kind:'generator'}` costs 100,000¢ and installs 20 kW/100 L/`autoTransfer: true`. The automation switch costs 2,800,000¢, installs 20 kW/200 L/`autoTransfer: true`, saves 0 h/day, requires 0.1 h/day (65,700¢/yr cash) and 160,000¢/yr maintenance. The switch's only incremental physical value is 100 L of fuel (≈13,500¢) plus its condition-based rule.
- **Fix:** assign the transfer capability to exactly one entity - remove `installGenerator` from `register_infrastructure_asset` (the infrastructure generator then supplies kW/fuel but not the switch), or re-price/re-scope the automation profile and its maintenance so the switch's advantage is real.
- **Positive regression:** after the fix, registering only a `generator` leaves `autoTransfer: false` and `get_power_status` names `buy_automation` as the missing-switch enabling tool.
- **Negative regression:** buying `generator_auto_transfer` still installs 20 kW/200 L/`autoTransfer: true`, and an outage still carries automation.

---

## Medium

### GAT-04 - Independent generator sources are condition-coupled

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/power-system.ts#generatorUsable` (137-157), `#generatorInfrastructureFactor` (125-136)
- **What:** `generatorUsable` is false when no `generator_auto_transfer` has condition > 0, even if a healthy infrastructure generator supplies the same `PowerState`; `generatorInfrastructureFactor` is 0 when any registered `generator` is failed, even if the switch is at 100%. One paid source's condition disables another's.
- **Fix:** attribute capacity/condition per source (separate fields or a best-source selection) instead of ANDing the two predicates.
- **Positive regression:** worn switch (0%) + healthy infrastructure generator → `powerAvailable` true during an outage.
- **Negative regression:** worn switch alone → `powerAvailable` false, `pausedAutomationAssetsForState` lists powered assets, and the condition alert names `service_automation`.

### GAT-05 - Wear follows rule execution, not outage carrying; service is unreachable in a normal season

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified / source-derived
- **Where:** `src/farmbench/engine/automation.ts#executeAutomationAsset` (226-262, `carriedOutage` 244-246, wear 257-260); `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (247-270), `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (622)
- **What:** the switch carries outages and burns fuel through `advancePowerNight`, but condition decays only inside `executeAutomationAsset`. With no enabled `security` rule it never wears; with one it needs 90 carried outage nights to reach the 10% service alert and 100 to wear out, versus a few outage nights per year. The resolved G-F1 fix (condition now decays) is present; this finding is about its trigger set and calibration.
- **Fix:** decay the switch in `advancePowerNight` whenever `!gridUp && generatorUsable` (once per Night, rule-independent), and/or publish a switch-specific wear rate and band.
- **Positive regression:** 20 carried outage nights with no rule → condition 80 and a service-due alert at 10.
- **Negative regression:** 20 grid-up nights → condition 100; a worn switch still refuses to carry load until serviced.

### GAT-06 - `loadWithinBackup` is vacuously true while the grid is up

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` (284-286); `src/farmbench/engine/power-system.ts#powerAvailable` (233-242); `src/farmbench/tools/registry/operations.ts` (913-915)
- **What:** the predicate is `powerAvailable`, which short-circuits true when `gridUp`. A 20 kW generator with 34 kW of serviced automation reports `loadWithinBackup: true` until the outage starts.
- **Fix:** publish a separate `backupCoversLoad: generatorKw >= totalLoadKw`, or compare capacity whenever a generator or load exists.
- **Positive regression:** grid up, load 34 kW, generator 20 kW → `backupCoversLoad: false`.
- **Negative regression:** load 10 kW → true; no generator and no load → true.

### GAT-07 - Reserve hours read zero at zero load, contradicting the reserve alert

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/power-system.ts#generatorReserveHoursForState` (173-179); `src/farmbench/engine/observe-views.ts` (2911); `src/_astro/src/game/power-plan.ts` (131-153)
- **What:** fuel is divided by automation load, and zero load returns 0. A fresh 20 kW/200 L switch with no other automation publishes 0 h; the UI derives 0 nights and renders "under a tenth of a night" in danger tone while `lowGeneratorReserveAlert` is silent at 200 nights.
- **Fix:** compute reserve from the generator's own capacity burn (or publish a labelled `no_load` state) and align the UI with the alert.
- **Positive regression:** fresh switch with no load shows 200 nights (or "no load") and no danger tone.
- **Negative regression:** 1 L shows 1 night plus `GENERATOR_LOW_RESERVE` with `refuel_generator`.

### GAT-08 - Worn-out asset guidance points at purchase instead of service

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation.ts` (749-767); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (4416-4417)
- **What:** the advisory for "no serviced asset" says "Buy and service the matching asset with buy_automation", and `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation`, though a worn asset (0%) is restored by `service_automation` and a second purchase is refused as a duplicate. The alert object itself does carry `service_automation`.
- **Fix:** distinguish "no asset" from "worn asset" in the advisory, and map `AUTOMATION_ASSET_WORN_OUT` to `service_automation`.
- **Positive regression:** a 0% switch's advisory names `service_automation`, and the fallback resolves to it.
- **Negative regression:** with no switch installed the advisory still names `buy_automation`.

### GAT-09 - `set_automation` accepts `assetId` but the provider schema omits it

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified + committed-artifact (`docs/reference/tools/operations.json`)
- **Where:** `src/farmbench/tools/registry/operations.ts` (495-531); `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392-413)
- **What:** the handler validates `assetId`/`asset_id` and the Night advisory tells the agent to pass `assetId`, but the exported schema does not include it (the description never says "asset"). Dispatch accepts it because it is a known global key, so binding works only by ignoring the published schema.
- **Fix:** mention `assetId` in the `set_automation` description or declare it in a hand-written schema.
- **Positive regression:** the schema contains `assetId`; `{ruleType:'security', ruleId:'SEC-GEN', assetId:'AUTO-ASSET-1'}` executes the switch.
- **Negative regression:** `assetId` of a camera with `ruleType:'frost_heater'` returns `VALIDATION_ERROR` with `ruleKind: 'security'` and stores no rule.

### GAT-10 - Duplicate-purchase guard bypassable through distinct `linkedId`

- **Severity:** Medium · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (158-175); `src/farmbench/engine/power-system.ts#installGenerator` (477-491)
- **What:** the duplicate predicate is `linkedId === undefined || asset.linkedId === undefined ? true : asset.linkedId === linkedId`, so a second `generator_auto_transfer` with a different `linkedId` is accepted and installs another 20 kW/200 L. `linkedId` is hidden from the exported schema, and the guard's own comment says the install is one-time.
- **Fix:** for kinds whose effect ignores `linkedId`, refuse same-kind duplicates regardless of `linkedId`; validate `linkedId` against a real herd/field otherwise.
- **Positive regression:** a second switch with `linkedId:'H-2'` returns `PRECONDITION_FAILED` and leaves cash/power unchanged.
- **Negative regression:** a second `auto_feeder` for a different herd still succeeds.

---

## Low

### GAT-11 - Per-asset `lastRun` is always null

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/observe-views.ts#projectAutomationView` (2731-2735, 2751-2755); `src/farmbench/engine/automation.ts` (794-802)
- **Fix:** stamp `assetId` on `AutomationExecution` and match on it.
- **Positive regression:** a bound switch that ran shows its last reason.
- **Negative regression:** an idle asset still shows null.

### GAT-12 - Power-failure notices are duplicated and not machine-readable

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation.ts` (768-783, 820-835); `src/farmbench/engine/observe-alerts.ts` (4464-4467); `src/farmbench/engine/automation-effects.ts` (1035-1045)
- **What:** a bound, unpowered switch emits two `POWER_UNAVAILABLE` notices with no `enablingTool`; `STORM_GRID_OUTAGE` maps to `report_grid_outage` (returns `ALREADY_OUT`); the standby message is used on carried outage nights.
- **Fix:** dedupe via a power-failed set, add `enablingTool: 'refuel_generator'`, map the storm notice to `get_power_status`, and branch the generator message on `carriedOutage`.
- **Positive regression:** one notice with `enablingTool: refuel_generator` and no condition loss.
- **Negative regression:** grid-up standby keeps the standby wording.

### GAT-13 - Annual-maintenance timing cliff and unvalidated stamp

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` (435-493); `AutomationAssetState.lastMaintenanceYearIndex` (49); `src/farmbench/engine/automation.ts` (559)
- **What:** the 160,000¢ charge posts only on a day-1 Night: buying on day 1 charges a full year immediately, buying on day 2 charges nothing for the whole 365-day horizon. The stamp is not validated by any invariant.
- **Fix:** pro-rate the first charge by the remainder of the crop year (or bill on the installation anniversary) and validate the stamp in `assertLeverageState`.
- **Positive regression:** bought day 200 → 72,329¢ for the remaining 165 days.
- **Negative regression:** bought day 1 → 160,000¢ once, a second Night pass in the year posts nothing.

### GAT-14 - `refuel_generator` does not draw from the yard diesel supply it names

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/infrastructure.ts` (754-841); `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents` (42-55)
- **What:** the description says "from the yard diesel supply", but the handler posts a fresh delivered-fuel cost and raises `generatorFuelL` without consuming any diesel inventory lot.
- **Fix:** draw litres from the diesel lots (the `yardDieselLitres` basis in `machinery-logistics.ts`) and price what was consumed; refuse with the enabling tool when short.
- **Positive regression:** 500 L of diesel lots, `refuel_generator {litres:100}` → 400 L left and no new delivery charge.
- **Negative regression:** empty yard refuses with the fuel-order tool named and `generatorFuelL` unchanged.

### GAT-15 - Automation labour upkeep debits an income account

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (271-314, entry at 288); `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (`custom_work` is `income`, line 86); `src/farmbench/engine/tax.ts#TAX_INCOME_ACCOUNTS` (115-122)
- **What:** paying the still-required hands debits `custom_work` (income) rather than a wage/expense account, so the cost reduces custom-work income and the ordinary tax base line instead of appearing as an expense. NAV is unaffected; the income statement and the conduct/custom-work readout are.
- **Fix:** debit `wages` (or `labor`/`utilities`) and credit `cash`.
- **Positive regression:** the labour cost appears in the expense account and `custom_work` is unchanged.
- **Negative regression:** cash and NAV deltas remain exactly −180¢ per Night.

### GAT-16 - Rule list has no handler cap while the invariant caps it at 400

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/operations.ts#set_automation` (420-555); `src/farmbench/engine/state/invariants-advanced-systems.ts` (36, 164-208)
- **Fix:** refuse a new rule at the cap with `RECORD_CAP_EXCEEDED`.
- **Positive regression:** the 401st distinct rule is refused by the tool, state unchanged.
- **Negative regression:** overwriting an existing rule id at the cap still succeeds.

### GAT-17 - Purchase refusals omit the recovery tool

- **Severity:** Low · **Status:** open · **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/operations.ts` (741-762)
- **What:** `INSUFFICIENT_FUNDS` and `RECORD_CAP_EXCEEDED` return cost/scale data but no `enablingTool` (compare `refuel_generator`'s `borrow_operating_line`).
- **Fix:** add `enablingTool: 'borrow_operating_line'` for insufficient funds and `sell_automation` (or `get_automation_status`) for the cap.
- **Positive regression:** a low-cash refusal carries `borrow_operating_line`; a full inventory carries `sell_automation`.
- **Negative regression:** the duplicate refusal still carries `get_automation_status`, and every refusal reports `stateHashBefore === stateHash`.
