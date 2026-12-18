# Findings and fixes - auto scraper (auto_scraper)

Sixteen findings from a source-first audit: 2 High, 8 Medium, 6 Low. No Critical finding is verified open. Evidence classes: **source-verified** unless a row says otherwise; exported-schema rows are also backed by the committed reference artifacts under `docs/reference/tools/`.

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Summary

| ID | Rank | Area | One-line |
|---|---|---|---|
| AS-F01 | High | Schema | `set_automation` does not export `assetId`, the exact-binding recovery the engine itself recommends |
| AS-F02 | High | Schema | `report_grid_outage` does not export `days`; `cause`/`extend` are rejected at dispatch |
| AS-F03 | Medium | Schema | `buy_automation` does not export `linkedId` |
| AS-F04 | Medium | Recovery | A worn-out asset's Night advisory names `buy_automation`, which refuses as already installed |
| AS-F05 | Medium | Labour | Idle/worn/unbound assets still earn the 0.75 h/day capacity saving and pay the hands charge |
| AS-F06 | Medium | Binding | `set_automation` accepts a rule scope that contradicts the asset link |
| AS-F07 | Medium | Binding | A shared rule kind can silently rebind to a different asset kind |
| AS-F08 | Medium | Observability | Per-asset `lastRun` never shows a rule-driven execution; the status tool omits it |
| AS-F09 | Medium | Guard | `set_automation` has no rule-count guard; the 401st rule makes the invariant sweep throw |
| AS-F10 | Medium | NAV | Power-continuity write-down is not haircut-adjusted in the forced basis |
| AS-F11 | Low | Semantics | `loadWithinBackup` is literally `powerAvailable` |
| AS-F12 | Low | Docs/fallback | Worn-out fallback map and `lat.md/providers.md` still name `buy_automation` |
| AS-F13 | Low | Invariants | Automation asset ids, dates and linked references are unchecked |
| AS-F14 | Low | Economics | Annual maintenance charge depends on the purchase day |
| AS-F15 | Low | Recovery | Buy/service/sell refusals omit actionable enabling tools |
| AS-F16 | Low | Observability | Unbound assets have no `set_automation` hint |

---

## AS-F01 (High): set_automation does not export assetId

- **Evidence class:** source-verified; committed-artifact (`docs/reference/tools/operations.json`).
- **Where:** `src/farmbench/tools/registry/operations.ts#set_automation.invoke` reads `assetId`/`asset_id` (line 495) and validates the binding (496-531). `src/farmbench/tools/registry.ts#mutationToolArgKeys` (392-413) keeps only keys whose words appear in the tool description; the description (operations.ts 424) never says "asset", so `assetId` from `COMMON_TOOL_ARG_KEYS` is dropped. The reference schema confirms it is absent.
- **Why it matters:** `overnight_work_continuation` is shared by `auto_scraper`, `egg_collector` and `grain_dryer_controller`. When two serviced assets share the kind, `assetForRule` deliberately returns `undefined` and the Night notice tells the agent: "Call set_automation with assetId and a distinct ruleId to bind one" (`automation.ts` 756-765). A schema-conforming provider cannot emit `assetId`, so the documented recovery is unreachable from the public surface. Dispatch validation does accept `assetId` (it is in the fallback union), so a model that ignores the schema can still succeed.
- **Fix:** name the argument in the description, e.g. append "; pass assetId to bind one installed asset exactly (required when several assets share the rule kind)". Optionally add `'assetId'` to `TOOL_ARG_KEYS_BY_NAME.set_automation` in `input-schema-fallbacks.ts`. Regenerate `docs/reference/tools/operations.json`.
- **Positive regression:** with two serviced assets sharing `overnight_work_continuation`, the exported `set_automation` schema contains `assetId`; a rule created with `assetId: 'AUTO-ASSET-2'` executes exactly that asset (execution reason `asset_executed:*` for asset 2 and `no_enabled_rule` for asset 1).
- **Negative regression:** a rule carrying `assetId` of an asset whose profile `ruleKind` differs is refused `VALIDATION_ERROR` with `{assetId, kind, ruleKind}` and writes nothing.

## AS-F02 (High): report_grid_outage does not export days and cannot carry cause/extend

