# Findings and fixes - grain dryer controller (`grain_dryer_controller`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario (positive = the fix must hold; negative = the fix must not overreach).

Evidence classes: **source-verified** (read from current `src/`), **source-derived** (arithmetic over published constants), **committed-artifact** (checked-in data/fixtures), **historical** (earlier audit). No runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| GDC-01 | Critical | Open, source-verified | Dryer fixed asset has no production acquisition path, so the controller's Night effect is always a no-op |
| GDC-02 | High | Open, source-verified | Servicing automation restores NAV at ~12.9x its cash cost - a repeatable NAV mint |
| GDC-03 | High | Open, source-derived | The asset cannot pay back: metered drying fuel exceeds the avoided commercial fee and fixed costs have no benefit |
| GDC-04 | Medium | Open, source-verified | Idle/unbound/worn controller still draws 8 kW and posts still-required labour |
| GDC-05 | Medium | Open, source-verified | No backup-capacity upgrade path above the single 20 kW generator; `POWER_UNAVAILABLE` misdirects |
| GDC-06 | Medium | Re-verified (prior DC-WORNOUT-MAP) | `AUTOMATION_ASSET_WORN_OUT` notice maps to `buy_automation` instead of `service_automation` |
| GDC-07 | Medium | Open, source-verified | Rule advisory has no enabling tool and misdirects worn-asset recovery; setup reports no binding verdict |
| GDC-08 | Medium | Open, source-verified | Three asset kinds share `overnight_work_continuation`; one default rule binds at most one |
| GDC-09 | Medium | Open, source-verified | Successful `buy_automation` omits the minted asset id |
| GDC-10 | Medium | Open, source-verified | Dryer recovery hints name tools that cannot create, repair or dispose of a dryer |
| GDC-11 | Medium | Open, source-verified | The dryer fixed asset is absent from the engine observation |
| GDC-12 | Medium | Open, source-verified | 60-acre gate sums raw field acres; optional `linkedId` can hide farm-wide scale and a typo reads as `SCALE_NOT_MET` |
| GDC-13 | Low | Open, source-verified | Execution log says `asset_executed` even when `applied:false` |
| GDC-14 | Low | Open, source-verified | Advisory Nights persist an unbounded notice series - "changes no state" is not literal |
| GDC-15 | Low | Narrowed (prior DC-PROVISIONAL-FALLBACK) | Dryer fuel unit drift: gallons fallback in a litres field, persisted `fuelLitresPerBu` ignored at Night, duplicated litre constant |
| GDC-16 | Low | Open, source-verified | Annual maintenance is day-1-only: no first-year charge for mid-year purchases, immediate charge for a day-1 purchase |
| GDC-17 | Low | Open, source-verified | `serviceDueDay` is optimistic and the 10% alert coexists with execution down to 1% |
| GDC-18 | Low | Open, source-verified | Rules outlive sold assets; no invariant for `assetId` uniqueness or resolution |
| GDC-19 | Low | Open, source-verified | `AUTOMATION_EXECUTED` notice ids are hand-built instead of `uniqueNoticeId`/`stableNoticeId` |
| GDC-20 | Low | Open, source-verified | Status readout gaps: no `ruleBound`/last run per asset; `backupCapacityKw` ignores worn generator while `loadWithinBackup` does not |
| GDC-21 | Low | Open, source-verified | `useAutomationAsset` can drive condition negative for a persisted fractional condition |

---

## GDC-01 - Dryer fixed asset has no production acquisition path, so the controller's Night effect is always a no-op

**Severity:** Critical  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `state.dryer` (`DryerAssetState`) is required by `autoGrainDrying`, but no tool, opener, Night pass or catalog path ever writes it. The controller can be bought, bound, powered and logged as executed while its only effect returns `AUTOMATION_NO_DRYER` every Night.

