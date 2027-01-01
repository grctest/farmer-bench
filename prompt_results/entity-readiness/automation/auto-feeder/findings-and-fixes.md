# Findings and fixes — `auto_feeder`

Re-derived from current source on 2026-12-28. All evidence is
`source-verified`; no fixed-seed dispatcher probe was run.

## Summary

| Id | Severity | Finding |
|---|---|---|
| AF-M1 | High | Unbound or worn-out automation asset still grants the net `hoursSavedPerDay` labour credit while charging its required hands |
| AF-M2 | High | Wear-cycle service re-bills the annual-maintenance fee ~3.65×/yr on top of the annual charge; 180,000¢/yr profile materially understated |
| AF-L1 | Low | Repair cost is debited to the capital `equipment` account; ledger equipment keeps a residual balance after resale |
| AF-L2 | Low | `get_automation_status` omits last-execution and per-rule bound/advisory state; `AUTOMATION_RULE_ADVISORY` has no structured enabling tool |
| AF-L3 | Low | `POWER_UNAVAILABLE` hints `refuel_generator` with no generator; `get_power_status` top-level `enablingTool` is `settle_power_export` |
| AF-L4 | Low | `buy_automation` for `auto_feeder` without `linkedId` returns a generic `VALIDATION_ERROR` |
| AF-L5 | Low | `assertLeverageState` does not check automation asset id uniqueness or `linkedId` resolution |

Stale findings re-checked and not open: the resale gap (A-F3) is closed by the
live `sellAutomationAsset`/`sell_automation`; the "condition never decays"
finding is closed by `useAutomationAsset` in the Night loop; AF-03/AF-04 are
not reproducible (`applied` derives from `didWork` which excludes no-op codes,
and an unlinked feeder emits `AUTOMATION_NO_HERD`).

---

## Implementation status

Post-remediation on 2026-12-30. Every finding below is **Implemented and
verified**.

| Id | Severity | Status | Files / symbols changed | Test evidence |
|---|---|---|---|---|
| AF-M1 | High | Implemented and verified | `src/farmbench/engine/automation-assets.ts#activeAutomationAssetsForState`, `#automationLabourHoursForState`; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` (reads the same predicate) | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-M1 active automation labour credit" (3 tests) |
| AF-M2 | High | Implemented and verified | `src/farmbench/engine/automation-assets.ts#AUTOMATION_CONDITION_WEAR_PER_NIGHT`, `#useAutomationAsset`, `#automationServiceObservation`; `lat.md/scheduler.md` | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-M2 wear-cycle billing"; updated `tests/unit/engine/automation-effects-model.test.ts`, `tests/unit/engine/costed-automation.test.ts` |
| AF-L1 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` (debits `repairs`), `#sellAutomationAsset` (credits full `equipment` basis, debits `equipment_disposal_loss` for the shortfall) | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-L1 ledger classification"; updated `tests/unit/engine/automation-maintenance.test.ts` |
| AF-L2 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts` `get_automation_status` (`lastNight`, `boundAssetIds`, `advisoryRuleIds`, per-rule `boundAssetId`/`advisory`); `src/farmbench/engine/automation.ts` (`AUTOMATION_RULE_ADVISORY` structured enabling tool); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-L2 status surface" (2 tests) |
| AF-L3 | Low | Implemented and verified | `src/farmbench/engine/power-system.ts#powerRecoveryToolForState`; `src/farmbench/engine/automation.ts` `POWER_UNAVAILABLE` notices; `src/farmbench/tools/registry/operations.ts` `get_power_status` (`recoveryTool`, conditional `enablingTool`) | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-L3 power recovery hints" (2 tests) |
| AF-L4 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts` `buy_automation` refusal (`reason: HERD_REQUIRED`, `requiredArg: linkedId`, `enablingTool: get_herd_status`, message) | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-L4 missing linkedId refusal" |
| AF-L5 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (unique ids, `auto_feeder` `linkedId` resolves to a live herd); `src/farmbench/runner/lifecycle-drivers-environmental.ts` (counterfactual asset links a live herd) | `tests/unit/engine/auto-feeder-readiness.test.ts` — "AF-L5 leverage invariants"; updated `tests/unit/engine/automation-maintenance.test.ts` fixture |

### Intentional behavior changes

- **AF-M1** — Only installed, serviced (`conditionPct > 0`) assets bound by an
  enabled rule earn the published labour credit or incur the Night labour
  charge. An installed-but-idle asset reports `assetCount: 0` and
  `installedAssetCount: 1` in `automationLabourHoursForState`.
- **AF-M2** — A working Night now wears `AUTOMATION_CONDITION_WEAR_PER_NIGHT`
  (`100 / 365`) condition points instead of `1`, so 365 working Nights cost one
  published annual-fee repair cycle. The year-boundary
  `chargeAutomationAnnualMaintenance` charge is retained; a continuously
  operating `auto_feeder` therefore costs 180,000¢ annual maintenance plus
  ~180,000¢ wear repairs per year (360,000¢ total, down from ~837,000¢). The
  `automationServiceObservation.serviceDueDay` estimate uses the same wear
  rate.
- **AF-L1** — Repair cost is now an expense (`repairs`). A sale credits the
  full `equipment` acquisition basis and books the shortfall from
  condition-scaled proceeds to `equipment_disposal_loss`, so the balance sheet
  carries no phantom equipment residual.
- **AF-L2** — `get_automation_status` rules now carry `boundAssetId` and
  `advisory`, and the payload adds `lastNight`, `boundAssetIds`,
  `advisoryRuleIds`. Advisory notices always carry a structured `enablingTool`.
- **AF-L3** — `POWER_UNAVAILABLE` and `get_power_status` derive the recovery
  tool from the power seam: no/insufficient generator or missing transfer
  switch → `buy_automation`; dry reserve → `refuel_generator`; otherwise
  `get_power_status`. A healthy grid-up farm keeps `enablingTool:
  settle_power_export`.
- **AF-L4** — `buy_automation` on an unlinked `auto_feeder` returns
  `VALIDATION_ERROR` with a specific `HERD_REQUIRED` payload instead of a bare
  validation failure.
- **AF-L5** — `assertLeverageState` now rejects duplicate automation asset ids
  and any `auto_feeder` whose `linkedId` is absent or does not resolve to a
  live herd.

### Golden / reference artifacts

Condition wear is now fractional (`100 / 365`) and sale/repair ledger postings
changed accounts. Any golden or reference-year artifact that records an
automation asset's exact `conditionPct`, the `equipment` balance after a
service/sale, or `equipment_disposal_loss` is stale by this change and was not
regenerated per instruction. Its comparability impact is limited to
automation-wearing fixtures and ledger balance-sheet totals; score NAV is
unchanged because it values automation from asset state.

### Remaining environment-limited checks

The full repository `bun run types` did not finish within ~3 minutes on this
machine and was killed; a scoped type check covering every touched source file
passed. Pre-existing failures in unrelated test files (`ledger cash must equal
the finance cash balance` fixtures, `resume_work_order`, `UNKNOWN_TOOL`) were
observed and left untouched.



## AF-M1 (High) — unbound/worn labour credit

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` sums
`hoursSavedPerDay` and `labourHoursStillRequiredPerDay` over **every** asset in
`extendedSystems.automationAssets`. It never checks `conditionPct > 0` and never
consults `boundAssetIdsForRules(state)`.
`src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`
subtracts `netHoursSavedPerDay` from the daily overhead reserve, so the
schedulable phase budget rises by 1.0 h/day per installed `auto_feeder` even if
the rule is missing, ambiguous, disabled or the asset is worn out.
`src/farmbench/engine/automation.ts#chargeAutomationLabourNight` likewise charges
the still-required 0.5 h/day for those same idle assets.

