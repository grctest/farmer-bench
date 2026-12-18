# Findings and fixes - egg collector (egg_collector)

13 findings: **0 Critical, 0 High, 4 Medium, 9 Low**. Every finding is **source-verified** from current code; none is runtime-probed. E-F1, A-F1, A-F2 and A-F3 from earlier waves are **historical** and are not re-reported as open.

Back to the [pack index](README.md).

---

<a id="ec-f1"></a>
## EC-F1 (Medium) - A condition point is worth 32,000c in NAV/resale but costs 2,000c to repair

- **Evidence:** `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` prices a point at `annualMaintenanceCents / 100 = 2,000c` for `egg_collector`, while `src/farmbench/engine/scoring.ts#automationCapitalCents` and `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` price the same point at `capitalCents / 100 = 32,000c` (19,200c on the forced 0.6 haircut). Source-verified.
- **Fix:** give the wear one basis. Either price repairs from capital (e.g. `capitalCents × (100 - condition) / 100 × AUTOMATION_WEAR_REPAIR_SHARE`) or mark the asset NAV/resale from the maintenance basis. Owner `automation-profiles.ts`; sync `scoring.ts#automationCapitalCents` and `automation-assets.ts#sellAutomationAsset`.
- **Positive regression:** at condition 40 the quoted service cost and the holding NAV restored should be within the documented factor (today 60 × 32,000 = 1,920,000c restored for 120,000c); one Night of wear plus one service should not move `scoreFarmRun` profit by more than the documented repair share.
- **Negative regression:** service at 100 is still refused with `NO_REPAIR_NEEDED`; service posts the quote once and a replay is a no-op.

<a id="ec-f2"></a>
## EC-F2 (Medium) - `annualMaintenanceCents` is charged twice (annual Night bill plus wear repair)

- **Evidence:** `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` posts 200,000c once per asset-year, and `#serviceAutomationAsset` posts up to another 200,000c per 100 wear points through the same constant. A collector executing every Night wears 365 points/year, i.e. 730,000c of repair, so the real annual upkeep is 930,000c (plus 328,500c residual labour), 4.65x the published 200,000c. Source-verified.
- **Fix:** split the two economic roles - add a per-point wear tariff (or a yearly repair allowance equal to `annualMaintenanceCents`) to `AutomationAssetProfile`, and publish both numbers. Owner `automation-profiles.ts`; sync `automation-assets.ts#serviceAutomationAsset`, `chargeAutomationAnnualMaintenance` and `get_automation_status`.
- **Positive regression:** over one asset-year with 365 wear points, total maintenance+repair postings stay inside the published annual upkeep band; `get_automation_status` reports both the annual fee and the per-point tariff.
- **Negative regression:** an asset that never executes still posts exactly one 200,000c annual fee and zero repairs.

<a id="ec-f3"></a>
## EC-F3 (Medium) - Hours saved and still required are credited and charged on ownership, not execution

- **Evidence:** `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` sums every asset regardless of `conditionPct` or rule binding; `overheadReserveHoursForState` (`scheduler/capacity.ts`) subtracts the net 0.75 h/day, and `automation.ts#chargeAutomationLabourNight` charges the 0.5 h/night for the same set. A worn-out, unbound collector still grants capacity and costs cash. Source-verified.
- **Fix:** derive the labour view from serviced, rule-bound assets (`conditionPct > 0` and membership in `boundAssetIdsForRules`) or explicitly document ownership-based credit and stop charging residual hours for idle assets.
- **Positive regression:** an asset at condition 0 or with no enabled rule contributes 0 to `hoursSavedPerDay` and 0 to `hoursStillRequiredPerDay`.
- **Negative regression:** a serviced, bound collector still yields exactly 1.25 saved and 0.5 required.

<a id="ec-f4"></a>
## EC-F4 (Medium) - A collector with no layer herd (or a vanished linked herd) is a silent no-op with no reassignment path