**Evidence.** `src/farmbench/engine/automation-effects.ts#autoGrainDrying` returns early when `state.dryer === undefined`. An exhaustive `src/` search finds only readers of `state.dryer`: `src/farmbench/tools/registry/storage.ts` (`dry_batch`, `refuel_dryer`), `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`, `src/farmbench/engine/machinery.ts#dryerAuctionSettlement`/`#withDryerDisposed`, `src/farmbench/engine/state/invariants-extra.ts#assertDryerAssetState` and the Elysia observation projection. `serviceDryer`, `dryerAuctionSettlement` and `withDryerDisposed` have no caller. The canonical opening (`src/farmbench/engine/scenario.ts#buildStartingState`) has no dryer, and opening scenarios do not add one. Only test fixtures construct one (for example `tests/unit/entity-readiness/equipment-grain-dryer.test.ts`) - committed-artifact evidence that the shape is test-only.

**Fix.** Give the dryer a real production lifecycle. Minimal complete option: register `dryer` through `src/farmbench/tools/registry/storage.ts#storageToolEntries` as `manage_storage action=install_dryer` / `service_dryer` / `sell_dryer`, backed by `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`, `src/farmbench/engine/machinery.ts#dryerAuctionSettlement` and `#withDryerDisposed`, posting through `src/farmbench/engine/ledger.ts#postLedgerEntry` and writing `FarmState.dryer` with a catalog-priced capacity/fuel profile. Alternative: add a `dryer` kind to `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` and a converter that installs the persisted dryer. Until one exists, the controller must not be advertised as a `night_effect` asset.

**Regression scenarios.**
- Positive: An agent acquires a dryer through the named tool, binds the controller, and a wet `bu` lot's moisture falls toward the catalog safe maximum on the next Night, with one fuel posting.
- Negative: Without a dryer the controller still returns `AUTOMATION_NO_DRYER`, posts no fuel, wears nothing and changes no inventory.

---

## GDC-02 - Servicing automation restores NAV at ~12.9x its cash cost - a repeatable NAV mint

**Severity:** High  
**Status:** Open, source-verified  
**Evidence class:** source-derived

**Claim.** `serviceAutomationAsset` charges `annualMaintenanceCents × (100 − condition)/100` but restores the asset to 100, and NAV is `capitalCents × condition/100`. For the grain dryer controller every full restore converts 70,000c of cash into 900,000c of NAV (830,000c net; 540,000c − 70,000c = 470,000c net in the forced basis).

**Evidence.** `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` and `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` versus `src/farmbench/engine/scoring.ts#automationCapitalCents` and `#FORCED_LIQUIDATION_HAIRCUTS.automation` (0.6). At condition 0 the holding-NAV delta is +830,000c for 70,000c; at condition 50 it is +415,000c for 35,000c. The action is advertised by the service-due alert, so it is the encouraged path, not a hidden exploit.

**Fix.** Make the service price consistent with the NAV credit. Either price a full restore from the capital basis (for example a published repair share of `capitalCents`), or stop marking automation at `capital × condition` and instead mark it at a basis that service cannot reset for less than it restores (`src/farmbench/engine/automation-profiles.ts#automationRepairCostCents`, `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset`, `src/farmbench/engine/scoring.ts#automationCapitalCents`). Keep one authority: the NAV mark and the service price must be derived from the same table.

**Regression scenarios.**
- Positive: Servicing an asset at 0 condition increases total NAV by no more than the cash paid (delta ≤ 0 for a pure repair), in both holding and forced bases.
- Negative: A worn asset still returns to condition 100, a full-condition asset still refuses with `NO_REPAIR_NEEDED`, and the price still scales with condition restored.

---

## GDC-03 - The asset cannot pay back: metered drying fuel exceeds the avoided commercial fee and fixed costs have no benefit

**Severity:** High  
**Status:** Open, source-derived  
**Evidence class:** source-derived

**Claim.** As implemented the controller produces zero benefit while costing 70,000c/yr maintenance plus 164,250c/yr labour. Even if a dryer existed, its metered fuel (~10.2c per bushel per moisture point) exceeds the commercial drying fee the Night path avoids (corn band 4-8c, midpoint 6c) and the fixed costs dwarf any margin.