- **Evidence class:** source-verified; committed-artifact (`docs/reference/tools/operations-7.json`).
- **Where:** `src/farmbench/tools/registry/operations.ts#report_grid_outage.invoke` reads `days`, `cause` and `extend` (941-945) and has no hand-written `inputSchema` (930-972). `src/farmbench/tools/input-schema-fallbacks.json` records only `action` and `days` for this tool, and `mutationToolArgKeys` drops `days` because the description says "nights" and "number", not "days". Dispatch validation (`registry.ts#validationSchemaFor`) accepts `days` (it is in the fallback union) but rejects `cause` and `extend`, which are in no key table.
- **Why it matters:** the tool's only required argument is invisible to the model, so the advertised tool can never be called successfully through a schema-conforming provider; `cause` and `extend` are described in the tool text but refused at the boundary. Grid outages remain reachable through the events system (`events.ts` calls `reportStormGridOutage`/`reportGridOutage`), and a model that emits `days` out-of-schema can still use it, but the public surface is dishonest.
- **Fix:** give `report_grid_outage` a hand-written closed `inputSchema` declaring `days` (integer 1-`MAX_OUTAGE_DAYS`), `cause` (string) and `extend` (boolean), and add `cause`/`extend` to `ALL_TOOL_ARG_KEYS` (or `TOOL_ARG_KEYS_BY_NAME.report_grid_outage`) so dispatch validation agrees. Regenerate the reference artifact.
- **Positive regression:** exported schema contains `days`, `cause`, `extend`; `report_grid_outage{days:3,cause:'storm'}` persists `gridUp:false`, `outageDaysRemaining:3`, `cause:'storm'` and `get_power_status` reports it.
- **Negative regression:** `days:0` and `days:31` are refused `VALIDATION_ERROR` with no state change; a second report while down without `extend` is refused `PRECONDITION_FAILED` and leaves the remaining count unchanged.

## AS-F03 (Medium): buy_automation does not export linkedId

- **Evidence class:** source-verified; committed-artifact (`docs/reference/tools/operations-5.json`).
- **Where:** `operations.ts#buy_automation.invoke` reads `linkedId` (718) and passes it to `scaleForAsset` and `buyAutomationAsset` (720-725). The generated schema drops it because `linkedId` does not appear in the description; the artifact confirms only `assetKind`/`assetId`.
- **Why it matters:** a herd-linked scraper scopes its Night effect to one herd (`scopedHerds`, `automation-effects.ts` 90-99) and its scale gate to that herd's head (`scaleForAsset` with `onlyId`). Without the argument, the purchase is always farm-wide, and a rule's `herdId` cannot match a linked asset. Dispatch accepts `linkedId`, so only the advertised surface is limited.
- **Fix:** mention the link in the description ("linkedId scopes the asset and its scale gate to one herd or field") or add a hand-written schema with `linkedId`.
- **Positive regression:** the exported schema contains `linkedId`; buying with `linkedId:'H-001'` stores it, and Night effects touch only that herd.
- **Negative regression:** buying with `linkedId` naming a herd below the minimum scale is refused `SCALE_NOT_MET` even when total farm head exceeds 60.

## AS-F04 (Medium): worn-out advisory names buy_automation

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/automation.ts#runNightAutomations` lines 749-766. `matchingAssets` comes from `assetsForRuleKind`, which filters `conditionPct > 0` (automation-assets.ts 330-339). A worn-out asset therefore produces the "no serviced asset enables it. Buy and service the matching asset with buy_automation" message, even though `buy_automation` will refuse `ALREADY_INSTALLED` for the same kind. The asset loop then records `no_enabled_rule` for the worn asset (807-818), hiding the real cause.
- **Why it matters:** the primary recovery instruction is wrong and leads the agent to a refusal. The condition alert elsewhere correctly names `service_automation` (automation-assets.ts 766-793), so two surfaces disagree.
- **Fix:** in the advisory branch, inspect installed assets of the kind regardless of condition; if any is worn out, name `service_automation` (and set `enablingTool` on the notice). In the asset loop, report `reason: 'asset_worn_out'` (with `enablingTool: 'service_automation'`) when `conditionPct <= 0` instead of `no_enabled_rule`.
- **Positive regression:** a worn-out bound scraper produces an advisory naming `service_automation`; after `service_automation` the next Night executes it.
- **Negative regression:** with no asset at all the advisory still names `buy_automation`.

## AS-F05 (Medium): idle assets still earn the labour capacity saving

