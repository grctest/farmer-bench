# Stage 6: Condition decay and service

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `service_automation` (order 77, `M/A/E`) and `sell_automation` (76.5) are provider-visible; condition is on every asset record. |
| Reachable | PASS | `serviceAutomationAsset` accepts any installed asset with condition < 100; `useAutomationAsset` is called from the Night loop only when the asset did work. |
| Executed | PASS | A service restores `conditionPct` to 100 and posts the prorated cost; a worked Night decrements by exactly 1. |
| Effective | PARTIAL | Condition is real and gates execution, but restoring it raises NAV by far more than it costs (GDC-02), and for the dryer no Night ever does work, so condition never falls. |
| Observable and recoverable | PASS | `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` drives `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` alerts and the `service_automation` enabling tool; `get_automation_status` publishes condition, `serviceDue`, `serviceCostCents`, `serviceDueDay`. |
| Settled and durable | PASS | `conditionPct` persists across tick and year; `lastMaintenanceYearIndex` stamps the annual charge. |
| Repeatable and economical | PARTIAL | Service is repeatable and NAV-positive; wear is unreachable for this asset. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `service_automation { assetId }`; `sell_automation { assetId }`. |
| Registration/availability predicate | Operations domain, phase `M/A/E`, no state predicate. |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` → `serviceAutomationAsset` / `sellAutomationAsset`. |
| Engine mutation | `useAutomationAsset` decrements 1 and refuses at `conditionPct <= 0`; `serviceAutomationAsset` sets 100 and posts `equipment`/`cash`; `chargeAutomationAnnualMaintenance` posts `utilities`/`cash` on day 1. |
| Scheduler/Night caller | `executeAutomationAsset` → `useAutomationAsset` on `didWork`. |
| Persisted state/invariants | `AutomationAssetState.conditionPct` 0..100 (`assertLeverageState`); `automationServiceObservation` derives due/wornOut/cost/deadline. |
| Observation | `automationAssetConditionAlerts` in `buildObservation`; `get_automation_status.conditionAlerts` and `.service`. |
| Ledger/NAV settlement | Service: debit `equipment`, credit `cash`; NAV bucket moves capital × condition. Maintenance: debit `utilities`, credit `cash`. |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#useAutomationAsset`, `#serviceAutomationAsset`, `#automationRepairCostCents` (in `automation-profiles.ts`), `#AUTOMATION_SERVICE_DUE_CONDITION_PCT`. |

## Entity-specific checks

- **One point per executed Night.** `useAutomationAsset` returns undefined at condition 0 and otherwise writes `conditionPct - 1`. It is called once per asset per Night because of `wornAssets`.
- **Service is capped at the profile fee.** `automationRepairCostCents(profile, condition) = round(annualMaintenance × (100 - condition) / 100)`, so the full restore for the controller is at most 70,000c and an already-full asset returns `NO_REPAIR_NEEDED` (mapped to `PRECONDITION_FAILED` with reason).
- **Alert at 10%, stop at 0%.** The asset keeps executing at condition 1 through 10 while the alert says service is due; at 0 `assetForRule` drops it and the Night logs the advisory.
- **Worn-out asset stops executing until serviced.** Verified by the `conditionPct > 0` filters in `assetsForRuleKind`/`assetForRule` and the `<= 0` refusal in `useAutomationAsset`.
- **NAV asymmetry (GDC-02).** At condition `c`, NAV is `900,000 × c/100` and the service cost is `70,000 × (100-c)/100`. Restoring to 100 gains `830,000 × (100-c)/100` in holding NAV (automation haircut 1.0) and, in the forced basis (haircut 0.6), gains `540,000 - 70,000` = 470,000 at c = 0. Every service is therefore strongly NAV-positive and repeatable whenever condition has fallen.
- **No dryer wear path.** Nothing ever lowers `state.dryer.conditionPct`, so even with an opener-created dryer `AUTOMATION_DRYER_UNSERVICED` and `serviceDryer` would never become due.

## Findings

- `GDC-02` **High** - servicing automation restores 9,000c of NAV per 700c spent (at par), a repeatable NAV mint.
- `GDC-04` **Medium** - maintenance and labour post for worn-out or unbound assets too.
- `GDC-17` **Low** - optimistic `serviceDueDay`; alert threshold 10% versus execution floor 1%.
- `GDC-21` **Low** - a fractional persisted condition can go negative on use.

Back to the [pack index](README.md).