- **Evidence:** `src/farmbench/engine/automation-effects.ts#autoEggCollection` returns `{ state, notes: [] }` when `layers.length === 0`; `automation.ts#executeAutomationAsset` then records `applied: false` with a generic `asset_executed:egg_collector` reason and no notice. `AUTOMATION_EXCHANGE_CAPABILITIES.automationAssetReassignment` is false, so the only recovery is `sell_automation`. Source-verified.
- **Fix:** emit an `AUTOMATION_NO_HERD` note naming `set_automation`/`sell_automation`, add it to `NO_OP_EFFECT_CODES`, and include `linkedId` and the reason in the execution row (the code already exists for the feeder).
- **Positive regression:** after the linked herd is sold, the next Night returns a note with an enabling tool, `applied: false`, and condition unchanged.
- **Negative regression:** a healthy bound collector on a live herd emits only `AUTOMATION_EGGS_COLLECTED`.

<a id="ec-f5"></a>
## EC-F5 (Low) - Annual maintenance is charged immediately when an asset is bought before the first Night of a crop year

- **Evidence:** `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` does not set `lastMaintenanceYearIndex`; `#chargeAutomationAnnualMaintenance` charges any asset without the current-year stamp on day 1 Night. A day-1 purchase therefore pays 200,000c that Night, while a day-2 purchase waits ~364 days. Source-verified.
- **Fix:** stamp `lastMaintenanceYearIndex: clock.yearIndex` at install (or pro-rate the first fee from the install day).
- **Positive regression:** buy on day 1 with exactly 3,400,000c cash; the Night leaves 200,000c, not 0.
- **Negative regression:** an asset installed in an earlier year is still billed exactly once on day 1.

<a id="ec-f6"></a>
## EC-F6 (Low) - `report_grid_outage` schema omits `cause` and `extend` that the handler reads

- **Evidence:** `src/farmbench/tools/registry/operations.ts` reads `input['cause']` and `input['extend']`, but `src/farmbench/tools/input-schema-fallbacks.json` lists only `action`/`days` and neither key is in `COMMON_TOOL_ARG_KEYS`, so the closed provider schema (`additionalProperties: false`) cannot express them. Source-verified.
- **Fix:** add `cause` (string) and `extend` (boolean) to the per-tool argument table or declare them with `schemaWithExtraArgs('report_grid_outage', 'operations', ...)`.
- **Positive regression:** `{ days: 3, cause: 'storm', extend: true }` validates, extends the outage and keeps the prior cause.
- **Negative regression:** an unknown cause is echoed in `ignoredArgs` instead of being silently stored.

<a id="ec-f7"></a>
## EC-F7 (Low) - Automation next-step hints disagree: advisory notice has no `enablingTool`, and two notice-code mappings name the wrong tool

- **Evidence:** `src/farmbench/engine/automation.ts#runNightAutomations` appends `AUTOMATION_RULE_ADVISORY` without an `enablingTool`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `AUTOMATION_ASSET_WORN_OUT` to `buy_automation` (the alert itself says `service_automation`) and `AUTOMATION_EXECUTED` to `get_action_capacity` (the status reads are `get_automation_status`/`get_power_status`). Source-verified.
- **Fix:** set `enablingTool` on the advisory (`buy_automation` when no serviced asset, `set_automation` when ambiguous, `service_automation` when worn) and correct the two map entries.
- **Positive regression:** `noticeEnablingTool` on an advisory/worn-out notice resolves to a registered, correct tool.
- **Negative regression:** a success notice (`AUTOMATION_EGGS_COLLECTED`) still carries no spurious tool hint.

<a id="ec-f8"></a>
## EC-F8 (Low) - `get_automation_status` lacks the lastRun/ruleBound/maxAssets fields the observation desk publishes

- **Evidence:** `src/farmbench/tools/registry/operations.ts#get_automation_status` returns rules, profiles, assets, load, service, alerts and exchange, but not `lastRun`, `ruleBound` or `maxAssets`; `src/farmbench/engine/observe-views.ts#projectAutomationView` publishes all three from the same state. Source-verified.
- **Fix:** reuse `projectAutomationView` or add the three fields to the tool output.
- **Positive regression:** after one Night, the tool's asset row has the same `lastRun.applied/reason` as the observation desk.
- **Negative regression:** before any Night, `lastRun` is null and `ruleBound` false without inventing an execution.

<a id="ec-f9"></a>
## EC-F9 (Low) - The automatic collector bypasses the manual chore's laying-batch and withdrawal gates and caps on total head