**Evidence.** `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.grain_dryer_controller`; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (0.25 h × `src/farmbench/engine/direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` 1,800 × 365 = 164,250); `src/farmbench/engine/drying.ts#DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (0.02 gal) × 3.785411784 L/gal × ~135c/L ≈ 10.2c; catalog corn `elevator_drying_fee_cents_per_bu_per_point` 4-8 (midpoint used by `src/farmbench/tools/registry/storage.ts#dryingRateCentsPerBu`). The 0.5 h/day saved only lowers the scheduler reserve by 0.25 h/day (`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`); it posts no cash.

**Fix.** Recalibrate the profile or the metered rate so the controller's variable cost is below the fee it avoids, and publish the payback: `capitalCents`, `annualMaintenanceCents` and `hoursSavedPerDay` in `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`, and/or the fuel rate in `src/farmbench/engine/calibrated-livestock.ts#dryingFuelGalPerBuPerPoint`. If the asset is intentionally a convenience rather than a profitable enterprise, label it explicitly as such in the tool description and the profit-opportunity register.

**Regression scenarios.**
- Positive: A Night drying 4,500 bu across 5 points has fuel cost at or below the commercial fee it avoids, and the published payback is within the 365-day horizon.
- Negative: An oversized batch is still capped at `MAX_DRYER_BUSHELS_PER_CALL` (5,000 bu) and still refuses when the persisted tank cannot cover the burn.

---

## GDC-04 - Idle/unbound/worn controller still draws 8 kW and posts still-required labour

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `installedAutomationLoadKw` counts every asset with condition > 0 regardless of rule binding, power state or whether its effect can run, and `chargeAutomationLabourNight` charges the still-required hours for every asset regardless of the same conditions. A controller with no enabled rule, or with no dryer, still occupies 8 kW of a 20 kW backup budget and costs 450c per Night.

**Evidence.** `src/farmbench/engine/power-system.ts#installedAutomationLoadKw` (filters only `conditionPct > 0`); `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (skips only when `assetCount === 0` or `hoursStillRequiredPerDay <= 0`).

**Fix.** Count load and still-required labour only for assets that are serviced **and** bound to an enabled rule (or charge an explicitly published standby share). `src/farmbench/engine/power-system.ts#installedAutomationLoadKw`, `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`, with the binding set from `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules`.

**Regression scenarios.**
- Positive: An installed but unbound controller contributes 0 kW and no still-required labour charge; the `no_enabled_rule` execution still records.
- Negative: A bound, serviced controller still contributes 8 kW and its 450c/Night charge, and annual maintenance still posts.

---

## GDC-05 - No backup-capacity upgrade path above the single 20 kW generator; `POWER_UNAVAILABLE` misdirects

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** During an outage `powerAvailable` requires generator capacity ≥ total installed load. Only one `generator_auto_transfer` asset can exist (duplicate purchase refused), so a load above 20 kW cannot be covered, and the `POWER_UNAVAILABLE` message tells the agent to "buy_automation", which will be refused.

**Evidence.** `src/farmbench/engine/power-system.ts#powerAvailable`, `#generatorUsable`; `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` duplicate check; `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.generator_auto_transfer` (`generationKw: 20`); `src/farmbench/engine/automation.ts#runNightAutomations` message.

**Fix.** Either allow additive backup capacity (a second generator kind or an upgrade action) or make the message name an action that actually helps (`sell_automation` to shed load, `service_automation` for a worn switch). `src/farmbench/engine/automation.ts#runNightAutomations` message text and the corresponding `NOTICE_TOOL_BY_CODE` entry.

**Regression scenarios.**
- Positive: With load > backup, the named remedy either raises capacity or lowers load, and following it makes `powerAvailable` true on the next outage Night.
- Negative: A second generator purchase is still refused as a duplicate, and a load within 20 kW still runs.

---

## GDC-06 - `AUTOMATION_ASSET_WORN_OUT` notice maps to `buy_automation` instead of `service_automation`

**Severity:** Medium  
**Status:** Re-verified (prior DC-WORNOUT-MAP)  
**Evidence class:** source-verified

**Claim.** The worn-out condition alert itself carries `enablingTool: 'service_automation'`, but the notice-code map still resolves the same code to `buy_automation`. Following it leads to a refused duplicate purchase.

