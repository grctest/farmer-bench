# Stage 6: Condition decay and service

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `service_automation` (order 77, M/A/E) is registered with a closed schema (`action`, `assetId`). |
| Reachable | PASS | Always admitted in M/A/E; `assetId` must be an installed asset. |
| Executed | PASS | `operations.ts#operationsToolEntries (service_automation)` -> `serviceAutomationAsset`. |
| Effective | PASS | Restores condition to 100 and posts the proportional repair cost; wear is one point per executed Night and stops execution at 0. |
| Observable and recoverable | PASS | `get_automation_status` publishes `conditionPct`, `wornOut`, `serviceDue` (<= 10), `serviceCostCents`, `serviceDueDay` and `enablingTool: service_automation`; the same rows feed `buildObservation().alerts` and `.infrastructure.automation`. |
| Settled and durable | PASS | Condition persists; the repair ledger entry is balanced and `finance.cashCents` is recomputed from it. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Wear writer | `automation-assets.ts#useAutomationAsset` (lines 247-270): `conditionPct - 1`; returns `undefined` at `conditionPct <= 0` |
| Wear caller | `automation.ts#executeAutomationAsset` -> `useAutomationAsset` only when `didWork`; once per asset per Night via the `wornAssets` set |
| Stop-execution gate | `automation-assets.ts#assetsForRuleKind` filters `conditionPct > 0`, so a worn-out asset no longer binds |
| Service handler | `operations.ts#operationsToolEntries (service_automation)` (lines 817-874) |
| Service engine | `automation-assets.ts#serviceAutomationAsset` (lines 499-549): `UNKNOWN_ID`, `NO_REPAIR_NEEDED` at 100, `INSUFFICIENT_FUNDS`, else cost = `automationRepairCostCents(profile, condition)`, ledger `equipment`/`cash`, `conditionPct: 100` |
| Repair price | `automation-profiles.ts#automationRepairCostCents` (lines 170-180): `round(annualMaintenanceCents * (100 - condition) / 100)`; at condition 0 for ventilation = `120,000c`; at condition 90 = `12,000c` |
| Due threshold | `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (line 622) |
| Service view | `automation-assets.ts#automationServiceObservation` (lines 647-689): per-asset info, `serviceDueCount`, `wornOutCount`, `lowestConditionPct`, `nextServiceCostCents`, optimistic `serviceDueDay = day + max(0, condition - 10)` |
| Alerts | `automation-assets.ts#automationAssetConditionAlerts` (lines 766-793): `AUTOMATION_ASSET_WORN_OUT` at 0, `AUTOMATION_SERVICE_DUE` at <= 10, both with `enablingTool: service_automation` |
| Persisted state | `AutomationAssetState.conditionPct` (0..100) |
| Invariant | `assertLeverageState`: condition finite and 0..100 |
| Evidence class | source-verified |

## Entity-specific checks

- **One point per executed Night.** `useAutomationAsset` subtracts exactly 1; `executeAutomationAsset` calls it at most once per asset per Night. An idle (no-op) Night leaves condition untouched.
- **Worn-out stops execution.** At 0, `assetsForRuleKind` excludes the asset, so `assetForRule` returns undefined and the rule becomes advisory; `useAutomationAsset` also refuses at <= 0. Servicing restores 100 and the asset binds again next Night.
- **Service cost.** At condition 0 the cost is exactly 120,000c for the ventilation controller; it is proportional otherwise. The 120,000c figure is the annual maintenance fee, not a separate capital repair schedule.
- **Alert threshold.** `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` is the single threshold for `serviceDue`, the alert code and the status `enablingTool`.
- **Observation and alert callers are live (refutes the "test-only" suspicion).** `automationServiceObservation` is called by `operations.ts#operationsToolEntries (get_automation_status)` (line 917) and `observe-views.ts#projectAutomationView` (line 2707); `automationAssetConditionAlerts` by `operations.ts` (line 918) and `observe-views.ts` (line 5080). Both are production paths, not test-only.
- **Service due day is optimistic.** It assumes one wear point per day; the controller only wears on frost Nights that change a herd, so the real due day is later. The field is documented as optimistic, not a deadline promise.

## Notes (not ranked findings)

- A worn-out asset produces `no_enabled_rule` in the asset loop (because `boundAssetIdsForRules` cannot bind a 0-condition asset) instead of a worn-out reason. The condition alert names the real state, so this is a misleading log line rather than a lost remedy.
- Prior finding NEW-01 (wear on a Night that changes nothing) is **resolved** in current source: `autoVentilation` returns the same herd object at `healthPct >= 100` and the same state with no notes when nothing changed, so `didWork` stays false and `useAutomationAsset` is not called.

## Findings

No stage-specific finding beyond F-VC-13 (service does not refresh the opt-in power-availability bucket).

Back to the [pack index](README.md).
