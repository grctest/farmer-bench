# Findings and fixes — `auto_scraper`

Re-derived from current source on 2026-12-28. All evidence is
`source-verified`; no fixed-seed dispatcher probe was run.

## Summary

| Id | Severity | Finding |
|---|---|---|
| AS-M1 | High | Unbound or worn-out asset still grants the net `hoursSavedPerDay` labour credit while charging its required hands |
| AS-M2 | High | Wear-cycle service re-bills the annual-maintenance fee ≈3.65×/yr on top of the annual charge; 240,000¢/yr profile materially understated |
| AS-M3 | Medium | Shared `overnight_work_continuation` default rule id can silently overwrite a dryer/collector rule |
| AS-L1 | Low | Repair cost is debited to the capital `equipment` account; ledger equipment keeps a residual balance after resale |
| AS-L2 | Low | `get_automation_status` omits last-execution and per-rule advisory state; `AUTOMATION_RULE_ADVISORY` has no structured enabling tool |
| AS-L3 | Low | `POWER_UNAVAILABLE` hints `refuel_generator` with no generator; `get_power_status` top-level `enablingTool` is `settle_power_export` |
| AS-L4 | Low | `assertLeverageState` does not check automation asset id uniqueness or `linkedId` resolution |
| AS-L5 | Low | `lat.md/providers.md` documents `AUTOMATION_ASSET_WORN_OUT` → `buy_automation`; code maps it to `service_automation` |

Stale findings re-checked and not open: the resale gap (A-F3) is closed by the
live `sellAutomationAsset`/`sell_automation`; the worn-out alert defect (A-F2)
is closed in `automationAssetConditionAlerts` and `NOTICE_TOOL_BY_CODE`; the
empty/partial provider-schema defect (A-F1) is closed by the generated closed
schemas plus `AUTOMATION_HANDLER_ARG_KEYS`; and `autoScraping` moves the scraped
share through `removeManureFromPool` with a balanced storage mass ledger.

---

## AS-M1 (High) — unbound/worn labour credit

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` sums
`hoursSavedPerDay` (1.0) and `labourHoursStillRequiredPerDay` (0.25) over
**every** asset in `extendedSystems.automationAssets`. It never checks
`conditionPct > 0` and never consults `boundAssetIdsForRules(state)`.
`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`
subtracts `netHoursSavedPerDay` (0.75 h/day) from the daily overhead reserve,
so the schedulable phase budget rises by 0.75 h/day per installed scraper even
if the rule is missing, ambiguous, disabled or the asset is worn out.
`src/farmbench/engine/automation.ts#chargeAutomationLabourNight` likewise
charges the still-required 0.25 h/day (450¢/night) for those same idle assets.

Consequences: buying an unbound `auto_scraper` on day 1 immediately grants
+0.75 h/day of schedulable capacity for the year; letting it wear to 0% keeps
the credit while delivering no scraping. This is economically exploitable and
misreports available capacity.

**Fix.**
Add a shared predicate, e.g. `activeAutomationAssetsForState(state)` in
`automation-assets.ts`, that returns installed assets with `conditionPct > 0`
**and** an enabled rule bound via `assetForRule` (reuse
`boundAssetIdsForRules`). Have `automationLabourHoursForState` and
`chargeAutomationLabourNight` iterate that predicate. Keep an installed-asset
readout for status/UI separately if needed.

**Regression scenarios.**
- Positive: an `auto_scraper` installed, bound to an enabled rule and at 80%
  condition returns `netHoursSavedPerDay === 0.75` and reduces the overhead
  reserve by 0.75 h/day; a worn-out (0%) asset returns 0 active hours and no
  credit.
- Negative: an installed, unbound `auto_scraper` at 100% condition contributes
  0 active hours to `overheadReserveHoursForState`, and a disabled rule does
  not earn the credit.

---

## AS-M2 (High) — wear-cycle service re-billing

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#useAutomationAsset` subtracts one
condition point per executed Night. `automation-profiles.ts#automationRepairCostCents`
prices a restore to 100 as
`round(annualMaintenanceCents × (100 − condition) / 100)`. At one point per
Night, a scraper that works every Night loses 100 points in 100 Nights and pays
~240,000¢ to restore; a 365-Night year costs ≈876,000¢ in repairs **in addition
to** the 240,000¢/yr `chargeAutomationAnnualMaintenance` charge — ≈1,116,000¢/yr
total, about 4.65× the published annual service figure. The profile field is
called "annual maintenance" yet acts as a per-cycle full-restoration fee.

**Fix.**
Choose one billing model in `automation-profiles.ts` / `automation-assets.ts`:
(a) keep the annual maintenance charge and decrement condition by
`100 / 365 ≈ 0.274` points per Night so a year's wear costs one annual fee; or
(b) remove the separate annual `chargeAutomationAnnualMaintenance` charge and
make wear-repair the single upkeep authority. Document the chosen
condition-per-night constant next to `AUTOMATION_ASSET_PROFILES`. If the fee is
retained as per-cycle, rename the profile field (`repairCentsPerFullCycle`) to
match and restate the audit's 240,000¢/yr figure.

