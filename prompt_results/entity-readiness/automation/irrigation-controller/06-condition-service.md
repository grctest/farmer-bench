# Stage 6: Condition decay and service

**Stage verdict: Fully functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Wear is engine-internal; service is `service_automation` (`operations`, phase `M/A/E`, `assetId` is expressible in the provider schema). |
| Reachable | PASS | `useAutomationAsset` is called from `executeAutomationAsset` only when the asset did real work; `serviceAutomationAsset` is called by `service_automation`. |
| Executed | PASS | Wear is exactly one point per executed Night per asset (`wornAssets` prevents a second use), and returns `undefined` once `conditionPct <= 0`. |
| Effective | PASS | `assetForRule`/`assetsForRuleKind` filter `conditionPct > 0`, so a worn-out controller is not returned and stops tuning. Service sets condition to 100. |
| Observable and recoverable | PASS | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives `automationServiceObservation.serviceDue` and `automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT`), both live in `buildObservation` and `get_automation_status`; the alert names `service_automation`. |
| Settled and durable | PASS | `conditionPct` persists on the asset; service posts `equipment` debit / `cash` credit for the restored share and re-reads cash from the ledger. |
| Repeatable and economical | PASS (mechanics) | `NO_REPAIR_NEEDED` is returned (mapped to `PRECONDITION_FAILED` with the reason) at full condition; a second service cannot double-charge. |

## Trace

1. **Wear.** `src/farmbench/engine/automation.ts#executeAutomationAsset` computes `effect = applyAutomationEffect(...)`, derives `didWork`, and only then calls `src/farmbench/engine/automation-assets.ts#useAutomationAsset(next, asset.id)`; that decrements `conditionPct` by 1 and returns `undefined` when the asset is missing or already at 0.
2. **Gate.** `assetsForRuleKind` keeps only `conditionPct > 0`; `assetForRule` builds on it. A worn controller therefore cannot tune, and `boundAssetIdsForRules` no longer binds it.
3. **Service price.** `automationRepairCostCents(profile, conditionPct) = round(annualMaintenanceCents * (100 - condition) / 100)`. At condition 10 this is 81,000c; at 0 it is the full 90,000c.
4. **Service post.** `serviceAutomationAsset` refuses `UNKNOWN_ID`, `NO_REPAIR_NEEDED` (>=100) and `INSUFFICIENT_FUNDS`; otherwise it posts `equipment` debit / `cash` credit for `costCents` and writes condition 100.
5. **Alert.** `automationServiceObservation` marks `serviceDue` at `<= 10`, `wornOut` at `<= 0`, prices `serviceCostCents`, publishes `serviceDueDay = day + max(0, condition - 10)` and sets `enablingTool: 'service_automation'`. `automationAssetConditionAlerts` maps those rows to alert codes.
6. **Live callers (refuting the prompt's suspicion).** `automationServiceObservation` is called by `src/farmbench/tools/registry/operations.ts#get_automation_status` and `src/farmbench/engine/observe-views.ts#projectAutomationView`; `automationAssetConditionAlerts` by the same status tool and the observation alert fan-in; `lowGeneratorReserveAlert` by `get_power_status` and the observation tail. None is test-only.

## Entity-specific checks from the prompt

- `useAutomationAsset` decrements by 1 per executed night and returns `undefined` when worn out: yes.
- `serviceAutomationAsset` restores to 100 at 90,000c: yes at condition 0; pro-rated above that.
- `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives an alert: yes.
- A worn-out asset stops executing until serviced: yes for the asset effect (the separate rule work order is unaffected by asset condition).
- Test-only callers of the observation helpers: refuted from source.

## Notes

The annual maintenance charge (`chargeAutomationAnnualMaintenance`, 90,000c on day 1) and the pro-rated service both draw on the same `annualMaintenanceCents` profile in the same asset-year (up to 180,000c total). That is a pricing-design overlap, recorded here rather than ranked: the profile publishes one number for two distinct obligations.

## Findings

None beyond IC-L1 (Stage 9), which concerns how the worn-out state is labelled.