**Evidence.** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` line `AUTOMATION_ASSET_WORN_OUT: 'buy_automation'`; compare `AUTOMATION_SERVICE_DUE: 'service_automation'` and `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` (`enablingTool: 'service_automation'`).

**Fix.** Change the map entry to `service_automation`. `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

**Regression scenarios.**
- Positive: The worn-out notice resolves to `service_automation`, and servicing clears the alert.
- Negative: A healthy asset emits neither `AUTOMATION_SERVICE_DUE` nor `AUTOMATION_ASSET_WORN_OUT`.

---

## GDC-07 - Rule advisory has no enabling tool and misdirects worn-asset recovery; setup reports no binding verdict

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `AUTOMATION_RULE_ADVISORY` is appended without an `enablingTool`, and its text says "Buy and service the matching asset with buy_automation". For a worn asset the correct action is `service_automation`, and `set_automation` itself returns no indication that a rule is unbound.

**Evidence.** `src/farmbench/engine/automation.ts#runNightAutomations` advisory branch (`appendAutomationNotice(..., 'AUTOMATION_RULE_ADVISORY', ...)` with no tool); `src/farmbench/engine/automation-assets.ts#assetForRule` filters `conditionPct > 0`; `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `set_automation` returns only the stored rule.

**Fix.** Pass a truthful `enablingTool` (service when a matching worn asset exists, buy when none, set when ambiguous) and have `set_automation` return `{ boundAssetId, bindingReason }` from `assetForRule` so the intent is reported at write time. `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.

**Regression scenarios.**
- Positive: A rule whose only matching asset is worn produces an advisory naming `service_automation`; `set_automation` reports the binding verdict immediately.
- Negative: A rule with an exact `assetId` binding produces no advisory and reports the bound id.

---

## GDC-08 - Three asset kinds share `overnight_work_continuation`; one default rule binds at most one

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `auto_scraper`, `grain_dryer_controller` and `egg_collector` all execute `overnight_work_continuation`. `assetForRule` refuses an ambiguous candidate set, and `set_automation` derives one default id `AUTO-overnight_work_continuation`, so a farm with two of these assets can run only one until it creates distinct rule ids and binds each explicitly.

**Evidence.** `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`; `src/farmbench/engine/automation-assets.ts#assetForRule`, `#assetsForRuleKind`; `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (`id = explicitId || 'AUTO-' + kind`).

**Fix.** Give each asset kind its own rule kind (for example `grain_drying`, `manure_scraping`, `egg_collection`) in `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` and `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, or make the default rule id include the asset when one is bound.

**Regression scenarios.**
- Positive: With a scraper and a dryer installed, each enabled rule executes its own asset in the same Night.
- Negative: A farm with one asset still binds without an explicit `assetId`, and an ambiguous two-asset farm still refuses to guess.

---

## GDC-09 - Successful `buy_automation` omits the minted asset id

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** The purchase result returns cost and profile values but not `AUTO-ASSET-n`, so the agent must call `get_automation_status` before it can bind, service or sell the asset it just bought.

**Evidence.** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `buy_automation` success `data`; the id is minted inside `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` but `AutomationResult` carries only `{ ok, state, costCents }`.

**Fix.** Return the new asset id (and kind/linkedId) from `AutomationResult` or look it up from the post-state diff in the handler: `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`.

**Regression scenarios.**
- Positive: The success response contains an `assetId` that `get_automation_status` lists, and `set_automation assetId=<id>` binds it.
- Negative: A refused purchase still returns no id and no state change.

---

## GDC-10 - Dryer recovery hints name tools that cannot create, repair or dispose of a dryer

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `DRYER_BROKEN` names `repair_infrastructure_asset`, but `dryer` is not an infrastructure asset kind; `refuel_dryer` with no dryer names `build_structure`, but no structure kind is a dryer. The real dryer service/disposal helpers are not exposed.

