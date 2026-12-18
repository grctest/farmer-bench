# Findings and fixes - auto feeder (`auto_feeder`)

Ranked Critical / High / Medium / Low. Every finding is **open** in the current tree and **source-verified**; none was reproduced by a runtime probe. Each names the exact source authority and a paired positive/negative regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| AF-C1 | Critical | Open | `buy_automation` provider schema omits `linkedId`, so `auto_feeder` cannot be bought |
| AF-H1 | High | Open | `report_grid_outage` provider schema omits `days`, `cause` and `extend` |
| AF-M1 | Medium | Open | Labour saving credited for unbound or worn-out assets |
| AF-M2 | Medium | Open | Annual maintenance and pro-rated repair both charge the same 180,000¢ profile |
| AF-M3 | Medium | Open | Species-agnostic 2 kg/head draw with no need check or reserve cap |
| AF-M4 | Medium | Open | `set_automation` provider schema omits `assetId` |
| AF-M5 | Medium | Open | Automation load draws no grid-electricity cost |
| AF-L1 | Low | Open | Stale herd link idles silently |
| AF-L2 | Low | Open | Last-execution readouts miss rule-bound runs |
| AF-L3 | Low | Open | Notice enabling-tool hints are inconsistent |
| AF-L4 | Low | Open | Unknown herd id reports `SCALE_NOT_MET` |
| AF-L5 | Low | Open | Declared automation-tool arguments are silently ignored |
| AF-L6 | Low | Open | `get_power_status` always advertises `settle_power_export` |
| AF-L7 | Low | Open | Checked-in tests encode the pre-`linkedId` contract |
| AF-L8 | Low | Open | Annual maintenance and labour upkeep post without a cash gate or pre-alert |

## AF-C1 - `buy_automation` provider schema omits `linkedId`, so `auto_feeder` cannot be bought

**Severity:** Critical
**Status:** Open

**Claim.** The only provider-visible purchase tool for automation does not expose the one argument the engine requires to install an `auto_feeder`. A schema-conforming agent can never satisfy `buyAutomationAsset`'s feeder link requirement, so the core loop cannot start from the agent surface.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` lines 155-157: `kind === 'auto_feeder'` with an empty `linkedId` returns `{ ok: false, code: 'VALIDATION_ERROR' }`.
- `src/farmbench/tools/registry/operations.ts#buy_automation` lines 712-725: reads only `stringArgAny(input, 'linkedId')` and passes it to the engine; no other key is accepted as a link.
- Static schema read of `providerVisibleTools()`: `buy_automation` properties are `action, assetClass, assetId, assetKind, daysLate, monthsLate, offFarmHours, verb, dry_run` - no `linkedId`.
- Cause: `src/farmbench/tools/registry.ts#mutationToolArgKeys` (lines 392-413) keeps a fallback key only when its words appear in the tool name/action/description; the `buy_automation` description never says "linked". The per-tool fallback table (`input-schema-fallbacks.json`) and `COMMON_TOOL_ARG_KEYS` both do contain `linkedId`, so this is a projection loss, not an engine or dispatch loss. `validationSchemaFor('operations', true)` would accept `linkedId` if it were sent.

**Fix.** Give `buy_automation` an explicit hand-written schema via `schemaWithExtraArgs('buy_automation', 'operations', { assetKind: {...}, kind: {...}, linkedId: { type: 'string' } })` in `src/farmbench/tools/registry/operations.ts`, or add a `linkedId` entry to the tool's fallback surface that survives `mutationToolArgKeys` (for example a `BUY_AUTOMATION_HANDLER_ARG_KEYS` entry in `input-schema-fallbacks.ts`). Add a `REQUIRED_TOOL_ARGS.buy_automation = [['assetKind','kind']]` alternative and document in the description that `auto_feeder` requires `linkedId` naming one herd. A regression test should assert `providerVisibleTools()` contains `linkedId` for `buy_automation`.