**Regression scenarios.**
- Positive: an `auto_scraper` running 365 Nights incurs at most one year's
  published service cost (plus or minus rounding) and remains serviceable.
- Negative: running zero Nights incurs only the annual charge (if retained) and
  no condition wear; the total 365-night repair cost never exceeds the
  documented annual service budget.

---

## AS-M3 (Medium) — shared default rule id can overwrite another rule

**Evidence (source-verified).**
`src/farmbench/tools/registry/operations.ts` `set_automation` derives
`id = explicitId || \`AUTO-${kind}\`` (line ~477). `overnight_work_continuation`
is the profile `ruleKind` for `auto_scraper`, `grain_dryer_controller` and
`egg_collector`. If a grain-dryer or egg-collector rule with the default id
already exists, a later `set_automation` call for `auto_scraper` with the same
`kind` and no explicit `ruleId` finds `existing >= 0` and replaces that rule in
place (`rules[existing] = rule`) instead of refusing or creating a second rule.
The hidden state loss is silent.

**Fix.**
Do not key a new rule on the shared kind alone. Either require an explicit
`ruleId` when `id` already exists for a different asset/scope, or derive a
kind-and-asset default and return `VALIDATION_ERROR` (with the existing rule
id) when a conflicting default is reused. Add a regression on the
overwrite path.

**Regression scenarios.**
- Positive: with an existing `AUTO-overnight_work_continuation` dryer rule,
  setting an unbound scraper rule returns a refusal naming the conflicting rule
  and does not overwrite it.
- Negative: an explicit distinct `ruleId` binds the scraper alongside the
  dryer rule and both persist.

---

## AS-L1 (Low) — repair and resale ledger drift

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` debits
`equipment` (an asset account). `sellAutomationAsset` credits only
`round(capital × condition / 100)` to `equipment`. `computeNav` values
automation from `automationCapitalCents` (state), not the ledger, so NAV is
correct, but `balanceSheetCents` sums the ledger and keeps the residual
purchase/repair basis as an equipment asset after the asset is sold.

**Fix.**
Debit a repair expense account (e.g. `repairs`) for `serviceAutomationAsset`,
and post a disposal loss or reduce a dedicated `automation` asset account for
the gap between original basis and sale proceeds. Alternatively add a dedicated
`automation_assets` ledger account used for purchase/service/sale and have
`balanceSheetCents` reconcile to `automationCapitalCents`.

**Regression scenarios.**
- Positive: after purchase + one repair + sale at 50% condition,
  `buildBalanceSheetReport` shows no phantom equipment residual for the removed
  automation asset.
- Negative: repair at 40% condition debits the expense account, not `equipment`,
  and the reconciled NAV is unchanged.

---

## AS-L2 (Low) — status tool lacks last execution / advisory state

**Evidence (source-verified).**
`get_automation_status` (`operations.ts`) publishes rules and assets but not
`extendedSystems.lastAutomationNight` or a per-rule `bound`/`advisory` flag;
last execution is only in `get_power_status.lastNightExecutions` and the full
observation. `AUTOMATION_RULE_ADVISORY` is absent from `NOTICE_TOOL_BY_CODE` in
`observe-alerts.ts` and is appended without an `enablingTool`, so its notice has
no structured hint (the text mentions the tools).

**Fix.**
Include `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and a
derived `advisoryRuleIds`/`boundAssetIds` in `get_automation_status` data (from
`boundAssetIdsForRules`), and add
`AUTOMATION_RULE_ADVISORY: 'set_automation'` to `NOTICE_TOOL_BY_CODE` (or a
per-message enabling tool on the notice).

**Regression scenarios.**
- Positive: after a Night where the rule had no asset, `get_automation_status`
  reports the advisory execution and names `set_automation` as the next tool.
- Negative: a bound, powered rule reports `boundAssetIds` containing the asset
  and no advisory flag.

---

## AS-L3 (Low) — power recovery hint mismatch

**Evidence (source-verified).**
`runNightAutomations`'s `POWER_UNAVAILABLE` notice sets
`enablingTool: 'refuel_generator'` unconditionally; with `generatorKw === 0`
the correct path is `buy_automation` (generator asset). `get_power_status`
publishes `enablingTool: 'settle_power_export'` at top level regardless of
outage state.

**Fix.**
Derive the recovery tool from the power seam: if `generatorKw <= 0` or
`autoTransfer === false`, use `buy_automation`; else if fuel is low/exhausted,
`refuel_generator`; else `report_grid_outage`/`get_power_status`. Give
`get_power_status` a conditional recovery field instead of a fixed export hint.

**Regression scenarios.**
- Positive: grid down with no generator → `POWER_UNAVAILABLE` enabling tool is
  `buy_automation`; grid down with a fuelled generator → `refuel_generator` or
  the outage report tool.
- Negative: a healthy grid-up farm reports no outage recovery hint.