**Evidence.** `src/farmbench/tools/registry/storage.ts` `dryBatch` (`enablingTool: 'repair_infrastructure_asset'`) and `refuelDryer` (`enablingTool: 'build_structure'`); `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (no `dryer`); `src/farmbench/tools/registry/structures.ts#structuresToolEntries` (barn, machine shed, grain bin hopper, flower cooler only); `src/farmbench/engine/infrastructure-assets.ts#serviceDryer`, `src/farmbench/engine/machinery.ts#dryerAuctionSettlement`, `#withDryerDisposed` (no callers).

**Fix.** Expose the real lifecycle and point hints at it: `manage_storage action=service_dryer` (→ `serviceDryer`), `action=sell_dryer` (→ `dryerAuctionSettlement` + `withDryerDisposed`), and an install path (GDC-01). Update the `DRYER_BROKEN` and no-dryer hints in `src/farmbench/tools/registry/storage.ts`.

**Regression scenarios.**
- Positive: A broken dryer is recoverable through the tool the refusal names, and refuel without a dryer names an action that can install one.
- Negative: A healthy dryer still refuses service without posting, and an absent dryer still refuses refuel.

---

## GDC-11 - The dryer fixed asset is absent from the engine observation

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `buildObservation` publishes no dryer condition, fuel or capacity, although the controller's entire effect depends on it. Only the Elysia dashboard's own projection reads `state.dryer`.

**Evidence.** No `dryer` match in `src/farmbench/engine/observe.ts` or `src/farmbench/engine/observe-views.ts`; the web server projection at `src/_elysia/app/src/sessions/observation.ts` reads it. `src/farmbench/engine/state/types.ts#DryerAssetState` is otherwise only reachable through `manage_storage`.

**Fix.** Project the persisted dryer into the observation storage slice (condition, fuel gallons, capacity, air temperature, target moisture) from the same fields the tools read: `src/farmbench/engine/observe-views.ts` storage view and/or `src/farmbench/tools/registry/storage.ts#storageToolEntries` `bin_prep_status`.

**Regression scenarios.**
- Positive: With an installed dryer the observation shows its condition and fuel; with none it adds no field.
- Negative: Existing standard observations without a dryer keep byte-identical output.

---

## GDC-12 - 60-acre gate sums raw field acres; optional `linkedId` can hide farm-wide scale and a typo reads as `SCALE_NOT_MET`

**Severity:** Medium  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** The dryer's scale is every field acre, including pasture, fallow or non-grain land, and passing `linkedId` narrows the sum to that one field. A farm with 100 acres that names a 40-acre field in the call is refused `SCALE_NOT_MET`, and an unknown `linkedId` silently sums zero instead of `UNKNOWN_ID`.

**Evidence.** `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.grain_dryer_controller` (`scaleBasis: 'acres'`, no enterprise predicate); `src/farmbench/engine/automation-assets.ts#scaleFor`, `#scaleForAsset` (`onlyId` filter); `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (no `linkedId` validation).

**Fix.** Validate `linkedId` (field/herd must exist → `UNKNOWN_ID`), report both total and linked scale in the refusal, and either drop the `onlyId` narrowing for kinds whose effect ignores `linkedId` or require a grain-relevant predicate. `src/farmbench/engine/automation-assets.ts#scaleForAsset`, `src/farmbench/tools/registry/operations.ts#operationsToolEntries`.

**Regression scenarios.**
- Positive: A 70-acre farm naming a 40-acre field either passes on total scale or is told both numbers; an unknown id returns `UNKNOWN_ID`.
- Negative: A genuinely 40-acre farm still gets `SCALE_NOT_MET`.

---

## GDC-13 - Execution log says `asset_executed` even when `applied:false`

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** The reason string is `asset_executed:<kind>` regardless of `didWork`, so the persisted last-Night record reads as a successful execution for a Night that only emitted `AUTOMATION_NO_DRYER`.

**Evidence.** `src/farmbench/engine/automation.ts#runNightAutomations` asset loop and rule branch (`reason: 'asset_executed:' + asset.kind`).

**Fix.** Use `asset_idle:<kind>:<no-op-code>` when `didWork` is false, keeping `asset_executed` for real work. `src/farmbench/engine/automation.ts#runNightAutomations`.

**Regression scenarios.**
- Positive: No dryer yields an idle reason and `applied:false`.
- Negative: A real drying Night yields `asset_executed` and `applied:true`.