**Regression scenarios.**
- Positive: with a 40-head herd and 2,500,000¢ cash, `buy_automation { assetKind: 'auto_feeder', linkedId: 'H-1' }` returns OK, mints `AUTO-ASSET-1` and posts one equipment/cash pair.
- Negative: `buy_automation { assetKind: 'auto_feeder' }` without `linkedId` returns VALIDATION_ERROR and posts nothing; the same call with `linkedId` naming a 10-head herd returns SCALE_NOT_MET and posts nothing.

## AF-H1 - `report_grid_outage` provider schema omits `days`, `cause` and `extend`

**Severity:** High
**Status:** Open

**Claim.** The agent-facing outage tool cannot supply the number of outage nights its handler requires, so it always returns VALIDATION_ERROR. This removes the only agent path to put the farm into an outage (for testing backup power) and the `extend` path to keep it going.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#report_grid_outage` lines 939-945: `const days = typeof input['days'] === 'number' ? input['days'] : Number.NaN;`, then `reportGridOutage(state, days, cause, extend)`; `reportGridOutage` rejects a non-safe-integer `days` (`power-system.ts` lines 268-274).
- Static schema read: `report_grid_outage` properties are `action, daysRemaining, head_count, hiveCount, nightMove, payForSandbags, verb, dry_run` - no `days`, `cause` or `extend`. `mutationToolArgKeys` dropped them because the description's words ("nights", "cause", "extend") do not literally include `days`.
- `get_power_status` exposes the resulting state, and the event system can take the grid down independently (`events.ts` line 1172), but the agent cannot report or extend an outage.

**Fix.** Give `report_grid_outage` an explicit schema via `schemaWithExtraArgs('report_grid_outage', 'operations', { days: { type: 'number', minimum: 1, maximum: 30 }, cause: { type: 'string' }, extend: { type: 'boolean' } })` in `src/farmbench/tools/registry/operations.ts`, and add `days` as a required argument.

**Regression scenarios.**
- Positive: `report_grid_outage { days: 3 }` sets `gridUp: false`, `outageDaysRemaining: 3` and returns OK; `report_grid_outage { days: 2, extend: true }` keeps the cause and the larger remaining count.
- Negative: `report_grid_outage { days: 0 }` or `{ days: 31 }` returns VALIDATION_ERROR and leaves the power state unchanged; with a live outage and no generator the auto feeder logs `power_unavailable` and does not wear.

## AF-M1 - Labour saving credited for unbound or worn-out assets

**Severity:** Medium
**Status:** Open

**Claim.** The published hours saving is credited to the schedulable capacity budget for every installed asset, regardless of whether the asset is bound to an enabled rule, powered, or worn out. An idle or dead asset therefore earns the same capacity benefit as a working one, while the nightly hands charge is still posted.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` lines 401-429 sums `hoursSavedPerDay` and `labourHoursStillRequiredPerDay` over all assets with no `conditionPct` or rule-binding filter.
- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` lines 537-544 subtracts `netHoursSavedPerDay` from the daily overhead reserve; the reserve is consumed by scheduler dispatch (`scheduler/index.ts` line 708) and reported by `get_action_capacity` (`registry/scheduler.ts` lines 214, 285).
- `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` lines 271-314 charges the still-required hours for every asset, including worn-out ones.
- The automation desk reports the same unfiltered `labour` figure (`observe-views.ts` line 2760).
- The checked-in `automation-fixes-rules` test asserts the saved hours for an unbound asset, so the fix must also correct that test's intent.

**Fix.** In `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState`, derive the eligible set from `boundAssetIdsForRules(state)` intersected with `conditionPct > 0` and `powerAvailable`-eligible assets (or add an explicit `executingOnly` option) so only assets that can execute earn hours; keep the nightly hands charge on the same eligible set. Update `chargeAutomationLabourNight` to use the same set so credit and charge cannot diverge.

**Regression scenarios.**
- Positive: an installed but unbound feeder reduces the overhead reserve by 0 h; after `set_automation` binds it and it is serviced, the reserve drops by the published net 1.0 h.
- Negative: a worn-out (`conditionPct: 0`) feeder contributes 0 h and posts no nightly hands charge; a bound, serviced feeder still contributes 1.0 h.

