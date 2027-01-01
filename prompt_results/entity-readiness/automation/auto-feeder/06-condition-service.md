# 6. Condition decay and service

## Scope

Condition wear per executed Night, worn-out stop, pro-rated service pricing,
the service-due threshold and the alert path.

## Source trace

- `useAutomationAsset(state, assetId)` in `automation-assets.ts`: returns
  `undefined` if the asset is missing or `conditionPct <= 0`; otherwise writes
  `conditionPct - 1` and returns the updated asset. `executeAutomationAsset`
  calls it once per asset per Night, only when `didWork` is true.
- `assetsForRuleKind` / `assetForRule` filter `conditionPct > 0`, so a worn-out
  (0%) asset is never returned to `runNightAutomations`. The rule then falls
  into the advisory branch with the worn-out message `service it with
  service_automation`.
- `serviceAutomationAsset(state, assetId, clock)` (`automation-assets.ts`):
  - missing asset → `UNKNOWN_ID`; already at 100 → `NO_REPAIR_NEEDED` (tool maps
    to `PRECONDITION_FAILED` with `reason: NO_REPAIR_NEEDED`);
  - cost = `automationRepairCostCents(profile, condition)` =
    `round(annualMaintenanceCents × (100 − condition) / 100)`, i.e. 180,000¢ for a
    0→100 restoration of an `auto_feeder`; 90→100 costs 162,000¢;
  - requires cash, posts debit `equipment` / credit `cash`, sets condition to
    100.
- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` is used by
  `automationServiceObservation` (sets `serviceDue`, `wornOut`,
  `serviceCostCents`, `enablingTool: 'service_automation'`, `serviceDueDay`)
  and `automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE` /
  `AUTOMATION_ASSET_WORN_OUT`).

## Finding AF-M2 (High) — wear-cycle service re-billing

The mapping "1 condition point per working Night" plus "restore 100 points for
one annual fee" means a continuously working `auto_feeder` (365 Nights/year)
accumulates 365 condition points of wear, which is 3.65 full 180,000¢ repair
cycles = **~657,000¢/yr** in repairs (servicing at the 10% threshold costs
4 × 162,000 = 648,000¢ and leaves 60% condition). That is charged in addition to
the 180,000¢/yr `chargeAutomationAnnualMaintenance` bill, so the realised
upkeep is ~828,000–837,000¢/yr — roughly 4.6× the 180,000¢/yr profile figure
the audit brief uses. See [findings-and-fixes.md](findings-and-fixes.md#af-m2).

## Finding AF-L1 (Low) — repair posted to the capital ledger account

The repair debit goes to `equipment` while the annual maintenance debit goes to
`utilities`. `computeNav` does not read the ledger `equipment` balance (it
re-values automation from `conditionPct`), so score NAV is unaffected, but the
ledger balance sheet (`balanceSheetCents`) carries the service costs and the
unrecovered purchase basis after a sale as a residual equipment asset.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| One condition point per executed Night | source-verified | `automation-assets.ts#useAutomationAsset`; `automation.ts#executeAutomationAsset` |
| Worn-out asset cannot execute until serviced | source-verified | `automation-assets.ts#assetsForRuleKind`; `automation.ts` advisory branch |
| Service restores 100 at pro-rated annual fee (180,000¢ at 0%) | source-verified | `automation-assets.ts#serviceAutomationAsset`; `automation-profiles.ts#automationRepairCostCents` |
| 10% service-due threshold drives an alert naming `service_automation` | source-verified | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `#automationAssetConditionAlerts` |
| Worn-out asset stops executing in the same Night | source-verified | `useAutomationAsset` + filtered `assetForRule` |
| Full-year repair cost is ~3.65 annual fees (AF-M2) | source-derived arithmetic | 1 point/Night × 365; `automationRepairCostCents` |

## Judgement

**Partially functional.** The decay/stop/service loop is live and the alert is
specific, but the economic model re-bills the annual fee each ~100 operating
nights while also charging the annual fee at the year boundary (AF-M2). The
service path also misclassifies the repair debit (AF-L1).

## Validation status

- Evidence class: `source-verified` (+ source-derived arithmetic)
- Runtime probe: not performed
- Stage verdict: functional mechanics; High pricing defect (AF-M2)

**Post-remediation (2026-12-30):** AF-M2 implemented — a working Night now
wears `AUTOMATION_CONDITION_WEAR_PER_NIGHT` (100/365) instead of 1 point, so
365 working Nights cost one annual-fee repair cycle. AF-L1 implemented —
repairs debit `repairs`. Verified by
`tests/unit/engine/auto-feeder-readiness.test.ts`.