---

## GDC-14 - Advisory Nights persist an unbounded notice series - "changes no state" is not literal

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** An unbound rule appends a new `AUTOMATION_RULE_ADVISORY` notice every Night (unique suffix from `uniqueNoticeId`) and records `lastAutomationNight`, so the state hash changes each Night and notices grow without bound even though no enterprise state changes.

**Evidence.** `src/farmbench/engine/automation.ts#runNightAutomations` advisory branch (`appendAutomationNotice` with base `AUTOMATION-ADVISORY-<ruleId>`); `src/farmbench/core/ids.ts#uniqueNoticeId`.

**Fix.** Emit the advisory once per rule per year/day with a stable id (`stableNoticeId`) or refresh a single record; do not include advisory-only rows in `lastAutomationNight` as executions. `src/farmbench/engine/automation.ts#runNightAutomations`.

**Regression scenarios.**
- Positive: Two consecutive advisory Nights keep one notice id and do not grow the notice list.
- Negative: A real execution still appends its own distinct notice and execution row.

---

## GDC-15 - Dryer fuel unit drift: gallons fallback in a litres field, persisted `fuelLitresPerBu` ignored at Night, duplicated litre constant

**Severity:** Low  
**Status:** Narrowed (prior DC-PROVISIONAL-FALLBACK)  
**Evidence class:** source-verified

**Claim.** In `autoGrainDrying`, `DryerState.fuelLitresPerBu` is filled with `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (a gallons value) when the persisted dryer lacks the field, and the actual tank burn uses the global calibrated gallon rate rather than the persisted `fuelLitresPerBu`. `DRYER_LITRES_PER_GALLON` is re-declared privately here and in `infrastructure-assets.ts` although `drying.ts` exports it.

**Evidence.** `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (lines constructing `dryer`, `DRYER_LITRES_PER_GALLON`), `src/farmbench/engine/drying.ts#DRYER_LITRES_PER_GALLON`, `src/farmbench/engine/infrastructure-assets.ts` (private copy). Note the earlier broader claim is refuted for the controller: with no dryer the function returns before planning, so the fallback only applies to a persisted dryer missing optional fields.

**Fix.** Import the one litre constant, resolve `fuelLitresPerBu` from a litres authority (`dryerFuelGallonsPerBuPerPoint() × DRYER_LITRES_PER_GALLON` or the persisted field), and burn through the same rate the plan uses. `src/farmbench/engine/automation-effects.ts#autoGrainDrying`.

**Regression scenarios.**
- Positive: A persisted dryer with `fuelLitresPerBu: 0.03` plans at 0.03 and the tank burn equals `dryerBatchFuelGallons(...)` litres; a dryer without the field plans the published default.
- Negative: A lot already at or below target still produces no plan and no posting.

---

## GDC-16 - Annual maintenance is day-1-only: no first-year charge for mid-year purchases, immediate charge for a day-1 purchase

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `chargeAutomationAnnualMaintenance` runs only when `clock.day === 1` and charges every asset not stamped for that year. An asset bought on day 200 pays nothing until day 1 of the next year; one bought on day 1 pays the full annual fee that same Night.

**Evidence.** `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` (`if (clock.day !== 1) return state;`).

**Fix.** Prorate by installed day or bill on the installation anniversary; keep the per-asset year stamp as the once guard. `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`.

**Regression scenarios.**
- Positive: A day-200 purchase pays no full-year fee in year 0 and a prorated (or anniversary) share thereafter.
- Negative: An asset held from day 1 still pays exactly 70,000c once per year.

---

## GDC-17 - `serviceDueDay` is optimistic and the 10% alert coexists with execution down to 1%

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `serviceDueDay = day + (condition − 10)` assumes one wear point per Night even when the asset is unpowered, unbound or no-ops, and the alert fires at condition ≤ 10 while execution continues until condition 0.

**Evidence.** `src/farmbench/engine/automation-assets.ts#automationServiceObservation`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`; `#assetForRule` (`conditionPct > 0`).