## AF-M2 - Annual maintenance and pro-rated repair both charge the same 180,000¢ profile

**Severity:** Medium
**Status:** Open

**Claim.** `annualMaintenanceCents` is charged once per year *and* used as the price basis for pro-rated repairs. Continuous nightly use therefore costs roughly 4.65× the published annual maintenance in upkeep alone, before labour upkeep. The profile is not an honest operating-cost authority for an agent planning the purchase.

**Evidence.**
- `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` lines 435-493 charges 180,000¢ per asset per crop year (day 1, stamped by `lastMaintenanceYearIndex`).
- `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` lines 499-549 charges `automationRepairCostCents(profile, condition)`.
- `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` lines 170-180: 1 wear point = 1,800¢; 100 points = 180,000¢.
- `src/farmbench/engine/automation-assets.ts#useAutomationAsset` lines 247-270 wears 1 point per executed Night, so 365 executed Nights cost 657,000¢ in repairs in one year. Plus 180,000¢ annual = 837,000¢ (4.65×), plus 328,500¢ hands = 1,165,500¢.
- The checked-in `automation-maintenance` test explicitly asserts the pro-rated repair and the single annual charge, so the double line is intended behaviour, but the published profile never states the aggregate.

**Fix.** Choose one upkeep authority and publish it: either drop the separate annual charge when repairs are already charged (or credit repairs against the annual fee), or publish a derived `expectedAnnualUpkeepCents` (maintenance + 365 × repair-per-point + hands) on `AutomationAssetProfile` and in `get_automation_status` so agents see the true cost. Keep `automationRepairCostCents` as the single repair price.

**Regression scenarios.**
- Positive: after a full year of executed Nights, total automation upkeep postings equal the published `expectedAnnualUpkeepCents` (or the annual fee is charged once and repairs are netted against it), with no unexplained second 180,000¢ line.
- Negative: servicing twice in one wear interval still charges only the condition actually restored, and the year-boundary charge still posts exactly once per asset.

## AF-M3 - Species-agnostic 2 kg/head draw with no need check or reserve cap

**Severity:** Medium
**Status:** Open

**Claim.** The feeder delivers a fixed 2 kg/head/Night to any herd species that meets the 40-head scale gate, with no reference to that species' daily feed requirement and no cap on the herd reserve. For small species this over-delivers by an order of magnitude and locks inventory value into an ever-growing reserve.

**Evidence.**
- `src/farmbench/engine/automation-effects.ts#AUTO_FEED_KG_PER_HEAD` line 66 = 2; `#autoFeed` line 122 `requiredKg = head * AUTO_FEED_KG_PER_HEAD`; lines 186-199 add it to `feedReserveKg` with no upper bound.
- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES.auto_feeder` lines 61-71 has no `targetSpeciesIds`.
- `src/farmbench/catalog/data/animals/animals.json` daily feed: layer 0.11, broiler 0.11, guardian dog 0.5, sheep 2, swine 2.5, feedlot 10, beef cow-calf 12, dairy 22 kg/head.
- `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` lines 393-441 consumes at `head × daily_feed / 4` per tick; a 60-layer flock needs 6.6 kg/day but receives 120 kg/Night.
- `HerdState.feedReserveKg` is validated finite and non-negative (`livestock.ts` lines 190-206) but has no cap.

**Fix.** In `src/farmbench/engine/automation-effects.ts#autoFeed`, cap the per-head draw at the linked herd's catalog `daily_feed_kg_per_head` (read through the species catalog used by the livestock tick), and skip or cap delivery when `feedReserveKg` already covers the herd's remaining daily need. Optionally add `targetSpeciesIds` to the profile if the feeder is meant for cattle only.

**Regression scenarios.**
- Positive: a 60-layer flock receives at most its daily 6.6 kg (not 120 kg) and the reserve does not grow beyond one day of need; a 40-head dairy herd still receives up to 2 kg/head.
- Negative: a herd with a full reserve receives no additional feed and the feeder does not wear; a herd with an empty reserve and adequate inventory still receives the bounded ration.

## AF-M4 - `set_automation` provider schema omits `assetId`

