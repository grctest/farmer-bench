# 06 — Condition decay and service

## Verdict

**Fully functional** — the 1-point-per-executed-Night decay, the worn-out stop, the pro-rata service cost and the 10% service-due alert are all live. The service-cost arithmetic has a material economic consequence (EC-F1).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Wear per executed night | `automation-assets.ts#useAutomationAsset` | `conditionPct - 1`; returns `undefined` when `conditionPct <= 0` | source-verified |
| Wear only on real work | `automation.ts#executeAutomationAsset` | calls `useAutomationAsset` only when `didWork` (effect changed state or emitted a non-no-op note); an empty collector stays at full condition | source-verified |
| Stop when worn out | `assetForRule` → `assetsForRuleKind` filters `conditionPct > 0` | a 0% asset is not returned; rule falls to advisory ("worn out (0%); service it with service_automation") | source-verified |
| Service price | `automation-profiles.ts#automationRepairCostCents` | `round(annualMaintenance * (100 - conditionPct)/100)` → 200,000¢ at 0%, 180,000¢ at 10% | source-verified |
| Service restore | `automation-assets.ts#serviceAutomationAsset` | sets condition to 100, posts `equipment` debit / `cash` credit once, refuses full-condition assets with `NO_REPAIR_NEEDED` | source-verified |
| Service tool | `operations.ts` (`service_automation`, order 77, phase `M/A/E`) | maps `NO_REPAIR_NEEDED` → `PRECONDITION_FAILED`; exposes `conditionBefore/After`, `serviceDueThresholdPct`, `annualMaintenanceCents` | source-verified |
| Due threshold | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` | drives `serviceDue` in observation and `enablingTool: 'service_automation'` | source-verified |
| Alerts | `automationAssetConditionAlerts` → `AUTOMATION_ASSET_WORN_OUT` / `AUTOMATION_SERVICE_DUE` | message names `service_automation`; wired into `buildObservation` alerts | source-verified |
| Service-due deadline | `automationServiceObservation` | `serviceDueDay = day + max(0, conditionPct - 10)` (optimistic, 1 pt/night) | source-verified |
| Annual maintenance | `automation.ts#chargeAutomationAnnualMaintenance` | once per asset per crop year (pro-rated by remaining days in the install year) | source-verified |

## Trace

- **Public tool/action:** `service_automation` (`assetId`); `get_automation_status` for condition/due state.
- **Handler:** `operations.ts` order 77 → `serviceAutomationAsset`.
- **Engine mutation:** `useAutomationAsset` (Night) / `serviceAutomationAsset` (tool) rewrite one asset's `conditionPct`; service posts one ledger entry and recomputes cash.
- **Persisted state / invariants:** `extendedSystems.automationAssets.assets[].conditionPct`; `assertLeverageState` requires finite 0..100.
- **Observation/alert:** `get_automation_status`, `projectAutomationView`, `automationAssetConditionAlerts`, `automationServiceObservation`.
- **Exact symbols:** `useAutomationAsset`, `serviceAutomationAsset`, `automationRepairCostCents`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `automationServiceObservation`, `automationAssetConditionAlerts`.
- **Evidence class:** source-verified.

## Economic note (EC-F1)

`useAutomationAsset` removes 1 point per executing Night. On a nightly run, 365 points/yr × 2,000¢/point = ≈730,000¢/yr in service on top of the 200,000¢/yr annual maintenance; see [12-profit-repeatability.md](12-profit-repeatability.md).

## Post-remediation note (2026-12-30)

The wear rate is now `AUTOMATION_CONDITION_WEAR_PER_NIGHT = 100 / 365`
condition points per executing Night, so 365 working Nights cost one published
annual-fee repair (200,000¢) rather than ~730,000¢. Serviced, rule-bound assets
alone incur the Night labour upkeep. Verified by
`tests/unit/engine/egg-collector-readiness.test.ts` ("EC-F1" and "EC-F6"
suites).