- **Evidence class:** source-verified.
- **Where:** `automation-assets.ts#automationLabourHoursForState` (401-429) reduces over every installed asset with no condition, rule-binding or power filter. Its `netHoursSavedPerDay` lowers the overhead reserve in `scheduler/capacity.ts#overheadReserveHoursForState` (533-544). `automation.ts#chargeAutomationLabourNight` (271-314) also charges the still-required hands every Night from the same unfiltered set.
- **Why it matters:** a worn-out scraper contributes 0 kW load (`installedAutomationLoadKw` filters condition) yet still returns 0.75 net saved hours. An asset that never executes - unbound, unpowered or at 0% - keeps granting capacity and paying the hands charge. That is hidden state: the execution log says `no_enabled_rule` while capacity acts as if it ran.
- **Fix:** derive labour from serviced assets (condition > 0), and preferably only those bound by an enabled rule. If installed-only is intentional, document it and stop charging the still-required hands when the asset cannot execute.
- **Positive regression:** a worn-out or unbound scraper yields `netHoursSavedPerDay: 0`, the reserve is unchanged and no labour upkeep posts; a serviced bound one yields 0.75 and posts 450c.
- **Negative regression:** the annual maintenance charge is unaffected by this filter and still posts once per asset-year.

## AS-F06 (Medium): set_automation accepts a herd/asset scope mismatch

- **Evidence class:** source-verified.
- **Where:** `operations.ts#set_automation` validates that a herd id exists (482-487) and that a named asset exists with the right rule kind (496-510), but never compares `herdId`/`fieldId` with `asset.linkedId`. `assetForRule` (automation-assets.ts 345-369) later refuses an asset linked to a different target.
- **Why it matters:** the rule is stored with a confident `OK`, then every Night reports `no_execution_seam` with a message pointing at `assetId` (which is not exported - AS-F01). The agent's only clue is a silent refusal.
- **Fix:** when `assetId` and `herdId` are both supplied and `asset.linkedId` is defined and differs, return `VALIDATION_ERROR` with `{assetId, herdId, linkedId}` before writing. Optionally warn when a `herdId` is supplied for an asset with no link.
- **Positive regression:** matching `assetId`/`herdId` is accepted and executes.
- **Negative regression:** mismatched pair is refused and the previous rule (if any) is unchanged.

## AS-F07 (Medium): shared rule kind can silently rebind to another asset

- **Evidence class:** source-verified.
- **Where:** `automation-assets.ts#assetForRule` (345-369) falls back to the single serviced candidate of the rule kind when no `assetId` or exact link is given. `automation.ts#runNightAutomations` (743-802) executes it.
- **Why it matters:** an unbound `overnight_work_continuation` rule created for a scraper will execute an egg collector or grain dryer instead once the scraper wears out (or if the scraper was never serviced and another same-kind asset is). The rule has no persisted memory of its intended asset, and no advisory fires because a candidate was found. The agent sees `ruleBound: true` on the wrong asset.
- **Fix:** persist the resolved `assetId` on the rule the first time it binds, or refuse to execute a shared-kind rule without an explicit `assetId` (returning an advisory that lists the candidate kinds). A softer alternative is to restrict the single-candidate fallback to candidates whose linked scope matches the rule.
- **Positive regression:** after the scraper wears out, the rule does not execute the egg collector; the advisory lists both kinds and names `set_automation` (with `assetId` exported per AS-F01).
- **Negative regression:** a rule with an explicit `assetId` still executes exactly that asset.

## AS-F08 (Medium): per-asset lastRun never shows a rule-driven execution

- **Evidence class:** source-verified.
- **Where:** `observe-views.ts#projectAutomationView` matches `executions.find(item => item.ruleId === 'asset:' + assetId)` (2751-2754). The non-irrigation rule path pushes `ruleId: rule.id` (`automation.ts` 797-802); the `asset:` form is only produced by the asset loop (812-844), which skips assets already executed. `get_automation_status` publishes no last-execution field at all (`operations.ts` 891-925).
- **Why it matters:** after a successful scraper Night the desk shows `lastRun: null`, and the status tool shows nothing; only `get_power_status.lastNightExecutions` carries the truth. The agent cannot confirm per asset that its automation ran.
- **Fix:** add an optional `assetId` to `AutomationExecution` (validate it), populate it in both loops, and have the desk match on it. Include the bounded `lastAutomationNight` in `get_automation_status` like `get_power_status` does.
- **Positive regression:** after a scraper Night, the asset row shows `lastRun.applied: true` and `get_automation_status` reports the execution.
- **Negative regression:** an unbound asset's `lastRun` stays null and its reason stays `no_enabled_rule`.