**Severity:** Medium
**Status:** Open

**Claim.** The handler validates an exact `assetId` binding and the Night advisory tells the agent to use it, but the provider-facing schema does not declare it, so the documented recovery from an ambiguous rule binding is unreachable.

**Evidence.**
- `src/farmbench/tools/registry/operations.ts#set_automation` line 495 reads `stringArgAny(input, 'assetId', 'asset_id')`, validates the asset exists, matches `ruleKind` and (for `auto_feeder`) matches the herd link (lines 495-517), and rejects a second enabled rule per asset (518-530).
- Static schema read: `set_automation` properties do not include `assetId` (they include `herd_id`, `rule_id`, `rule_type`, `triggerPct`, `amount`, `cancel`, `enabled`, ...).
- `src/farmbench/engine/automation.ts` lines 756-765 advises: "Call set_automation with assetId and a distinct ruleId to bind one." For an asset linked to a different herd, that advice also cannot succeed: `assetForRule` (automation-assets.ts lines 345-369) requires `asset.linkedId === targetId` when `assetId` is supplied.

**Fix.** Add `assetId` (and the `asset_id` alias if desired) to `set_automation`'s provider schema, for example with `schemaWithExtraArgs('set_automation', 'operations', { assetId: { type: 'string' } })` in `src/farmbench/tools/registry/operations.ts`. Reword the advisory in `automation.ts` to distinguish "ambiguous binding" (bind with `assetId`) from "asset linked to another herd" (change `herdId` or buy/link the right asset).

**Regression scenarios.**
- Positive: with two serviced feeders on two herds, `set_automation { ruleType: 'auto_feeder', herdId: 'H-2', assetId: 'AUTO-ASSET-2', ruleId: 'AUTO-2' }` stores the rule and the Night log reports `asset_executed:auto_feeder`.
- Negative: `assetId` of a worn or differently linked asset returns VALIDATION_ERROR and stores no rule; a second enabled rule on the same asset is rejected with `conflictingRuleId`.

## AF-M5 - Automation load draws no grid-electricity cost

**Severity:** Medium
**Status:** Open

**Claim.** The 3 kW automation load is a real availability constraint during outages but is never metered or charged when the grid is up. The published buy tariff exists only for energy-contract settlement, so the feeder's operating economics omit its energy line.

**Evidence.**
- `src/farmbench/engine/power-system.ts#advancePowerNight` lines 361-434 posts fuel cost only for generator-carried outage nights; there is no grid-kWh posting.
- `POWER_BUY_CENTS_PER_KWH = 8` (line 60) is consumed only by `diversified-enterprises.ts` energy contracts (lines 420, 962, 982), not by automation.
- `installedAutomationLoadKw` (lines 160-167) is used for gating and alerts, not pricing.
- 3 kW × 24 h × 365 = 26,280 kWh; at 8¢/kWh = 210,240¢/yr.

**Fix.** If automation energy is intended to be costed, add a Night grid-energy posting in `src/farmbench/engine/power-system.ts#advancePowerNight` (or a dedicated billing pass) using `installedAutomationKw × hours up × catalogPowerPrices().buyCentsPerKwh`, idempotent per day; otherwise document explicitly in `lat.md/scheduler.md` and the profile that automation power is an availability input only and carries no cost.

**Regression scenarios.**
- Positive: a grid-up Night with one 3 kW feeder posts exactly 3 kW × 24 h × 8¢ = 576¢ (or the documented per-phase share) once, and a replay posts nothing.
- Negative: during an outage the grid line is zero and only generator fuel is charged; with no power seam no energy posting appears and legacy hashes stay stable.

## AF-L1 - Stale herd link idles silently

**Severity:** Low
**Status:** Open

**Claim.** After the linked herd is sold or dies, the rule and asset remain; the feeder finds zero head, returns no notes, and logs a generic executed row with `applied: false`. No advisory tells the agent to re-link or cancel, and the asset still earns the labour credit.

