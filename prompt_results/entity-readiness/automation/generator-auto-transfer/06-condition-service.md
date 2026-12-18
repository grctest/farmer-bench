# Stage 6 - Condition decay and service

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: condition arithmetic is source-derived and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `service_automation {assetId}`; condition is read by `get_automation_status` and the observation desk; `sell_automation` prices condition. | `src/farmbench/tools/registry/operations.ts` 817-874, 875-929; `docs/reference/tools/operations-7.json` | source-verified / committed-artifact |
| Registration/availability predicate | `service_automation` phase `M/A/E`, no prerequisite; refuses an unknown id (`UNKNOWN_ID`) or full condition (`PRECONDITION_FAILED`, reason `NO_REPAIR_NEEDED`). | `operations.ts` 826-855 | source-verified |
| Handler | Delegates to `serviceAutomationAsset` and echoes `conditionBefore`, `conditionAfter: 100`, the threshold and the annual fee. | `operations.ts` 826-872 | source-verified |
| Engine mutation | Wear: `useAutomationAsset` returns `undefined` at condition ≤ 0, otherwise condition −1. Service: condition → 100; posts `automationRepairCostCents(profile, condition)` as `equipment` debit / `cash` credit. | `automation-assets.ts` 247-270, 499-549; `automation-profiles.ts#automationRepairCostCents` (170-180) | source-verified |
| Scheduler/Night caller | Wear only from `executeAutomationAsset`; annual maintenance and the 0.1 h/day labour charge run every Night. | `automation.ts` 257-260, 559-560; `automation-assets.ts#chargeAutomationAnnualMaintenance` (435-493) | source-verified |
| Persisted state/invariants | `conditionPct` 0-100 checked by `assertLeverageState`; `lastMaintenanceYearIndex` is persisted but not validated. | `invariants-extra.ts` 350-366; `AutomationAssetState.lastMaintenanceYearIndex` (49) | source-verified |
| Observation | `AUTOMATION_SERVICE_DUE` at ≤ 10% and `AUTOMATION_ASSET_WORN_OUT` at 0%, both `enablingTool: service_automation`; `serviceDueDay = day + max(0, condition − 10)`. | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (622), `#automationServiceObservation` (647-689), `#automationAssetConditionAlerts` (766-793) | source-verified |
| Ledger/NAV settlement | Service moves cash into the `equipment` ledger account and restores the condition-scaled NAV bucket; annual maintenance posts `utilities`/`cash`; labour posts `custom_work`/`cash`. | `automation-assets.ts` 515-547; `automation.ts` 279-313 | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Wear is 1 point per *worked* night, capped at 0. | `useAutomationAsset` (`automation-assets.ts` 247-270). | source-verified |
| For this switch, "worked" means a carried outage *and* a bound rule. | `didWork` (`automation.ts` 244-256). | source-verified |
| Service restores to 100 and costs at most 160,000¢. | `automationRepairCostCents(profile, 0)` = `160000 × 100 / 100` (`automation-profiles.ts` 170-180). | source-verified |
| The 10% threshold drives both the status alert and the `service_automation` enabling tool. | `AUTOMATION_SERVICE_DUE_CONDITION_PCT` 622; alerts 766-793. | source-verified |
| A worn-out asset stops executing. | `assetsForRuleKind` requires `conditionPct > 0`; `generatorUsable` requires a switch with condition > 0 (`power-system.ts` 148-157). | source-verified |
| The annual maintenance rule posts on day 1 Night only and stamps each asset once per year. | `chargeAutomationAnnualMaintenance` (`automation-assets.ts` 435-493). | source-derived |
| Reaching service-due needs 90 carried outage nights and worn-out 100, at ≤ 1 wear per outage night. | 100 − 10 = 90; 100 − 0 = 100 (`useAutomationAsset` −1). | source-derived |

## Findings

### GAT-05 - Wear follows rule execution, not outage carrying; service is unreachable in a normal season (Medium)

The switch's physical work is carrying an outage (`advancePowerNight` burns fuel for it), but condition decay happens only inside `executeAutomationAsset`. A farm that owns the switch but sets no `security` rule carries every outage with zero wear, while a farm with a rule wears the switch once per carried outage night. The 10%/0% bands then need 90/100 carried outage nights; with roughly 3-4 outage nights per year from catalog rates plus the 25%/3-night background roll (`events.ts` 94-97), service and worn-out states are effectively unreachable within a 365-day horizon. This is distinct from the resolved G-F1 (condition now decays at all): the remaining defect is *what triggers* the decay and its calibration.

- **Fix:** decay the switch in `advancePowerNight` when `!gridUp && generatorUsable` (once per Night, independent of rules), or publish a switch-specific wear rate; keep `useAutomationAsset` for the rule-driven assets. Optionally scale `AUTOMATION_SERVICE_DUE_CONDITION_PCT`/worn-out bands to the realistic wear budget.
- **Positive regression:** 20 carried outage nights with no rule leave condition 80 and a service-due alert at 10.
- **Negative regression:** 20 grid-up nights leave condition 100, and an already-worn switch still refuses to carry load until serviced.

### GAT-13 - Annual-maintenance timing cliff and unvalidated stamp (Low)

`chargeAutomationAnnualMaintenance` posts the full 160,000¢ only when `clock.day === 1`. Buying on day 1 (before Night) charges a full year immediately; buying on day 2 avoids the charge for the entire 365-day horizon; the next year's day 1 lies outside the horizon. `lastMaintenanceYearIndex` is persisted but covered by no invariant, so a corrupt stamp silently suspends billing.

- **Fix:** pro-rate the first charge by the remainder of the crop year at purchase (or bill on the asset's installation anniversary), and validate `lastMaintenanceYearIndex` in `assertLeverageState`.
- **Positive regression:** bought on day 200, the first annual charge is `round(160000 × 165 / 365)` = 72,329¢ (the remaining 165 days), not 0¢ and not 160,000¢.
- **Negative regression:** bought on day 1, the full 160,000¢ posts once and a second Night pass in the same year posts nothing.