## AS-F09 (Medium): set_automation has no rule-count guard

- **Evidence class:** source-verified.
- **Where:** `operations.ts#set_automation` (417-556) appends without a length check. `invariants-advanced-systems.ts#assertAutomation` (164-208) enforces `MAX_ADVANCED_SYSTEM_ENTRIES` = 400 (line 36). The invariant runs at every Night close (`tick.ts` 109-118).
- **Why it matters:** the 401st distinct rule is committed successfully, then the next tick throws a `TypeError` from the invariant hub. In a benchmark that surfaces as a harness/attempt failure rather than a clean tool refusal - a guard path that does not fail safely.
- **Fix:** publish `MAX_AUTOMATION_RULES` (e.g. 400) and refuse an append with `RECORD_CAP_EXCEEDED` and the current count before writing; mirror it in the invariant.
- **Positive regression:** at 400 rules another append returns `RECORD_CAP_EXCEEDED` and state is unchanged.
- **Negative regression:** updating or cancelling an existing rule at the cap still works.

## AS-F10 (Medium): power continuity write-down is not haircut-adjusted in the forced basis

- **Evidence class:** source-verified.
- **Where:** `scoring.ts#environmentalQualityBreakdown` computes `powerContinuityCents = -round(automationCapitalCents(state) * (1 - availability))` (680-687) inside `environmentalQuality`. `assembleNav` applies the automation haircut 0.6 to the automation bucket but `environmentalQuality` has forced haircut 0 (`scoring.ts` 1073), while the positive-quality formula only re-scales the *positive* side (914-942). The structure-condition write-down is explicitly re-scaled by the structures haircut (925-935) for the same reason.
- **Why it matters:** with the opt-in power-availability bucket enabled and availability a, the forced basis prices the automation contribution as `0.6C - (1-a)C = C(a-0.4)`, negative for a < 0.4. A write-down computed on the holding mark is charged in full against an already-haircut asset, so a forced liquidation can value the same hardware below zero. The holding basis is fine (`C - (1-a)C = aC`).
- **Fix:** when assembling the forced basis, scale the power-continuity write-down by the automation haircut (or fold it into the automation bucket before the haircut applies). Add the same kind of explicit basis test used for structure condition.
- **Positive regression:** at availability 0.5 the forced automation + power overlay is `0.6C - 0.5·0.5C ≥ 0` (or exactly `0.5C` if folded into the bucket).
- **Negative regression:** at availability 1 the overlay is 0 in both bases, and an unavailable-but-enabled bucket still writes down the holding basis by `(1-a)C`.

## AS-F11 (Low): loadWithinBackup is really powerAvailable

- **Evidence class:** source-verified.
- **Where:** `automation-assets.ts#automationLoadWithinBackup` (284-286) returns `powerAvailable(state)`. `get_automation_status` publishes it beside `backupCapacityKw` (`operations.ts` 913-915).
- **Why it matters:** on a live grid it is `true` with zero backup capacity, so an agent can read "within backup" when no backup exists. It is not a settlement input; it is a misleading label.
- **Fix:** report `gridUp || (generatorUsable && generatorKw >= loadKw)`, or rename the field to `powerAvailableNow` and add a separate `backupHeadroomKw = generatorKw - loadKw` when the grid is down.
- **Positive regression:** grid down, generator absent -> false; generator 20 kW -> true; grid up -> true.
- **Negative regression:** the Night power gate keeps using `powerAvailable` unchanged.

## AS-F12 (Low): worn-out fallback map and doc still name buy_automation

- **Evidence class:** source-verified (map); design-doc claim.
- **Where:** `observe-alerts.ts#NOTICE_TOOL_BY_CODE` line 4417 maps `AUTOMATION_ASSET_WORN_OUT` to `buy_automation`; `lat.md/providers.md` line 98 documents that mapping. The alert object itself carries `service_automation` (`automation-assets.ts` 773-792) and `noticeEnablingTool` prefers it.
- **Why it matters:** today the fallback is not reached for these alerts, but any future code-only notice would send the agent to the purchase tool, which refuses as already installed.
- **Fix:** change the map value to `service_automation` and update `lat.md/providers.md` (documentation change deferred until after the audit).
- **Positive regression:** `noticeEnablingTool('AUTOMATION_ASSET_WORN_OUT')` returns `service_automation`.
- **Negative regression:** an unknown code still returns `undefined`.

