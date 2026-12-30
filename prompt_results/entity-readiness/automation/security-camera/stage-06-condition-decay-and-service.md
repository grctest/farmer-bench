# Stage 6 — Condition decay and service

## What was checked

- `useAutomationAsset(state, assetId)` (`automation-assets.ts:268`) decrements
  `conditionPct` by 1 and returns `undefined` if the asset does not exist or
  is already at `conditionPct <= 0`. It is called once per executed Night from
  `executeAutomationAsset` (`automation.ts:260`); `wornAssets` ensures one
  wear per asset per Night however many rules reference it.
- Wear only happens when a rule executes the asset (bound + powered). A camera
  with no enabled rule (`no_enabled_rule`) or with the power gate failing
  does not wear.
- `assetForRule` / `assetsForRuleKind` exclude `conditionPct <= 0`, so a
  worn-out camera stops executing and the rule falls back to
  `AUTOMATION_RULE_ADVISORY` ("the matching asset is worn out (0%) … service
  with service_automation").
- `serviceAutomationAsset(state, assetId, clock)` (`automation-assets.ts:549`):
  - unknown id → `UNKNOWN_ID`;
  - already at 100 → `NO_REPAIR_NEEDED` (mapped to `PRECONDITION_FAILED` by the
    tool) with no charge;
  - cost = `automationRepairCostCents(profile, condition)` =
    `round(annualMaintenanceCents × (100 − condition) / 100)`. For the camera:
    30,000¢ at 0%, 15,000¢ at 50%, 0¢ at 100% — at most 30,000¢;
  - cash check → `INSUFFICIENT_FUNDS`;
  - posts `equipment` debit / `cash` credit once, sets `conditionPct = 100`.
- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10`
  (`automation-assets.ts:700`); `automationServiceObservation` marks
  `serviceDue = conditionPct <= 10`, `wornOut = conditionPct <= 0`, and
  `serviceDueDay = day + max(0, conditionPct − 10)` (an optimistic
  one-Night-per-day deadline).
- `automationAssetConditionAlerts` (`:844`) emits `AUTOMATION_SERVICE_DUE` /
  `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: 'service_automation'`.
- Separately, `chargeAutomationAnnualMaintenance` (`:471`) posts the annual
  maintenance (30,000¢, pro-rated by the install year's remaining days) to
  `utilities`/`cash` once per asset-year, guarded by
  `lastMaintenanceYearIndex`.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `service_automation` (`operations.ts:882`, ends with `assetId`); `get_automation_status` |
| Provider schema | `service_automation: ['action','assetId']` |
| Availability | phase `M/A/E`, no predicate |
| Handler | `operations.ts:882` → `serviceAutomationAsset` |
| Engine mutation | `conditionPct := 100`, ledger one entry |
| Scheduler / Night caller | wear: `runNightAutomations` → `executeAutomationAsset`; annual charge: `chargeAutomationAnnualMaintenance` |
| Persisted state | `automationAssets.assets[].conditionPct`, `lastMaintenanceYearIndex`, `ledger`, `finance.cashCents` |
| Invariants | `assertLeverageState`: condition ∈ [0, 100]; `lastMaintenanceYearIndex` ≤ current year |
| Observation / alert | `automationServiceObservation`, `automationAssetConditionAlerts`, `serviceDue` on asset, `enablingTool` |
| Ledger / NAV | repair debit equipment 30,000 / credit cash; NAV rises by the restored capital |
| Exact source symbol | `useAutomationAsset`, `serviceAutomationAsset`, `automationRepairCostCents`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| 1 point per executed Night; undefined when worn | `automation-assets.ts:268-295` | source-verified |
| Worn asset excluded from rule binding | `automation-assets.ts:366-380`, `:381-412` | source-verified |
| Service restores 100 at pro-rated cost ≤ 30,000 | `automation-assets.ts:549-600`, `automation-profiles.ts:170-180` | source-verified |
| `NO_REPAIR_NEEDED` at 100 | `automation-assets.ts:559`, `operations.ts:900` | source-verified |
| Service-due threshold 10 and alerts | `automation-assets.ts:700`, `:725-770`, `:844-875` | source-verified |
| Annual maintenance 30,000/yr once per asset-year | `automation-assets.ts:471-547` | source-verified |

## Findings

- **SC-M1 (Medium)**: an unbound camera never wears, yet still deters.
- **SC-M2 (Medium)**: the wear cycle means a continuously bound camera costs
  ≈30,000¢ per 100 executed Nights plus the 30,000¢/yr annual fee.

## Outcome

**Partially functional** — mechanics are implemented and live; the rule-to-wear
coupling is incomplete.