---

## AS-L4 (Low) — invariant coverage

**Evidence (source-verified).**
`assertLeverageState` in `src/farmbench/engine/state/invariants-extra.ts`
checks the asset cap, kind, condition, install dates and maintenance stamp, but
not that automation asset ids are unique or that a supplied `linkedId`
resolves to a live herd. `useAutomationAsset`/`serviceAutomationAsset` use
`findIndex`, so duplicate ids would silently target the first record.

**Fix.**
Track `seenIds` and throw on duplicates; when `linkedId !== undefined`, assert
`state.livestock.some(h => h.id === linkedId)` (for head-based assets).

**Regression scenarios.**
- Positive: a state with two `AUTO-ASSET-1` entries or a dangling `linkedId`
  fails `assertStateInvariants`.
- Negative: a valid scraper with `linkedId undefined` or a live herd id passes.

---

## AS-L5 (Low) — stale documentation for the worn-out alert

**Evidence (source-verified).**
`lat.md/providers.md` line 100 states that `NOTICE_TOOL_BY_CODE` sends
`AUTOMATION_ASSET_WORN_OUT` to `buy_automation`. The live map
(`src/farmbench/engine/observe-alerts.ts:5577`) sends it to
`service_automation`, matching the resolved A-F2 behaviour.

**Fix.**
Update the `lat.md/providers.md` sentence to name `service_automation` for
both `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT`.

**Regression scenarios.**
- Positive: the documentation snippet matches the `NOTICE_TOOL_BY_CODE` map
  entry for both codes.
- Negative: a doc-parity check comparing `lat.md` notice mappings to the map
  fails if the two disagree.

---

## Implementation status

Verified on 2026-12-30 after implementing the remaining defects and adding
`auto_scraper`-specific regression tests. The original audit evidence above is
kept intact.

| Id | Severity | Status | Files and symbols | Test / probe evidence |
|---|---|---|---|---|
| AS-M1 | High | Implemented and verified | `src/farmbench/engine/automation-assets.ts#activeAutomationAssetsForState`, `#automationLabourHoursForState`; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`; `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-M1`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-M1`) — pass |
| AS-M2 | High | Implemented and verified | `src/farmbench/engine/automation-assets.ts#AUTOMATION_CONDITION_WEAR_PER_NIGHT`, `#useAutomationAsset`; `src/farmbench/engine/automation-profiles.ts#automationRepairCostCents` | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-M2`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-M2`) — pass; 365 Nights wear one full repair cycle = one annualMaintenanceCents |
| AS-M3 | Medium | Implemented and verified | `src/farmbench/tools/registry/operations.ts` `set_automation` handler (default rule-id conflict refusal returning `VALIDATION_ERROR` with `conflictingRuleId` and `enablingTool: set_automation`; explicit `ruleId` remains the distinct-rule path) | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-M3`) — conflict refused, existing dryer rule unchanged, explicit distinct rule binds both |
| AS-L1 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (debits `repairs`); `#sellAutomationAsset` (retires full `equipment` basis and books `equipment_disposal_loss`) | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-L1`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-L1`) — pass |
| AS-L2 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts` `get_automation_status` (`lastNight`, `advisoryRuleIds`, `boundAssetIds`, per-rule `boundAssetId`/`advisory`); `src/farmbench/engine/automation.ts` advisory notice enabling tool; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`AUTOMATION_RULE_ADVISORY: 'set_automation'`) | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-L2`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-L2`) — pass |
| AS-L3 | Low | Implemented and verified | `src/farmbench/engine/power-system.ts#powerRecoveryToolForState`; `src/farmbench/engine/automation.ts` `POWER_UNAVAILABLE`; `src/farmbench/tools/registry/operations.ts` `get_power_status` (`recoveryTool`/conditional `enablingTool`) | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-L3`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-L3`) — pass; no generator → `buy_automation`, dry reserve → `refuel_generator` |
| AS-L4 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (unique ids and live-target `linkedId` resolution for head-based automation assets) | `tests/unit/engine/auto-scraper-readiness.test.ts` (`AS-L4`), `tests/unit/engine/auto-feeder-readiness.test.ts` (`AF-L5`) — pass |
| AS-L5 | Low | Implemented and verified | `lat.md/providers.md` (`NOTICE_TOOL_BY_CODE` sentence now names `service_automation` for both `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT`, plus `AUTOMATION_RULE_ADVISORY → set_automation`) | Source check `observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `bunx lat check` reported no `providers.md` error (the 260 repo-wide pre-existing latent link errors are unaffected) |

### Intentional behavior changes

- `set_automation` with no explicit `ruleId` now refuses to overwrite an
  existing default-id rule whose kind/scope/asset binding differs. Callers must
  pass an explicit distinct `ruleId`; an identical repeat of the same rule
  remains idempotent.
- `assertLeverageState` now rejects a head-based automation asset whose
  `linkedId` does not resolve to a live herd (previously only `auto_feeder` was
  checked).