**Evidence.** `src/farmbench/engine/automation-effects.ts#autoFeed` lines 119-121 return `{ state, notes: [] }` when `head <= 0`; `src/farmbench/engine/automation.ts` lines 794-802 log `asset_executed:auto_feeder:...`; `assetForRule` still resolves the asset because its `linkedId` matches the rule's now-stale `herdId`.

**Fix.** In `autoFeed`, when the linked id names no herd, return an `AUTOMATION_NO_HERD`-style note with `enablingTool: 'set_automation'` (or a new `AUTOMATION_LINK_MISSING` code); in `runNightAutomations`, report `herd_missing` for the execution reason.

**Regression scenarios.**
- Positive: selling the linked herd leaves a notice naming `set_automation`, and the feeder stops earning labour hours.
- Negative: a valid linked herd with zero head from a temporary event still returns quietly and does not wear.

## AF-L2 - Last-execution readouts miss rule-bound runs

**Severity:** Low
**Status:** Open

**Claim.** `get_automation_status` does not publish `lastAutomationNight`, and the desk view's per-asset `lastRun` looks only for `asset:<id>` execution rows. A feeder that ran through its rule is recorded under the rule id, so its asset row reports `lastRun: null`.

**Evidence.** `src/farmbench/engine/observe-views.ts#projectAutomationView` lines 2732-2734 match `item.ruleId === 'asset:' + asset.assetId`; `runNightAutomations` records rule executions as `ruleId: rule.id` (automation.ts lines 797-802). `get_automation_status` (operations.ts lines 884-928) has no last-night field, while `get_power_status` does (line 1028).

**Fix.** In `projectAutomationView`, resolve last execution by asset id from the execution's kind/asset mapping (or tag execution rows with `assetId`); add `lastNight: state.extendedSystems.lastAutomationNight` to `get_automation_status`.

**Regression scenarios.**
- Positive: a rule-bound feeder's asset row shows the Night's applied/reason after execution.
- Negative: an unbound asset still shows `lastRun: null`.

## AF-L3 - Notice enabling-tool hints are inconsistent

**Severity:** Low
**Status:** Open

**Claim.** The advisory and power notices carry no structured `enablingTool`, and the fallback map for a worn-out automation notice points at `buy_automation` instead of `service_automation`.

**Evidence.** `src/farmbench/engine/automation.ts` lines 757-765 and 775-781 call `appendAutomationNotice` without an enabling tool. `src/farmbench/engine/observe-alerts.ts` lines 4416-4417: `AUTOMATION_SERVICE_DUE: 'service_automation'` but `AUTOMATION_ASSET_WORN_OUT: 'buy_automation'`.

**Fix.** Pass `enablingTool` in both notices (`'buy_automation'` or `'set_automation'` for the advisory, `'refuel_generator'` for power), and change the worn-out map to `'service_automation'`.

**Regression scenarios.**
- Positive: every automation notice resolves to a registered tool through `noticeEnablingTool`, and a worn-out asset maps to `service_automation`.
- Negative: an unrelated notice code still maps through its own entry.

## AF-L4 - Unknown herd id reports `SCALE_NOT_MET`

**Severity:** Low
**Status:** Open

**Claim.** Buying a feeder with a `linkedId` that does not name a herd returns `SCALE_NOT_MET` with `currentScale: 0`, which tells the agent to grow a herd that does not exist instead of correcting the id.

**Evidence.** `src/farmbench/engine/automation-assets.ts#scaleForAsset` lines 116-138 filters by `onlyId` and returns 0 for an unknown id; `buyAutomationAsset` lines 170-172 then returns `SCALE_NOT_MET`.

**Fix.** In `buyAutomationAsset`, when `linkedId` is supplied and no `state.livestock` entry has that id, return `UNKNOWN_ID` (or a dedicated `UNKNOWN_HERD`) before the scale check.

**Regression scenarios.**
- Positive: `linkedId: 'H-missing'` returns UNKNOWN_ID with the id echoed and posts nothing.
- Negative: a real 39-head herd still returns SCALE_NOT_MET with `currentScale: 39`.

## AF-L5 - Declared automation-tool arguments are silently ignored

**Severity:** Low
**Status:** Open