**Fix.** Derive the deadline from observed execution frequency (lastAutomationNight history) or label it optimistic in the payload (it is documented but not surfaced as a field); explain or align the alert and stop thresholds. `src/farmbench/engine/automation-assets.ts#automationServiceObservation`.

**Regression scenarios.**
- Positive: An unpowered asset's `serviceDueDay` does not shrink; a nightly-working asset still warns about 10 nights before wear-out.
- Negative: A healthy asset still reports `serviceDue:false` and zero next-service cost.

---

## GDC-18 - Rules outlive sold assets; no invariant for `assetId` uniqueness or resolution

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** Selling an asset leaves any enabled rule bound to a now-missing `assetId`. `assetForRule` returns undefined forever and the advisory repeats. `assertAutomation` validates id uniqueness among rules but not `assetId` uniqueness or resolution, despite the state comment requiring uniqueness among enabled rules.

**Evidence.** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (no rule cleanup); `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAutomation`; `src/farmbench/engine/state/advanced-systems-state.ts#AutomationRuleState` comment.

**Fix.** Clear or disable rules bound to a sold asset in `sellAutomationAsset`, and add `assetId` uniqueness (and resolution when assets exist) to `assertAutomation`.

**Regression scenarios.**
- Positive: Selling the bound asset disables its rule or reports it; a restored state with two enabled rules bound to one asset is rejected.
- Negative: A valid rule survives a sale of an unrelated asset.

---

## GDC-19 - `AUTOMATION_EXECUTED` notice ids are hand-built instead of `uniqueNoticeId`/`stableNoticeId`

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** The scheduler constructs `NOTICE-AUTO-<year>-<day>-<index>` directly, unlike the `uniqueNoticeId`-guarded notices from the automation loop. A same-day replay from the same pre-state can produce ids that collide with already-persisted notices.

**Evidence.** `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` execution-notice mapping.

**Fix.** Build the id through `src/farmbench/core/ids.ts#stableNoticeId` on the execution identity (rule/asset + year + day) or `#uniqueNoticeId` against existing notices.

**Regression scenarios.**
- Positive: Replaying a Night from the same pre-state yields identical notice ids.
- Negative: Two executions in one Night still keep distinct ids.

---

## GDC-20 - Status readout gaps: no `ruleBound`/last run per asset; `backupCapacityKw` ignores worn generator while `loadWithinBackup` does not

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** `get_automation_status` assets lack `ruleBound` and `lastRun` (the observation view has them), and it reports `backupCapacityKw: power.generatorKw` even when the generator is worn out, while `loadWithinBackup` goes through `powerAvailable` which does honour condition. It also publishes no load kW on the power tool.

**Evidence.** `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `get_automation_status`; `src/farmbench/engine/observe-views.ts#projectAutomationView`; `src/farmbench/engine/power-system.ts#generatorUsable`.

**Fix.** Add `ruleBound`/`lastRun` to the tool rows and derive `backupCapacityKw` from the same usable-generator predicate; publish `totalLoadKw` on `get_power_status`. `src/farmbench/tools/registry/operations.ts#operationsToolEntries`.

**Regression scenarios.**
- Positive: A worn generator reports zero usable backup and `loadWithinBackup:false` in both the tool and observation.
- Negative: A healthy 20 kW generator still reports 20 kW and a load within it still passes.

---

## GDC-21 - `useAutomationAsset` can drive condition negative for a persisted fractional condition

**Severity:** Low  
**Status:** Open, source-verified  
**Evidence class:** source-verified

**Claim.** Condition is validated as a finite 0..100 number but not required to be an integer. `useAutomationAsset` subtracts 1 from a value like 0.5, producing -0.5, which the next invariant sweep rejects as a harness error.

**Evidence.** `src/farmbench/engine/automation-assets.ts#useAutomationAsset`; `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (bounds only).

**Fix.** Clamp at zero (`Math.max(0, condition - 1)`) or require integer condition in the invariant. `src/farmbench/engine/automation-assets.ts#useAutomationAsset`.

**Regression scenarios.**
- Positive: A persisted 0.5 condition becomes 0, not -0.5.
- Negative: A 100 condition still becomes 99 after one worked Night.