Consequences: buying an unbound `auto_feeder` on day 1 immediately grants +1.0
h/day of schedulable capacity for the year; letting a feeder wear to 0% keeps
the credit while delivering no feed. This is economically exploitable and
misreports available capacity.

**Fix.**
Add a shared predicate, e.g.
`activeAutomationAssetsForState(state)` in `automation-assets.ts`, that returns
installed assets with `conditionPct > 0` **and** an enabled rule bound via
`assetForRule` (reuse `boundAssetIdsForRules`). Have both
`automationLabourHoursForState` and `chargeAutomationLabourNight` iterate that
predicate. Keep `automationLabourHoursForState`'s status output for installed
assets as a separate field if the UI wants it; the scheduler/capacity entry
should read the active set.

**Regression scenarios.**
- Positive: an `auto_feeder` installed, bound to an enabled rule and at 80%
  condition still returns `netHoursSavedPerDay === 1` and reduces the overhead
  reserve by 1.0 h/day; a worn-out (0%) asset returns 0 active hours and no
  credit.
- Negative: an installed, unbound `auto_feeder` at 100% condition contributes
  0 active hours to `overheadReserveHoursForState`, and a disabled rule does
  not earn the credit.

---

## AF-M2 (High) — wear-cycle service re-billing

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#useAutomationAsset` subtracts one
condition point per executed Night. `automation-profiles.ts#automationRepairCostCents`
prices a restore to 100 as
`round(annualMaintenanceCents × (100 − condition) / 100)`. At one point per
Night, an `auto_feeder` that works every Night loses 100 points in 100 Nights
and pays ~180,000¢ to restore (or ~162,000¢ if serviced at the 10% threshold),
so a 365-Night year costs ~648,000–657,000¢ in repairs **in addition to** the
180,000¢/yr `chargeAutomationAnnualMaintenance` charge — ~828,000–837,000¢/yr
total, about 4.6× the published annual service figure. The profile fields are
derived from "annual maintenance" yet act as a per-cycle full-restoration fee.

**Fix.**
Choose one billing model in `automation-profiles.ts` / `automation-assets.ts`:
(a) keep the annual maintenance charge and decrement condition by
`100 / 365 ≈ 0.274` points per Night so a year's wear costs one annual fee; or
(b) remove the separate annual `chargeAutomationAnnualMaintenance` charge and
make the wear-repair the single upkeep authority. Document the chosen
condition-per-night constant next to `AUTOMATION_ASSET_PROFILES`. If the fee is
retained as per-cycle, rename the profile field (`repairCentsPerFullCycle`) to
match and restate the audit's 180,000¢/yr.