**Claim.** Several arguments declared on the provider schemas are neither read nor echoed by their handlers, contrary to the ignored-argument policy. The most misleading is `assetId` on `buy_automation`, which looks like the feeder link but is discarded.

**Evidence.** `buy_automation` declares `assetId` (static schema read) while the handler reads only `linkedId` (operations.ts line 718). `get_automation_status` declares `assetId, days, fromDay, limit, toDay, yearIndex, zone_id` and its handler reads no args (lines 884-928). `report_grid_outage` declares `daysRemaining, head_count, hiveCount, nightMove, payForSandbags` and reads none (lines 939-945).

**Fix.** Either remove the unread keys from the generated surface or echo them in `ignoredArgs`, following `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` / `#ECHOED_SOURCE_ARG_KEYS`. Prefer removing `assetId` from `buy_automation` once `linkedId` is exposed.

**Regression scenarios.**
- Positive: passing a declared-but-unread key returns it in `ignoredArgs` (or is rejected as a validation error).
- Negative: passing `linkedId` (after AF-C1) is honoured and not echoed as ignored.

## AF-L6 - `get_power_status` always advertises `settle_power_export`

**Severity:** Low
**Status:** Open

**Claim.** The status tool's single `enablingTool` is `settle_power_export` even when the actionable problem is an outage, insufficient backup or low generator fuel.

**Evidence.** `src/farmbench/tools/registry/operations.ts#get_power_status` line 1030 returns `enablingTool: 'settle_power_export'` unconditionally, while the same payload can carry `available: false`, an outage and `lowReserveAlert.enablingTool: 'refuel_generator'`.

**Fix.** Derive the top-level enabling tool: `refuel_generator` when the generator is unusable or the reserve alert exists, `get_power_status`/`report_grid_outage` during an outage, `settle_power_export` only when exportable kWh exists.

**Regression scenarios.**
- Positive: during an outage with no fuel the returned enabling tool is `refuel_generator`.
- Negative: with a live grid and metered export the returned enabling tool remains `settle_power_export`.

## AF-L7 - Checked-in tests encode the pre-`linkedId` contract

**Severity:** Low
**Status:** Open

**Claim.** Several engine tests call `buyAutomationAsset(..., 'auto_feeder', undefined, ...)` and expect success, which current source refuses, and one asserts labour hours for an unbound asset. The suite therefore no longer guards the shipping contract and would not catch a regression in either direction.

**Evidence.** `tests/unit/engine/costed-automation.test.ts` lines 51-57, 97-103, 118-119, 160-161 expect `ok: true` with `linkedId === undefined`; `tests/unit/automation-fixes-rules.test.ts` lines 298-305 assert saved hours for an unbound asset. `src/farmbench/engine/automation-assets.ts` lines 155-157 refuse the former. No test run was performed in this audit.

**Fix.** Update the fixtures to pass a real herd id, add a negative case for the missing-link refusal, and align the labour test with the AF-M1 decision (bound versus unbound).

**Regression scenarios.**
- Positive: the updated suite passes with a linked purchase and a refused unlinked purchase.
- Negative: an unbound asset's expected saved hours are zero after the AF-M1 fix.

## AF-L8 - Annual maintenance and labour upkeep post without a cash gate or pre-alert

**Severity:** Low
**Status:** Open

**Claim.** Unlike `service_automation`, the year-boundary maintenance charge and the nightly hands charge post unconditionally, so they can drive cash negative with no refusal, accrual or advance alert.

**Evidence.** `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` lines 451-461 calls `postLedgerEntry` without a cash check; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` lines 279-291 does the same. `serviceAutomationAsset` gates on cash (automation-assets.ts lines 512-514).

**Fix.** Use `payOrAccrue` for both charges, or gate with a clear `INSUFFICIENT_FUNDS`-style notice plus an enabling tool (`borrow_operating_line`), and add an Evening deadline alert before day 1 of the next year.

**Regression scenarios.**
- Positive: with cash below the annual fee the charge accrues (or alerts) and cash does not silently go negative; paying later clears it.
- Negative: with sufficient cash the charge posts once and the year stamp prevents a replay.