- **Evidence:** `src/farmbench/engine/species-husbandry.ts` `collect_eggs` requires `layerProductionFactor(...).layingHead > 0` and `checkLivestockSaleAllowed` and caps at `layingHead × 0.08`; `src/farmbench/engine/automation-effects.ts#autoEggCollection` checks only `speciesId === 'layer' && head > 0` and caps at `head × 0.08`. Source-verified (the sale gate still blocks withdrawal eggs later, so this is parity, not a safety bypass).
- **Fix:** share the chore's predicate and cap (`layerProductionFactor`) in the automation branch and emit a note when no laying batch or a withdrawal hold applies.
- **Positive regression:** a rearing-only layer herd produces no AUTO-EGG lot.
- **Negative regression:** a healthy laying herd produces the same cap as the chore.

<a id="ec-f10"></a>
## EC-F10 (Low) - `automationLoadWithinBackup` is `powerAvailable`, so backup sufficiency reads true on the grid, and the 2 kW draw is never billed

- **Evidence:** `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` returns `powerAvailable(state)`, which is true whenever the grid is up even with zero generator capacity; `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` is only reported, never charged, and `#generatorNightFuelLitres` sizes burn from `generatorKw`, not the automation load. Source-verified.
- **Fix:** report `generatorKw × factor >= installedAutomationLoadKw(state)` as backup sufficiency (or rename the field `powerAvailable`), and either bill the grid draw or document that kW is a backup-sizing figure only.
- **Positive regression:** grid up, no generator, 2 kW load -> `powerAvailable: true`, `loadWithinBackup: false`.
- **Negative regression:** grid down, 20 kW generator with fuel -> both true and the outage night still burns the generator-sized litres once.

<a id="ec-f11"></a>
## EC-F11 (Low) - Automatic collection recognizes `livestock_sales` income at collection while the manual chore does not

- **Evidence:** `src/farmbench/engine/automation-effects.ts#autoEggCollection` posts `inventory` debit / `livestock_sales` credit; `src/farmbench/engine/species-husbandry.ts` `collect_eggs` creates the same valued lot with no ledger entry. `src/farmbench/engine/tax.ts` counts `livestock_sales` as ordinary income, so the auto path accelerates taxable income before a sale. Source-verified.
- **Fix:** use one recognition authority - post the same entry in the manual chore or defer the auto entry to the sale - and keep the lot valuation shared.
- **Positive regression:** the same eggs collected either way produce the same ledger income in the same tax year.
- **Negative regression:** a replayed Night does not post twice (the day-scoped lot id guard).

<a id="ec-f12"></a>
## EC-F12 (Low) - `set_automation` accepts a rule/asset pair that can never bind

- **Evidence:** `src/farmbench/tools/registry/operations.ts#set_automation` validates `assetId` existence and `ruleKind` (and the feeder link) but not the scope id against `asset.linkedId`; `src/farmbench/engine/automation-assets.ts#assetForRule` refuses `asset.linkedId !== targetId` at Night, so `herdId: H2` + collector linked to `H1` is stored and then records `no_execution_seam` forever. Related scope surprise: `executeAutomationAsset` passes `asset.linkedId` (not `rule.herdId`) into the effect, so a rule's `herdId` never narrows an unlinked asset's farm-wide collection. Source-verified.
- **Fix:** when both `assetId` and `herdId`/`fieldId` are supplied, apply the same predicate as `assetForRule` and return `VALIDATION_ERROR` on mismatch; either pass the rule scope into `executeAutomationAsset` or document that only `asset.linkedId` scopes the effect.
- **Positive regression:** `herdId: H2` + collector linked `H1` is rejected with `assetId`, `herdId`, `linkedId`.
- **Negative regression:** `H1`/`H1` and an unlinked asset with `H2` are both accepted, and the unlinked case collects farm-wide exactly as documented.

<a id="ec-f13"></a>
## EC-F13 (Low) - Purchase refusals for the record cap and insufficient cash name no enabling tool

- **Evidence:** in `src/farmbench/tools/registry/operations.ts#buy_automation`, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS` return profile numbers but no `enablingTool` or cap, while `sell_automation` and `borrow_operating_line` exist. Source-verified.
- **Fix:** add `maxAssets: MAX_AUTOMATION_ASSETS` and `enablingTool: 'sell_automation'` for the cap, `enablingTool: 'borrow_operating_line'` for cash.
- **Positive regression:** cap refusal names `sell_automation`; cash refusal names `borrow_operating_line`.
- **Negative regression:** `SCALE_NOT_MET` keeps its scale data and gains no misleading borrow hint.