**Regression scenarios.**
- Positive: an `auto_feeder` running 365 Nights incurs at most one year's
  published service cost (plus or minus rounding) and remains serviceable.
- Negative: running zero Nights incurs only the annual charge (if retained) and
  no condition wear; the total 365-night repair cost never exceeds the
  documented annual service budget.

---

## AF-L1 (Low) — repair and resale ledger drift

**Evidence (source-verified).**
`src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` debits
`equipment` (an asset account). `sellAutomationAsset` credits only
`round(capital × condition / 100)` to `equipment`. `computeNav` values
automation from `automationCapitalCents` (state), not the ledger, so NAV is
correct, but `ledger.ts#balanceSheetCents` sums the ledger and keeps the
residual purchase/repair basis as an equipment asset after the asset is sold.
`tax.ts` also uses the ledger `equipment` balance as a depreciation cap.

**Fix.**
Debit `repairs` (an expense account; confirm the chart entry) for
`serviceAutomationAsset`, and post a disposal loss (e.g.
`equipment_disposal_loss`) or reduce a dedicated `automation` asset account for
the gap between the original basis and sale proceeds. Alternatively add a
dedicated `automation_assets` ledger account used for purchase/service/sale and
have `balanceSheetCents` reconcile to `automationCapitalCents`.

**Regression scenarios.**
- Positive: after purchase + one repair + sale at 50% condition,
  `buildBalanceSheetReport` shows no phantom equipment residual for the removed
  automation asset.
- Negative: repair at 40% condition debits the expense account, not
  `equipment`, and the reconciled NAV is unchanged.

---

## AF-L2 (Low) — status tool lacks last execution / advisory state

**Evidence (source-verified).**
`get_automation_status` (`operations.ts`) publishes rules and assets but not
`extendedSystems.lastAutomationNight` or a per-rule `bound`/`advisory` flag;
the last execution is only in `get_power_status.lastNightExecutions` and the
full observation. `AUTOMATION_RULE_ADVISORY` is absent from
`NOTICE_TOOL_BY_CODE` in `observe-alerts.ts`, so its notice has no structured
`enablingTool` (the text mentions the tools).

**Fix.**
Include `lastNight: state.extendedSystems?.lastAutomationNight ?? null` and a
derived `advisoryRuleIds`/`boundAssetIds` in the "get_automation_status" data
(from `boundAssetIdsForRules`), and add
`AUTOMATION_RULE_ADVISORY: 'set_automation'` to `NOTICE_TOOL_BY_CODE` (or a
per-message enabling tool on the notice).

**Regression scenarios.**
- Positive: after a Night where the rule had no asset, `get_automation_status`
  reports the advisory execution and names `set_automation` as the next tool.
- Negative: a bound, powered rule reports `boundAssetIds` containing the asset
  and no advisory flag.

---

## AF-L3 (Low) — power recovery hint mismatch

**Evidence (source-verified).**
`runNightAutomations`'s `POWER_UNAVAILABLE` notice sets
`enablingTool: 'refuel_generator'` unconditionally; with `generatorKw === 0`
the correct path is `buy_automation` (generator asset). `get_power_status`
publishes `enablingTool: 'settle_power_export'` at top level.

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

## AF-L4 (Low) — missing `linkedId` message

**Evidence (source-verified).**
`buyAutomationAsset` returns `VALIDATION_ERROR` when an `auto_feeder` purchase
omits `linkedId`; the `buy_automation` handler then returns
`data.enablingTool = 'get_automation_status'`, which does not tell the agent to
pass `linkedId`.

**Fix.**
Return a specific data payload for this refusal
(`{ reason: 'HERD_REQUIRED', requiredArg: 'linkedId', enablingTool:
'get_herd_status' }`, or reuse an existing registered code) and name the herd
argument in the message.

**Regression scenarios.**
- Positive: `buy_automation { assetKind: 'auto_feeder' }` without `linkedId`
  returns a refusal whose message/enabling tool names `linkedId` /
  `get_herd_status`.
- Negative: a valid `linkedId` proceeds to the scale gate.

---

## AF-L5 (Low) — invariant coverage

**Evidence (source-verified).**
`assertLeverageState` in `src/farmbench/engine/state/invariants-extra.ts`
checks the asset cap, kind, condition, install dates and maintenance stamp, but
not that asset ids are unique or that `linkedId` resolves to a live herd.
`useAutomationAsset`/`serviceAutomationAsset` use `findIndex`, so duplicate ids
would silently target the first record.

**Fix.**
Track `seenIds` and throw on duplicates; when `kind === 'auto_feeder'` assert
`linkedId !== undefined && state.livestock.some(h => h.id === linkedId)`.

**Regression scenarios.**
- Positive: a state with two `AUTO-ASSET-1` entries or a dangling `linkedId`
  fails `assertStateInvariants`.
- Negative: a valid single feeder with a live herd id passes.