## AS-F13 (Low): automation asset invariants omit id, dates and linked references

- **Evidence class:** source-verified.
- **Where:** `invariants-extra.ts#assertLeverageState` (351-366) checks the cap, kind and condition bounds only. `automation-assets.ts#useAutomationAsset` (247-270) subtracts one point whenever `conditionPct > 0`, with no floor.
- **Why it matters:** a duplicated `AUTO-ASSET-<n>` id, a future/zero installed day, a fractional condition or a `linkedId` that names no herd passes validation; `findIndex`/`find` then act on the first match and the second asset becomes unserviceable and unsellable. Because the invariant accepts any finite condition in 0..100, a persisted `0 < conditionPct < 1` is valid and one Night of work drives it negative, failing the next sweep as a harness error.
- **Fix:** add unique non-empty ids, safe-integer `installedYearIndex >= 0`, `installedDay` 1..365, optional `lastMaintenanceYearIndex` bounds, linkedId resolution against herds/fields, and either require an integer condition or clamp the wear at zero in `useAutomationAsset`.
- **Positive regression:** a state with two assets sharing an id throws a named `TypeError`.
- **Negative regression:** a valid two-asset state passes and both assets service independently.

## AS-F14 (Low): annual maintenance charge depends on purchase day

- **Evidence class:** source-verified.
- **Where:** `automation-assets.ts#chargeAutomationAnnualMaintenance` (435-493) charges only when `clock.day === 1` and the asset lacks the year stamp. A day-1 purchase is charged at that Night; a day-2 purchase is not charged until day 1 of the next year, which is outside a 365-day attempt.
- **Why it matters:** identical assets bought one day apart differ by 240,000c in first-year cost. It is a one-year deferral, not a permanent exemption, but it is an unintended timing arbitrage.
- **Fix:** stamp `lastMaintenanceYearIndex` at purchase, or charge on the purchase anniversary, or pro-rate the first year.
- **Positive regression:** a day-2 purchase posts no maintenance in the same crop year and posts on its anniversary.
- **Negative regression:** an asset present on day 1 still posts exactly once and a replay of the day-1 Night does not double-post.

## AS-F15 (Low): refusals omit actionable enabling tools

- **Evidence class:** source-verified.
- **Where:** `buyAutomationAsset` returns `INSUFFICIENT_FUNDS` and the tool data carries no `enablingTool` (`operations.ts` 741-761); `serviceAutomationAsset` returns `INSUFFICIENT_FUNDS` with only `{assetId}` (854); `sellAutomationAsset` returns `PRECONDITION_FAILED` at zero condition with only `{assetId, reason}` (804-813).
- **Why it matters:** the recovery paths (`borrow_operating_line`, `service_automation`) are not named, unlike sibling tools that publish `enablingTool` on refusals.
- **Fix:** add `enablingTool: 'borrow_operating_line'` to cash refusals and `enablingTool: 'service_automation'` to the zero-condition sale refusal (with the service quote).
- **Positive regression:** the zero-condition refusal names `service_automation`; after servicing, the sale succeeds.
- **Negative regression:** an unknown asset id still returns `UNKNOWN_ID` without inventing a recovery.

## AS-F16 (Low): unbound assets have no set_automation hint

- **Evidence class:** source-verified.
- **Where:** `projectAutomationView` (2729-2755) sets `enablingTool` from the service observation only, which is null for a healthy asset; `ruleBound` is published as a bare boolean. `get_automation_status` does the same (`operations.ts` 899-905).
- **Why it matters:** an unbound but healthy asset silently does nothing; the agent must infer from `ruleBound: false` that the next tool is `set_automation`.
- **Fix:** when `ruleBound` is false and the asset is serviced, publish `enablingTool: 'set_automation'` and a short reason; add a matching alert or desk hint.
- **Positive regression:** an unbound scraper shows `enablingTool: set_automation`; after binding it executes and the hint clears.
- **Negative regression:** a bound asset does not advertise `set_automation`, and a worn asset still advertises `service_automation`.

---

Back to the [pack index](README.md).
